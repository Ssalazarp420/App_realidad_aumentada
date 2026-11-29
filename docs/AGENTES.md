# Agentes y automatización — AR Furniture

Cómo trabaja Claude Code en este proyecto: qué piezas de automatización usamos, cómo funcionan y para qué sirven.
Cuando se agrega, cambia o quita una pieza, se actualiza este archivo.

Estado: ✅ en uso · 🕓 planificado · ❌ descartado

---

## 1. Objetivo

Reducir cuánto tiene que supervisar el desarrollador para detectar y corregir errores, **sin gastar tokens en lo que no aporta**.

La idea central: Claude debe poder **comprobar su propio trabajo** (tipos, lint, logs del teléfono, capturas) antes de devolver el control. Lanzar más agentes no sirve de mucho si ninguno puede verificar lo que hizo. El desarrollador solo interviene en lo que requiere sus manos u ojos: mover el teléfono para escanear superficies, o juzgar cómo se ve el AR.

## 2. Ciclo de trabajo

```mermaid
flowchart TD
    A["Claude edita código"] --> B{"Hook Stop:<br/>¿cambió código?"}
    B -- no --> F
    B -- sí --> C["tsc + expo lint"]
    C -- falla --> A
    C -- ok --> D["Skill verificar-telefono:<br/>logcat (+ captura si es visual)"]
    D -- errores --> A
    D -- ok --> E{"¿Requiere el mundo real?<br/>(planos, tracking, luz)"}
    E -- sí --> U["Pedir al usuario una prueba concreta"]
    U --> D
    E -- no --> F["Turno terminado"]
    F --> G["Antes del PR: /code-review"]
```

## 3. Piezas en uso

| Pieza | Tipo | Estado | Dónde |
|---|---|---|---|
| `abrir-app` | Skill | ✅ | [.claude/skills/abrir-app/](../.claude/skills/abrir-app/) |
| `verificar-telefono` | Skill | ✅ | [.claude/skills/verificar-telefono/](../.claude/skills/verificar-telefono/) |
| Verificación de código | Hook `Stop` | ✅ | [.claude/hooks/verificar-codigo.sh](../.claude/hooks/verificar-codigo.sh) |
| Revisión antes del PR | Subagente (`/code-review`) | ✅ | integrado en Claude Code |
| Plugin de Expo | Plugin | ✅ | [.claude/settings.json](../.claude/settings.json) |
| Memoria del proyecto | Memoria de Claude | ✅ | fuera del repo (`~/.claude/projects/…/memory/`) |

### 3.1 Skill `abrir-app`

**Objetivo:** levantar el entorno de desarrollo sin repetir los pasos a mano.

**Cómo:** [estado.sh](../.claude/skills/abrir-app/estado.sh) diagnostica qué falta: conexión adb, `adb reverse`, app instalada, Metro, cambios nativos desde el último build. Claude solo ejecuta los pasos que faltan.

**Se activa** cuando el usuario dice "abre la app", "levanta el entorno", "conecta el teléfono", etc.

### 3.2 Skill `verificar-telefono`

**Objetivo:** que Claude confirme por su cuenta si un cambio funciona en el dispositivo real.

**Cómo:** [verificar.sh](../.claude/skills/verificar-telefono/verificar.sh) devuelve una salida compacta:

```
APP=running(14765)
SCREEN=on LOCKED=no FOCUS=app
ERRORS=0
--- logs (máx. 40 líneas, sin duplicados) ---
```

| Opción | Uso |
|---|---|
| *(sin opciones)* | Estado y errores de los últimos 2 minutos |
| `--restart` | Reinicia la app y lee los logs desde el arranque (crashes, código que corre al montar) |
| `--shot` | Guarda una captura en `/tmp/ar-verificar/` para que Claude la vea |
| `--all` | Incluye también `console.log` (`I/ReactNativeJS`) |

**Reglas de ahorro:** primero los logs (baratos) y la captura solo si el cambio es visual o los logs no explican el problema. Fast Refresh primero, `--restart` solo cuando hace falta.

**Límites:**
- Con la pantalla bloqueada la captura sale negra y ARCore no corre: conviene subir el tiempo de bloqueo automático del teléfono mientras se desarrolla.
- La vista de cámara AR puede salir negra en las capturas; la UI de React Native encima sí se ve.
- Claude puede navegar la UI con `adb shell input tap`, pero no puede mover el teléfono.

### 3.3 Hook `Stop`: verificación de código

**Objetivo:** que ningún turno termine con errores de tipos o de lint.

**Cómo:** al final de cada turno de Claude, [verificar-codigo.sh](../.claude/hooks/verificar-codigo.sh):

1. Revisa si hay archivos `.ts`, `.tsx` o `.js` en `src/` o `scripts/` más nuevos que la última verificación correcta (`.expo/.ultima-verificacion`). Si no hay, termina en ~0,01 s.
2. Si los hay, corre `npx tsc --noEmit` y `npx expo lint` (~7 s).
3. Si alguno falla, devuelve los errores a Claude (exit 2) y Claude los corrige antes de terminar.
4. Para evitar bucles, si ya bloqueó una vez en el mismo turno, deja terminar.

**Desactivar:** quitar el bloque `hooks` de [.claude/settings.json](../.claude/settings.json).

### 3.4 Subagente de revisión: `/code-review`

**Objetivo:** que un agente con ojos frescos encuentre bugs que el agente que escribió el código no ve.

**Cómo:** antes de abrir un PR `feature/*` → `develop`, se ejecuta `/code-review` sobre el diff de la rama. Es el único uso habitual de subagentes, porque es donde el costo extra se justifica.

### 3.5 Plugin de Expo y memoria

- **Plugin `expo`:** da a Claude conocimiento actualizado de Expo SDK 57, que cambia en cada versión (ver [AGENTS.md](../AGENTS.md)).
- **Memoria:** Claude guarda preferencias y contexto entre sesiones (stack, flujo Gitflow, teléfono de pruebas, preferencia de ahorrar tokens). No está en el repo.

## 4. Lo que no usamos y por qué

| Idea | Estado | Motivo |
|---|---|---|
| Multiagentes para cada tarea | ❌ | Cuestan bastantes más tokens y, sin verificación, no corrigen mejor |
| Varios agentes en paralelo con worktrees | 🕓 | Solo hay un teléfono, así que las pruebas en el dispositivo siguen siendo de una en una. Útil más adelante para tareas sin teléfono (Supabase, docs) |
| Tests unitarios | 🕓 | Valen la pena cuando se toque la lógica pura de [src/ar/math.ts](../src/ar/math.ts) (transformaciones, anclajes) |
| Capturas automáticas en cada cambio | ❌ | Caras en tokens; los logs bastan para la mayoría de los cambios |

## 5. Qué sigue requiriendo al desarrollador

- Mover el teléfono: escanear superficies, detectar planos, probar el marcador de imagen.
- Juzgar la experiencia AR: estabilidad del tracking, escala y luz de los muebles.
- Desbloquear el teléfono o reconectar adb cuando cambia el puerto de depuración inalámbrica.
- Aprobar cambios en la configuración de Claude (`.claude/settings.json`).
