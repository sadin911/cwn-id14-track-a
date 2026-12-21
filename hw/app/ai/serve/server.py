"""YOLO11s detect server (FastAPI) · 1 process = 1 GPU · micro-batching (ดัดแปลงจาก LAB 6)

POST /predict  body = ไฟล์ภาพ (JPG/PNG) → {"raw": {"boxes": [{"cls","conf","xyxy"}], "conf_threshold", "imgsz"}}
  - boxes: ทุกกรอบที่ conf >= 0.10 (schema กลางของแทร็ก A) · xyxy เป็นพิกเซลของภาพต้นฉบับ
GET  /health   → 200 เมื่อโหลดโมเดลและ warm-up เสร็จ

env: MODEL_PATH · MODE=single|micro · MAX_BATCH (32) · MAX_WAIT_MS (5) · IMGSZ (640) · CONF_THRESHOLD · SERVER_ID
"""
import asyncio, os, queue, threading, time
from contextlib import asynccontextmanager

import cv2
import numpy as np
from fastapi import FastAPI, HTTPException, Request

MODEL_PATH = os.environ.get("MODEL_PATH", "best.pt")
MODE = os.environ.get("MODE", "micro").lower()
IMGSZ = int(os.environ.get("IMGSZ", "640"))
CONF_FLOOR = 0.10
CONF_THRESHOLD = float(os.environ.get("CONF_THRESHOLD", "0.25"))
MAX_WAIT_MS = float(os.environ.get("MAX_WAIT_MS", "5"))
SERVER_ID = os.environ.get("SERVER_ID", "server")
GPU_MEM_FRACTION = float(os.environ.get("GPU_MEM_FRACTION", "0"))
MAX_BATCH = 1 if MODE == "single" else int(os.environ.get("MAX_BATCH", "32"))
MAX_BYTES = 5 * 1024 * 1024
assert MODE in ("single", "micro") and 0.10 <= CONF_THRESHOLD <= 0.90


class Job:
    __slots__ = ("image", "loop", "future")
    def __init__(self, image, loop):
        self.image, self.loop, self.future = image, loop, loop.create_future()


class Worker(threading.Thread):
    """เธรดเดียวที่แตะโมเดล: หยิบงานที่รอในคิวรวมเป็น batch (≤ MAX_BATCH · รอเพิ่ม ≤ MAX_WAIT_MS)"""
    def __init__(self):
        super().__init__(daemon=True)
        self.jobs, self.ready, self.error, self.model, self.names = queue.Queue(), threading.Event(), None, None, {}

    def _predict(self, images):
        return self.model.predict(images, imgsz=IMGSZ, conf=CONF_FLOOR, verbose=False)

    def _load(self):
        import torch
        from ultralytics import YOLO
        dev = "cuda:0" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
        if dev.startswith("cuda") and 0 < GPU_MEM_FRACTION < 1:
            torch.cuda.set_per_process_memory_fraction(GPU_MEM_FRACTION, 0)
        self.model = YOLO(MODEL_PATH)
        self.model.to(dev)
        self.names = dict(self.model.names)
        dummy = np.zeros((IMGSZ, IMGSZ, 3), dtype=np.uint8)
        for n in sorted({1, min(4, MAX_BATCH), MAX_BATCH}):
            self._predict([dummy] * n)

    def _take(self):
        batch = [self.jobs.get()]
        deadline = time.perf_counter() + MAX_WAIT_MS / 1000
        while len(batch) < MAX_BATCH:
            rem = deadline - time.perf_counter()
            try:
                batch.append(self.jobs.get_nowait() if rem <= 0 else self.jobs.get(timeout=rem))
            except queue.Empty:
                break
        return batch

    def run(self):
        try:
            self._load()
        except Exception as e:
            self.error = f"{type(e).__name__}: {e}"
        self.ready.set()
        if self.error:
            return
        while True:
            batch = self._take()
            try:
                results = self._predict([j.image for j in batch])
                for j, r in zip(batch, results):
                    b = r.boxes
                    boxes = [{"cls": self.names[int(c)], "conf": round(float(p), 4), "xyxy": [round(float(v)) for v in xy]}
                             for xy, p, c in zip(b.xyxy.cpu().numpy(), b.conf.cpu().numpy(), b.cls.cpu().numpy())]
                    out = {"raw": {"boxes": boxes, "conf_threshold": CONF_THRESHOLD, "imgsz": IMGSZ}, "server": SERVER_ID, "batch": len(batch)}
                    j.loop.call_soon_threadsafe(lambda f=j.future, o=out: f.done() or f.set_result(o))
            except Exception as e:
                for j in batch:
                    j.loop.call_soon_threadsafe(lambda f=j.future, x=e: f.done() or f.set_exception(x))


worker = Worker()


@asynccontextmanager
async def lifespan(app):
    worker.start()
    await asyncio.to_thread(worker.ready.wait)
    if worker.error:
        raise RuntimeError(worker.error)
    yield


app = FastAPI(lifespan=lifespan)


@app.get("/health")
async def health():
    return {"status": "ok", "server": SERVER_ID, "mode": MODE, "max_batch": MAX_BATCH, "model": os.path.basename(MODEL_PATH)}


@app.post("/predict")
async def predict(request: Request):
    body = await request.body()
    if not body or len(body) > MAX_BYTES:
        raise HTTPException(413, "image must be 1 byte .. 5 MB")
    img = cv2.imdecode(np.frombuffer(body, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(400, "not a JPG/PNG image")
    job = Job(img, asyncio.get_running_loop())
    worker.jobs.put(job)
    return await job.future
