---
name: abrir-app
description: Levanta el entorno de desarrollo de AR Furniture en el teléfono (adb inalámbrico, adb reverse, Metro y abrir el development build) para seguir desarrollando. Usar cuando el usuario diga "quiero abrir la app", "abre la app", "levanta el entorno", "arranca Metro", "conecta el teléfono" o algo parecido.
---

# Abrir la app y dejar el entorno listo

Objetivo: terminar con el Redmi Note 11 conectado por adb, Metro corriendo en segundo plano y la app abierta cargando el bundle, para que el usuario siga desarrollando con recarga en caliente. Responder en español.

## 1. Diagnóstico

```bash
bash .claude/skills/abrir-app/estado.sh
```

Imprime `CLAVE=valor`. Hacer solo los pasos que falten según esa salida.

## 2. Conectar el teléfono (si `DEVICE=none`)

1. Si `MDNS` trae una dirección `ip:puerto`, probar `adb connect <ip:puerto>`.
2. Si no, pedirle al usuario el puerto con AskUserQuestion: en el teléfono, *Ajustes → Opciones de desarrollador → Depuración inalámbrica* muestra `IP:puerto` (la IP suele ser `192.168.1.47`; el puerto cambia cada vez que se reactiva). Luego `adb connect 192.168.1.47:<puerto>`.
3. Si `adb connect` falla con "failed to authenticate" o el teléfono nunca se emparejó, hace falta `adb pair <ip>:<puerto de emparejamiento> <código>` (opción *Vincular dispositivo con código* en el teléfono). Pedir esos datos al usuario.
4. Confirmar con `adb devices` antes de seguir. Si hay varios dispositivos, usar `adb -s <serial>` en los comandos siguientes.

## 3. Redirigir Metro (si `REVERSE=missing`)

```bash
adb reverse tcp:8081 tcp:8081
```

Hay que repetirlo cada vez que adb se reconecta.

## 4. ¿Hace falta recompilar? (si `APP_INSTALLED=no` o `NATIVE_CHANGED_SINCE_BUILD` no es `none`)

`NATIVE_CHANGED_SINCE_BUILD` es una heurística por fecha de archivos: revisar con `git log`/`git diff` si de verdad cambió algo nativo (nueva librería nativa, `app.json`, config plugins). Si solo cambió JS/TS, no recompilar.

Si hace falta, avisar al usuario que tarda ~5 min (~15 la primera vez) y ejecutar en segundo plano (`run_in_background`):

```bash
npx expo run:android --no-bundler
```

MIUI suele rechazar la instalación (`INSTALL_FAILED_USER_RESTRICTED`). En ese caso:

```bash
adb push android/app/build/outputs/apk/debug/app-debug.apk /sdcard/Download/ar-furniture-dev.apk
```

y pedirle al usuario que lo instale desde *Archivos → Descargas* en el teléfono. Esperar su confirmación.

## 5. Arrancar Metro (si `METRO=stopped`)

Lanzar con la herramienta Bash y `run_in_background: true` (nunca con `&`, y nunca en el mismo comando que un `pkill`, porque se mata a sí mismo):

```bash
npx expo start --dev-client --localhost
```

Agregar `--clear` si `METRO_NEEDS_CLEAR=yes` o si se acaba de ejecutar `npx expo install` (evita los errores `Tried to register two views with the same name`). Con `--clear` el primer bundle tarda ~90 s.

Esperar a que responda antes de seguir (usar Monitor con un bucle hasta que se cumpla):

```bash
until curl -s http://localhost:8081/status | grep -q packager-status:running; do sleep 2; done
```

Si `METRO=running` ya estaba, no lanzar otro: reutilizarlo.

## 6. Abrir la app en el teléfono

```bash
adb shell am start -a android.intent.action.VIEW -d "exp+ar-furniture://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"
```

Si falla, `adb shell monkey -p com.ssalazarp420.arfurniture 1` y decirle al usuario que elija `http://localhost:8081` en la lista de servidores.

Revisar la salida de Metro para confirmar que el bundle se descargó (`Android Bundled …`) y si aparecen errores rojos.

## 7. Reporte final

Resumen breve: qué estaba listo, qué se levantó, y que Metro queda corriendo en segundo plano (los cambios en JS/TS se ven al guardar; cambios nativos requieren el paso 4). Si algo no se pudo hacer, decir cuál paso y por qué.
