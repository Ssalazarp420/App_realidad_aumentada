# Guía de uso — AR Furniture

Cómo usar la app para que detecte bien las superficies y los objetos queden fijos en su lugar.
Esta guía es la base del tutorial que se mostrará dentro de la app (ver [PLAN](PLAN.md), Fase 9).

---

## 1. Cómo "ve" el espacio la app

La app usa **ARCore** de Google. ARCore calcula distancias igual que tus ojos: compara el mismo punto visto desde **dos posiciones distintas** (paralaje).

| Movimiento | Qué entiende ARCore | Resultado |
|---|---|---|
| ✅ **Desplazar el teléfono** de lado a lado o caminar alrededor de una zona | Ve el mismo lugar desde varios ángulos y triangula la distancia | Detecta el piso rápido y con precisión |
| ❌ **Girar sobre tu propio eje** (panorámica de 360°) | Solo cambia la dirección de la cámara, no su posición: no puede medir profundidad | Tarda en detectar superficies y los objetos "flotan" o se desplazan |

> **Regla práctica:** mueve el teléfono como si quisieras ver el lugar desde otro ángulo, no como si tomaras una foto panorámica.

---

## 2. Paso a paso para colocar un mueble

1. **Abre la app → Iniciar AR.** Si aparece *"Mueve el teléfono lentamente…"*, ARCore todavía se está ubicando.
2. **Abre el inventario (＋)** y elige un mueble.
3. **Apunta a una zona con textura** a 1–2 m de distancia, con el teléfono inclinado unos 45° hacia el piso.
4. **Desplaza el teléfono de lado a lado** 30–50 cm durante 2–3 segundos, como si limpiaras una ventana. No basta con girar la muñeca. Mientras escanea verás **puntitos**: es lo que ARCore va reconociendo.
5. Cuando aparezca el **círculo blanco** en el piso, muévelo hasta el lugar deseado y pulsa **✓ Colocar**.
6. **Camina alrededor con calma.** Mientras más zonas de la habitación vea ARCore, mejor reconoce el lugar cuando vuelves a mirar el objeto.

**Deshacer (🗑)** quita el último objeto colocado.

---

## 3. Superficies: cuáles funcionan mejor

| Funciona bien ✅ | Funciona mal ❌ |
|---|---|
| Baldosas con juntas visibles | Piso liso de un solo color |
| Madera, parqué | Superficies brillantes o reflectantes (vidrio, porcelanato pulido, pantallas) |
| Alfombras, tapetes | Zonas muy oscuras |
| Mesa con objetos encima | Superficies blancas sin detalle |

- Si tu piso es liso, pon encima una revista, un tapete o unos zapatos para darle puntos de referencia a ARCore.
- **¿Mesa o piso?** Las dos sirven. La mesa se detecta más rápido porque está más cerca de la cámara, pero el objeto queda encima de ella. Para ver muebles a tamaño real, usa el piso.

---

## 4. Iluminación

- Usa **buena luz**, idealmente luz natural o una habitación bien iluminada.
- Evita el **contraluz**: no apuntes hacia una ventana con sol directo.
- Con poca luz, ARCore pierde el seguimiento y los objetos pueden desplazarse.

---

## 5. Colocar con marcador (opcional)

Si el piso es difícil de detectar, puedes usar el **marcador impreso** como referencia:

1. Imprime [`marcador-imprimible.png`](marcador-imprimible.png) **a tamaño real** (100 %, sin "ajustar a página"): el cuadrado con borde negro debe medir **15 cm**.
2. Ponlo sobre el piso, bien iluminado y sin reflejos.
3. En la app elige un mueble y apunta la cámara al marcador desde 30–50 cm. El objeto se coloca sobre él y queda fijo, aunque el marcador salga de la vista.

Sin impresora, puedes mostrarlo en un monitor con [`marcador.html`](marcador.html), que se calibra con una tarjeta bancaria para que mida 15 cm reales.

---

## 6. Problemas frecuentes

| Problema | Causa probable | Solución |
|---|---|---|
| No aparece el círculo | ARCore no ha detectado una superficie | Desplaza el teléfono de lado a lado (no lo gires); busca una zona con textura y buena luz |
| El círculo aparece y desaparece | Superficie con poco detalle o al límite de lo detectado | Acércate o apunta a una zona con más textura |
| El objeto se desplaza o "flota" | Se colocó antes de que ARCore entendiera bien el espacio, o hay poca luz | Deshaz, escanea un poco más moviéndote y vuelve a colocarlo |
| El objeto no está al volver la mirada | ARCore perdió el seguimiento (movimiento brusco, cámara tapada, poca luz) | Vuelve despacio a la zona donde lo colocaste; ARCore suele reubicarse solo |
| El objeto se ve más grande o pequeño con el marcador | El marcador no mide 15 cm | Imprime a tamaño real o recalibra `marcador.html` |
