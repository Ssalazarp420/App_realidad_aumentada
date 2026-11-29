#!/usr/bin/env bash
# Hook Stop: corre tsc y lint si cambió código desde la última verificación correcta.
# Si fallan, devuelve exit 2 para que Claude corrija antes de terminar el turno.

cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0
STAMP=.expo/.ultima-verificacion
INPUT=$(cat)

# Evitar un bucle infinito: si ya se bloqueó una vez en este turno, no volver a bloquear
echo "$INPUT" | grep -q '"stop_hook_active": *true' && exit 0

# Solo verificar si hay archivos de código más nuevos que la última verificación correcta
if [ -f "$STAMP" ] && [ -z "$(find src scripts -newer "$STAMP" \( -name '*.ts' -o -name '*.tsx' -o -name '*.js' \) -print -quit 2>/dev/null)" ]; then
  exit 0
fi

TSC=$(npx tsc --noEmit 2>&1)
TSC_OK=$?
LINT=$(npx expo lint 2>&1)
LINT_OK=$?

if [ $TSC_OK -ne 0 ] || [ $LINT_OK -ne 0 ]; then
  {
    echo "La verificación automática falló. Corregir antes de terminar:"
    [ $TSC_OK -ne 0 ] && echo "--- tsc ---" && echo "$TSC" | head -30
    [ $LINT_OK -ne 0 ] && echo "--- lint ---" && echo "$LINT" | head -30
  } >&2
  exit 2
fi

mkdir -p .expo && touch "$STAMP"
exit 0
