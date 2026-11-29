#!/usr/bin/env bash
# Verifica la app en el teléfono: proceso vivo, errores JS/nativos y captura de pantalla opcional.
# Salida compacta para gastar pocos tokens.
# Uso: bash .claude/skills/verificar-telefono/verificar.sh [--restart] [--shot] [--wait N] [--all]
#   --restart  reinicia la app y lee solo los logs desde el arranque
#   --shot     guarda una captura y escribe su ruta en SHOT=
#   --wait N   segundos a esperar antes de leer logs (por defecto 8 con --restart, 0 sin él)
#   --all      incluye también los logs I/ de ReactNativeJS (console.log), no solo W/E

PKG=com.ssalazarp420.arfurniture
URL="exp+ar-furniture://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"
OUT_DIR="${TMPDIR:-/tmp}/ar-verificar"
RESTART=0; SHOT=0; WAIT=""; ALL=0
while [ $# -gt 0 ]; do
  case "$1" in
    --restart) RESTART=1 ;;
    --shot) SHOT=1 ;;
    --wait) WAIT="$2"; shift ;;
    --all) ALL=1 ;;
  esac
  shift
done
[ -z "$WAIT" ] && { [ "$RESTART" = 1 ] && WAIT=8 || WAIT=0; }

DEVICE=$(adb devices | awk 'NR>1 && $2=="device" {print $1; exit}')
if [ -z "$DEVICE" ]; then echo "DEVICE=none (usar el skill abrir-app)"; exit 1; fi
ADB="adb -s $DEVICE"

if ! curl -s --max-time 2 http://localhost:8081/status | grep -q "packager-status:running"; then
  echo "METRO=stopped (usar el skill abrir-app)"
fi

if [ "$RESTART" = 1 ]; then
  $ADB logcat -c
  $ADB shell am force-stop "$PKG"
  $ADB shell am start -a android.intent.action.VIEW -d "$URL" >/dev/null
fi
[ "$WAIT" -gt 0 ] && sleep "$WAIT"

PID=$($ADB shell pidof "$PKG" | tr -d '\r')
[ -n "$PID" ] && echo "APP=running($PID)" || echo "APP=dead"

# Con la pantalla apagada o bloqueada la captura sale negra y la cámara AR no corre
AWAKE=$($ADB shell dumpsys power | grep -q 'mWakefulness=Awake' && echo on || echo off)
LOCKED=$($ADB shell dumpsys window | grep -q 'isKeyguardShowing=true' && echo yes || echo no)
FOCUS=$($ADB shell dumpsys window | grep -m1 mCurrentFocus | grep -q "$PKG" && echo app || echo other)
echo "SCREEN=$AWAKE LOCKED=$LOCKED FOCUS=$FOCUS"

# Sin --restart: solo los últimos 2 minutos para no arrastrar errores viejos
SINCE=()
[ "$RESTART" = 0 ] && SINCE=(-T "$($ADB shell "date -d @\$((\$(date +%s) - 120)) '+%m-%d %H:%M:%S.000'" | tr -d '\r')")

JS_LEVEL=W; [ "$ALL" = 1 ] && JS_LEVEL=V
LOGS=$($ADB logcat -d -v brief "${SINCE[@]}" \
  ReactNativeJS:$JS_LEVEL ReactNative:E AndroidRuntime:E DEBUG:F libc:F Viro:E '*:S' 2>/dev/null \
  | grep -v '^---------' | sed -E 's/\([ 0-9]+\)//' | awk '!seen[$0]++')

ERRORS=$(printf '%s\n' "$LOGS" | grep -cE '^(E|F)/')
echo "ERRORS=$ERRORS"
if [ -n "$LOGS" ]; then
  echo "--- logs (máx. 40 líneas, sin duplicados) ---"
  printf '%s\n' "$LOGS" | tail -40 | cut -c1-300
fi

if [ "$SHOT" = 1 ]; then
  mkdir -p "$OUT_DIR"
  F="$OUT_DIR/shot-$(date +%H%M%S).png"
  $ADB exec-out screencap -p > "$F"
  echo "SHOT=$F"
fi
