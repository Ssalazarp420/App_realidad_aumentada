#!/usr/bin/env bash
# Diagnóstico del entorno de desarrollo: qué está listo y qué falta para abrir la app.
# Solo lee el estado, no cambia nada. Uso: bash .claude/skills/abrir-app/estado.sh

PKG=com.ssalazarp420.arfurniture
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
APK="$ROOT/android/app/build/outputs/apk/debug/app-debug.apk"

adb start-server >/dev/null 2>&1

# 1. Teléfono conectado por adb
DEVICE=$(adb devices | awk 'NR>1 && $2=="device" {print $1; exit}')
echo "DEVICE=${DEVICE:-none}"

# Servicios anunciados por mDNS (en WSL2 con red NAT suele salir vacío)
MDNS=$(adb mdns services 2>/dev/null | awk '/_adb-tls-connect/ {print $NF}' | head -1)
echo "MDNS=${MDNS:-none}"

if [ -n "$DEVICE" ]; then
  # 2. Redirección de Metro (8081) al teléfono
  if adb -s "$DEVICE" reverse --list 2>/dev/null | grep -q "tcp:8081 tcp:8081"; then
    echo "REVERSE=ok"
  else
    echo "REVERSE=missing"
  fi
  # 3. Development build instalado
  if adb -s "$DEVICE" shell pm list packages 2>/dev/null | grep -q "package:$PKG\$"; then
    echo "APP_INSTALLED=yes"
  else
    echo "APP_INSTALLED=no"
  fi
fi

# 4. Metro corriendo
if curl -s --max-time 2 http://localhost:8081/status | grep -q "packager-status:running"; then
  echo "METRO=running"
else
  echo "METRO=stopped"
fi

# 5. ¿Cambió algo nativo después del último build? (package.json, app.json, plugins)
if [ -f "$APK" ]; then
  echo "APK_BUILT=$(date -r "$APK" '+%Y-%m-%d %H:%M')"
  NEWER=$(find "$ROOT/package.json" "$ROOT/app.json" "$ROOT/plugins" -newer "$APK" 2>/dev/null | sed "s|$ROOT/||" | tr '\n' ' ')
  echo "NATIVE_CHANGED_SINCE_BUILD=${NEWER:-none}"
else
  echo "APK_BUILT=none"
fi

# 6. node_modules más nuevo que la última sesión de Metro → arrancar con --clear
if [ -d "$ROOT/.expo" ] && [ "$ROOT/node_modules/.package-lock.json" -nt "$ROOT/.expo" ]; then
  echo "METRO_NEEDS_CLEAR=yes"
else
  echo "METRO_NEEDS_CLEAR=no"
fi
