"""ดาวน์โหลด construction-site-safety รุ่น 28 (YOLO) จาก Roboflow · คีย์อ่านจาก env ROBOFLOW_API_KEY เท่านั้น (ไม่เขียนลงดิสก์)
usage: python download.py /workspace/data/css28"""
import os, sys
from roboflow import Roboflow

dst = sys.argv[1] if len(sys.argv) > 1 else "/workspace/data/css28"
rf = Roboflow(api_key=os.environ.pop("ROBOFLOW_API_KEY"))
ds = rf.workspace("roboflow-universe-projects").project("construction-site-safety").version(28).download("yolov8", location=dst)
print("dataset at:", ds.location)
