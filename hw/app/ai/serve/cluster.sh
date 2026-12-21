#!/usr/bin/env bash
# ระบบ Serving ของข้อ 7 บนเครื่องที่เช่า (1 โหนด × 2 GPU) · ดัดแปลงจาก LAB 6
#   cluster.sh up c1|c2|c3 [--per-gpu K]   เปิด server ตามแบบ + เขียน nginx.conf ของแบบนั้น + เปิด/reload NGINX
#   cluster.sh kill-gpu 1                  หยุด process ทั้งหมดของกลุ่ม GPU 1 (พอร์ต 82xx) ทันที (ใช้ตอน failover)
#   cluster.sh down | status
# c1 = 1 process GPU 0 MAX_BATCH=1 · c2 = 1 process GPU 0 micro-batching · c3 = K process ต่อ GPU × 2 GPU micro-batching
# env: HW (~/hw) · MODEL_PATH ($HW/weights/best.pt) · CONF_THRESHOLD (จาก train-config.json) · STUDENT_TAG · AI_API_KEY (ไฟล์ $HW/api_key.env)
#      NGINX_MODE=udocker (ค่าเริ่ม · nginx:1.27 แบบ LAB 6) | native (ใช้ /usr/sbin/nginx · ใช้ตอนซ้อม)  · FAKE=1 ใช้ server จำลอง (ซ้อม)
set -u
HW=${HW:-$HOME/hw}
CODE=$(cd "$(dirname "$0")" && pwd)
RES=$HW/results/serving; LOGS=$HW/logs; mkdir -p "$RES" "$LOGS" /root/hw/results/serving 2>/dev/null
KEYFILE=$HW/api_key.env
MODEL_PATH=${MODEL_PATH:-$HW/weights/best.pt}
NGINX_MODE=${NGINX_MODE:-udocker}
UD="udocker --allow-root"; CNAME=hw-nginx; IMAGE=nginx:1.27
say() { echo "[cluster] $*"; }
die() { echo "[cluster] ERROR: $*" >&2; exit 1; }
http() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$1" 2>/dev/null; }
port_of() { echo $(( 8000 + 100 * ($1 + 1) + $2 )); }

ensure_key() {
  [ -s "$KEYFILE" ] || ( umask 077; python3 -c "import secrets; print('AI_API_KEY=' + secrets.token_urlsafe(32))" > "$KEYFILE" )
  chmod 600 "$KEYFILE"; set -a; . "$KEYFILE"; set +a
  mkdir -p /root/hw/secrets; chmod 700 /root/hw/secrets
  ( umask 077; printf 'map $http_authorization $hw_auth_ok { "Bearer %s" 1; default 0; }\n' "$AI_API_KEY" > /root/hw/secrets/api_key_map.conf )
}

conf_threshold() {
  [ -n "${CONF_THRESHOLD:-}" ] && { echo "$CONF_THRESHOLD"; return; }
  python3 -c "import json; print(json.load(open('$HW/results/train/train-config.json'))['conf_threshold'])" 2>/dev/null || echo 0.25
}

server_pids() { pgrep -f "uvicorn server:app --host 127.0.0.1 --port $1" 2>/dev/null; pgrep -f "fake_server.py $1" 2>/dev/null; }

start_server() {   # start_server <gpu> <port> <mode>
  local g=$1 p=$2 m=$3
  if [ "${FAKE:-0}" = 1 ]; then
    nohup python3 "$CODE/fake_server.py" "$p" > "$LOGS/server_$p.log" 2>&1 &
  else
    ( cd "$CODE" && CUDA_VISIBLE_DEVICES=$g MODE=$m SERVER_ID=gpu$g-$p MODEL_PATH="$MODEL_PATH" IMGSZ=640 CONF_THRESHOLD=$(conf_threshold) \
      MAX_BATCH=32 MAX_WAIT_MS=5 YOLO_VERBOSE=False nohup python3 -m uvicorn server:app --host 127.0.0.1 --port "$p" --workers 1 --no-access-log \
      > "$LOGS/server_$p.log" 2>&1 & )
  fi
}

stop_servers() { local p; for p in 8101 8102 8103 8104 8201 8202 8203 8204; do kill -9 $(server_pids $p) 2>/dev/null; done; true; }

write_conf() {   # write_conf <out> <ports...>
  local out=$1; shift; local servers="" p tg=${STUDENT_TAG:?ตั้ง STUDENT_TAG}
  for p in "$@"; do servers+="        server 127.0.0.1:$p max_fails=1 fail_timeout=10s;"$'\n'; done
  python3 - "$CODE/nginx.conf.tpl" "$out" "$tg" "$servers" <<'PY'
import sys; tpl, out, tg, servers = sys.argv[1:]
open(out, "w").write(open(tpl).read().replace("@@TAG@@", tg).replace("@@SERVERS@@", servers.rstrip("\n")))
PY
  grep -q "$AI_API_KEY" "$out" && die "API key หลุดเข้า $out"
}

nginx_cmd() {   # nginx_cmd <conf> <args...>
  local conf=$1; shift
  if [ "$NGINX_MODE" = native ]; then nginx -c "$conf" "$@"
  else $UD run --nobanner --entrypoint="" -v "$conf":/etc/nginx/nginx.conf -v /root/hw/results/serving:/root/hw/results/serving -v /root/hw/secrets:/root/hw/secrets -v /run:/run "$CNAME" /usr/sbin/nginx "$@"; fi
}

ensure_nginx() {
  [ "$NGINX_MODE" = native ] && return
  command -v udocker >/dev/null || pip install -q --root-user-action=ignore udocker >/dev/null 2>&1 || die "ติดตั้ง udocker ไม่ได้"
  [ -d "$HOME/.udocker/bin" ] || $UD install >/dev/null 2>&1
  $UD ps 2>/dev/null | grep -q "$CNAME" || { $UD pull "$IMAGE" >/dev/null 2>&1 && $UD create --name="$CNAME" "$IMAGE" >/dev/null 2>&1 || die "สร้าง container nginx ไม่ได้"; }
  $UD setup --execmode=F3 "$CNAME" >/dev/null 2>&1
}

start_or_reload_nginx() {   # $1 = conf ที่จะใช้ (คัดลอกไป $HW/nginx.active.conf)
  cp "$1" "$HW/nginx.active.conf"
  nginx_cmd "$HW/nginx.active.conf" -t > "$LOGS/nginx_test.log" 2>&1 || { cat "$LOGS/nginx_test.log"; die "nginx.conf ไม่ผ่าน -t"; }
  if [ -s /run/hw-nginx.pid ] && kill -0 "$(cat /run/hw-nginx.pid)" 2>/dev/null; then
    kill -HUP "$(cat /run/hw-nginx.pid)"; say "nginx reload"
  else
    if [ "$NGINX_MODE" = native ]; then nginx -c "$HW/nginx.active.conf"
    else nohup setsid $UD run --nobanner --entrypoint="" -v "$HW/nginx.active.conf":/etc/nginx/nginx.conf -v /root/hw/results/serving:/root/hw/results/serving -v /root/hw/secrets:/root/hw/secrets -v /run:/run "$CNAME" /usr/sbin/nginx -g 'daemon off;' > "$LOGS/nginx_container.log" 2>&1 < /dev/null & fi
  fi
  for _ in $(seq 1 60); do [ "$(http http://127.0.0.1:8080/lb/health)" = 200 ] && return 0; sleep 0.5; done
  die "NGINX ไม่เปิดพอร์ต 8080"
}

cmd_up() {
  local cfg=${1:?c1|c2|c3}; shift; local per=4
  [ "${1:-}" = --per-gpu ] && per=$2
  ensure_key; ensure_nginx
  [ "${FAKE:-0}" = 1 ] || [ -f "$MODEL_PATH" ] || die "ไม่พบโมเดล $MODEL_PATH"
  stop_servers; sleep 1
  local ports=() mode=micro g k
  case "$cfg" in
    c1) ports=(8101); mode=single;;
    c2) ports=(8101);;
    c3) for k in $(seq 1 "$per"); do for g in 0 1; do ports+=($(port_of $g $k)); done; done;;
    *) die "แบบต้องเป็น c1 c2 c3";;
  esac
  for p in "${ports[@]}"; do start_server $(( p / 100 - 81 )) "$p" "$mode"; done
  local t0=$(date +%s)
  for p in "${ports[@]}"; do
    until [ "$(http http://127.0.0.1:$p/health)" = 200 ]; do
      [ $(( $(date +%s) - t0 )) -gt 600 ] && die "server $p ไม่พร้อมใน 600 วินาที (ดู $LOGS/server_$p.log)"; sleep 1
    done
  done
  local name=nginx.conf; [ "$cfg" != c3 ] && name=nginx_$cfg.conf
  write_conf "$RES/$name" "${ports[@]}"
  start_or_reload_nginx "$RES/$name"
  say "READY $cfg ports=${ports[*]} conf=$RES/$name ($(( $(date +%s) - t0 )) s)"
}

cmd_kill_gpu() {
  local g=${1:?gpu}; local p
  for p in $(seq $((8001 + 100 * (g + 1))) $((8004 + 100 * (g + 1)))); do kill -9 $(server_pids $p) 2>/dev/null; done
  say "killed GPU $g group at $(date -u +%H:%M:%S.%3N)"
}

cmd_status() {
  local p; for p in 8101 8102 8103 8104 8201 8202 8203 8204; do [ -n "$(server_pids $p)" ] && echo "port $p: $(http http://127.0.0.1:$p/health)"; done
  echo "nginx 8080: $(http http://127.0.0.1:8080/lb/health)"
}

cmd_down() {
  stop_servers
  [ -s /run/hw-nginx.pid ] && kill -QUIT "$(cat /run/hw-nginx.pid)" 2>/dev/null
  say "down"
}

case "${1:-}" in
  up) shift; cmd_up "$@";; kill-gpu) shift; cmd_kill_gpu "$@";; status) cmd_status;; down) cmd_down;;
  *) sed -n 2,9p "$0"; exit 1;;
esac
