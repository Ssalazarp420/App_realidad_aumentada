---
name: verificar-telefono
description: Comprueba en el teléfono que un cambio funciona (proceso vivo, errores JS/nativos en logcat, captura de pantalla) sin pedirle al usuario que pruebe. Usar después de cambiar código que afecta lo que corre en el dispositivo, o cuando el usuario reporte un crash o un comportamiento raro.
---

# Verificar en el teléfono

Objetivo: que Claude confirme por su cuenta si un cambio funciona, y que solo le pida al usuario lo que requiere sus ojos o sus manos (mover el teléfono, escanear superficies, juzgar cómo se ve el AR). Responder en español.

Requiere el entorno levantado (skill `abrir-app`). Si el script dice `DEVICE=none` o `METRO=stopped`, usar primero ese skill.

## Uso

```bash
bash .claude/skills/verificar-telefono/verificar.sh            # estado + errores de los últimos 2 min
bash .claude/skills/verificar-telefono/verificar.sh --restart  # reinicia la app y lee los logs del arranque
bash .claude/skills/verificar-telefono/verificar.sh --shot     # además guarda una captura (ruta en SHOT=)
bash .claude/skills/verificar-telefono/verificar.sh --all      # incluye console.log (I/ReactNativeJS)
```

La salida es compacta: `APP=`, `SCREEN= LOCKED= FOCUS=`, `ERRORS=` y como mucho 40 líneas de log sin duplicados.

## Cómo usarlo sin gastar de más

1. **Primero los logs, la captura solo si hace falta.** Un `ERRORS=0` con `APP=running` suele bastar para cambios de lógica. Pedir `--shot` cuando el cambio es visual o cuando los logs no explican el problema. Cada captura cuesta bastantes más tokens que los logs.
2. **Fast Refresh primero, `--restart` después.** Al guardar un archivo, Metro recarga solo. Usar `--restart` cuando cambie algo que corre al montar, el estado global, o cuando haya un crash.
3. **Si `SCREEN=off` o `LOCKED=yes`**, la captura sale negra y ARCore no corre: pedirle al usuario que desbloquee el teléfono. Si `FOCUS=other`, la app no está al frente.
4. **Si `APP=dead`**, hubo un crash nativo: buscar `F/` o `AndroidRuntime` en los logs.
5. **Navegar sin el usuario:** `adb shell input tap <x> <y>` con coordenadas de la captura original (1080x2400; si la imagen se muestra reducida, multiplicar por el factor indicado). Sirve para pantallas de UI. Para la escena AR (detectar planos, colocar objetos) hace falta que el usuario mueva el teléfono: pedírselo de forma concreta y luego volver a verificar.
6. **No repetir sin cambios.** Si un intento de corrección no cambia los logs, investigar la causa antes de volver a probar.

## Límites

- La cámara AR puede salir negra en las capturas por cómo ARCore dibuja su superficie. La UI de React Native encima sí se ve.
- Lo que depende del mundo real (calidad del tracking, luz, si el mueble "se siente" bien colocado) lo tiene que juzgar el usuario.
