# KAMPUS — Play the decades

Seis minijuegos 2D funcionales, uno por sección, con acceso desde la estación de televisión y cuponera de la pared izquierda. Para ejecutar el proyecto y consultar la URL publicada, ver el [README principal](../../README.md).

## Nuevos accesos 3D

La versión activa de 12 props físicos (TV y dispensador por era; Era Objects archivados), sus referencias, ubicación y controles de comparación está documentada en [ENTRY-STUDY.md](ENTRY-STUDY.md). Prueba local: `http://127.0.0.1:5190/?entryLab=1`.

## Juegos y configuración

| Modelo | Juego | Mecánica | Duración | Bronze / Silver / Gold (puntos) |
|---|---|---|---:|---|
| Cruiser 50 | Shake It Up! | Elegir vaso, base, sabor y topping; entregar pedidos; error −3 segundos | 60 s | 300 / 700 / 1200 |
| Orbit 60 | Mission to the Moon | Plataformas, gravedad lunar, 3 vidas, estrellas y módulo final | 75 s | 250 / 650 / 1050 |
| Groove 70 | Boogie All Night | 4 columnas y chart fijo de 64 beats a 112 BPM, notas dobles y precisión | 34,286 s | 1000 / 2500 / 4500 |
| Volt 80 | Roller Rush | Secuencias de trucos con límite de tiempo y salto de conos; independiente del beat | 45 s | 500 / 1300 / 2500 |
| Rebel 90 | Rule the Court | Mantener para potencia, soltar y volver a presionar para precisión; parábola y rachas | 60 s | 300 / 800 / 1500 |
| Cyber 00 | Cyber Download | Tres carriles, archivos/CDs, virus y descarga al 100% | 60 s | 300 / 900 / 1400 |

`src/arcade/config.ts` concentra duración, BPM, paletas, textos, controles y umbrales. Las constantes específicas de cada recorrido/secuencia están en su escena independiente. En Orbit y Cyber, no terminar el objetivo limita la recompensa a Bronze. Los premios son 5%, 10% y 15%; se conserva el mejor, no se suman descuentos.

## Uso

1. Abrir la persiana y recorrer o seleccionar una sección.
2. Después de pasar la zapatilla, hacer hover sobre la televisión, la cuponera o el espacio entre ambas: se ilumina el conjunto y aparece un único marcador **PLAY GAME**. Click en la estación o el marcador para entrar.
3. Leer la pantalla de inicio y pulsar **START GAME**. Todos los juegos tienen controles de teclado y/o botones táctiles equivalentes. Cruiser se opera con mouse/touch.
4. **PAUSE** / Escape para pausar; al ocultar la pestaña queda pausado y se reanuda explícitamente. El control de sonido es el mismo del túnel.
5. La **X** de cierre o **BACK TO DROP** vuelve al recorrido sin resetear su posición. Se guardan y restauran currentZ, targetZ y velocityZ exactamente, conservando el recorrido pendiente.

Los récords y mejores premios usan `kampus.arcade.v1.<id>` en localStorage. Si el almacenamiento no está disponible, se puede jugar normalmente. Son recompensas de demostración por dispositivo, sin cupones canjeables ni conexión con el checkout. La validación comercial futura requiere backend; el dato local no es una prueba de compra ni de partida verificada.

## Presentación modal (prueba)

En desktop (>900px), las seis experiencias usan el mismo modal de bordes rectos, centrado, con margen mínimo de 40px. En mobile se conserva la presentación de pantalla completa. El selector temporal **FULLSCREEN / MODAL** del header permite comparar en desktop sin reiniciar la partida ni cambiar su pausa, puntaje o tiempo. Afecta inicio, partida, pausa y resultados.

El escenario conserva 960×540 (16:9). Se miden los bloques reales de header/HUD/controles/footer para ajustar el ancho completo a la altura disponible, con tope de 1120px, evitando franjas laterales dentro del escenario. El resto de la interfaz conserva su arte y mecánicas.

La apertura/cierre usa fade + escala 0,985→1 durante 220ms y blur progresivo de 4px con oscurecimiento del 12%. Respeta `prefers-reduced-motion`. Al abrir se hace una única captura del canvas antes de montar Phaser: una copia 2D temporal mantiene el encuadre aunque se borre o redimensione el buffer WebGL. No se activa `preserveDrawingBuffer`, no se exportan imágenes/base64 ni se captura en cada frame. El render loop 3D, tweens e inputs permanecen suspendidos hasta terminar el cierre. La copia se elimina al presentar el primer frame del túnel reactivado. La cámara inicial del Canvas mantiene una referencia estable para evitar que cambios de UI la reinicien.

Verificado en navegador: proporción exacta y escenario sin franjas en Cruiser y Orbit; frames del túnel constantes durante juego/pausa; alternancia de presentación; destrucción del juego y eliminación de captura al cerrar; mobile 390×844 ocupa todo el viewport sin selector. Compilación y pruebas de arcade/render correctas.

## Arquitectura

- `store.ts`: estado mínimo de apertura/sonido y snapshot de cámara. No importa Phaser.
- `ArcadeGate.tsx`: carga diferida del overlay solo al abrir un acceso.
- `ArcadeOverlay.tsx`: sistema compartido de inicio, HUD, controles accesibles/táctiles, pausa, resultados, sonido y premios.
- `runtime.ts`: importación de Phaser y únicamente la escena seleccionada. Phaser **3.90.0**, fijado en package-lock. Canvas 2D 960×540, FIT, pixelArt, roundPixels y máximo 60 FPS.
- `BaseScene.ts`: loader del pack elegido, teclado/punteros, HUD a ~10 Hz, poses, efectos, reloj y fin de partida.
- `scenes/*Scene.ts`: seis controladores independientes que reutilizan la base.
- `math.ts`: colisiones de aterrizaje, precisión de tiro, ventanas de ritmo y chart determinista.
- `diagnostics.tsx`: contadores exclusivos de desarrollo con `?arcadeQA=1`; sin polling ni loop adicional.

El build separa Phaser (~1,48 MB minificado / ~341 KB gzip), el overlay y las seis escenas en chunks diferidos. Phaser y los packs gráficos/audio no se solicitan al iniciar el túnel. El overlay de inicio carga solo el fondo y retrato elegidos; START carga el motor y el pack de ese juego. Los objetos compartidos se entregan en un atlas único de 512×512.

## Exclusión de render y limpieza

`FrameDriver.setSuspended()` cancela el RAF del túnel independientemente de la opción de pausa en pestaña oculta. `RenderScheduler` suspende también los tweens registrados. Los inputs de cámara se bloquean durante el juego y la capa del túnel queda inert. No se desmonta ni resetea la escena 3D.

Al pausar, Phaser pausa audio/sistemas y duerme su TimeStep. Los eventos de foco/visibilidad mantienen el reposo si sigue pausado. Al cerrar, `destroy(true, false)` seguido del `step` público procesa pendingDestroy antes de permitir que el túnel vuelva a renderizar, incluso si el juego estaba pausado. Se destruyen escenas, loader, texturas, listeners, timers, tweens, audio y canvas; no se reutilizan instancias antiguas. Las importaciones tardías se descartan y destruyen si ya se cerró el overlay. Los osciladores de efectos se detienen/desconectan y el sonido de recompensa también tiene cleanup.

Referencia del ciclo de vida: [API oficial de Phaser Game 3.90](https://phaser.io/oss/docs/api-documentation/3.90.0/class/game).

## Arte y assets

Los originales adjuntos no se modificaron. Los recursos nuevos están bajo `public/games/kampus-arcade-v1/`; los antiguos `public/games/orbit-run/` y todos los GLB se conservan.

- Orbit usa la plancha de 16 poses adjunta por la usuaria.
- Cruiser, Groove, Volt, Rebel y Cyber tienen planchas nuevas generadas con la herramienta integrada de imágenes, guiadas por el personaje de Orbit, el board de cada época y la foto de su zapatilla.
- Los fondos de Cruiser, Groove, Volt, Rebel y Cyber se extraen del área de escenario de los boards suministrados, sin UI ni personajes del board. Rebel tiene un recorte v2 para excluir el panel contiguo.
- Orbit tiene un fondo limpio nuevo (sin monedas ni plataformas decorativas que puedan confundirse con colisiones), terreno, plataforma, módulo y rocas propios.
- Un atlas de 16 objetos ilustrados contiene vasos/shakes, botella, fresa, chocolate, crema, cereza, pelota, estrella, carpeta, CD, virus, cono y destellos. La construcción del milkshake usa capas, líquido y toppings.
- Se entregan `character.webp`, `portrait.webp` y `celebrate.webp` independientes por modelo. Celdas 256×256, transparencia, escala común por plancha, baseline a 248 px y filtrado nearest-neighbour. WebP lossless; no se modifican los PNG maestros. Los sprites se dibujan con anclaje inferior estable.

### Inventario de animación

| Modelo | Frames | Uso de poses |
|---|---:|---|
| Cruiser | 8 | idle, mezcla (1/6), entrega (2), éxito (3/7), error (4), selección (5) |
| Orbit | 16 | ciclo correr (0–7), idle (8/9), preparación (10), salto/aire (11/12), aterrizaje (13), daño (14), celebración (15) |
| Groove | 8 | idle, pasos ← ↑ ↓ → (1/2/4/3), giro (5), deslizamiento (6), celebración (7) |
| Volt | 8 | idle, patinaje (1/2), salto (3), giro (4), backwards (5), un pie (6), desequilibrio (7) |
| Rebel | 8 | idle, preparación (1), potencia (2), lanzamiento (3), follow-through (4), acierto (5), fallo (6), celebración (7) |
| Cyber | 8 | idle, carriles (1/2), captura (3/4), virus (5), éxito (6/7) |

Cambiar el arte no requiere reescribir la mecánica: conservar la grilla/índices o ajustar el mapa de frames de la escena. Las imágenes nuevas son animación por poses más ciclos y movimiento procedural; una revisión artística posterior puede aumentar los in-betweens manteniendo el mismo contrato.

Inventario/orígenes: [asset-manifest.json](asset-manifest.json). Prompts y referencias: [PROMPTS.md](PROMPTS.md). La procedencia local no se publica dentro de un manifiesto en public.

## Audio original

`scripts/arcade/compose-music.py` compone 16 barras por tema mediante síntesis propia, sin samples ni melodías comerciales. Rock & roll, retro espacial, disco/funk, electro, boom bap y electrónica Y2K se distinguen por BPM, acordes, bajo, percusión y timbre. Son arreglos sintetizados de estética de juego, no grabaciones de bandas. Efectos de acierto/error y recompensa también son originales.

Los WAV maestros están fuera de public en `artwork/arcade-audio-v1/`. Cinco temas se entregan como AAC mono 64 kbps en M4A; Groove conserva WAV PCM 22.050 Hz para mantener su referencia exacta. El chart de Groove no usa aleatoriedad: notas de beat 4 a 62 y dobles cada 8 beats, leídas contra `music.seek` (Web Audio). El reloj espera el inicio real de la música si el navegador exige desbloquear audio. Mute conserva el reloj; pausa detiene música y partida juntos. Audio Bluetooth/latencia de dispositivos debe calibrarse si se busca precisión competitiva más estricta.

## Reproducción de assets

```sh
# Necesita sharp instalado en tools/model-lab (herramienta offline, no dependencia del navegador).
npm ci --prefix tools/model-lab
# No sobrescribe entregables existentes: usar otra carpeta para una nueva versión.
node scripts/arcade/prepare-assets.mjs public/games/kampus-arcade-v2
python3 scripts/arcade/compose-music.py artwork/arcade-audio-v2
sh scripts/arcade/encode-audio.sh artwork/arcade-audio-v2 public/games/kampus-arcade-v2
python3 scripts/arcade/compose-reward.py public/games/kampus-arcade-v2/shared/reward.wav
```

Las rutas de fuentes y recortes están explícitas en el script/manifiesto y deben apuntar a los archivos locales de cada artista. Actualizar la versión del directorio en `config.ts` y las URLs compartidas de BaseScene/Overlay si se crea un nuevo pack. El script de preparación protege archivos existentes. La codificación AAC usa `afconvert` de macOS; en otros sistemas se requiere un encoder AAC equivalente. Los assets suplementarios de Orbit/props y el recorte corregido de Rebel se conservan en esta versión junto a sus fuentes/prompts.

## Verificación

```sh
node tests/arcade.test.mjs
npm run typecheck
npm run test:render
npm run test:interaction
npm run test:images
npm run test:launch
npm run test:sound
npm run test:shadow
npm run build
```

Las pruebas de arcade ejecutan los seis controladores reales con límites de render/audio simulados: pedidos correctos/incorrectos, llegada/caída lunar, precisión musical, trucos, tiro de dos etapas, descarga completa/virus; ningún carril fijo completa la descarga sin jugar, y una ruta activa sí puede completarla; también recompensas, récord sin acumulación, assets y restauración exacta de cámara. No sustituyen jugar en dispositivos físicos.

En Chrome se verificaron acceso/carga individual de los seis juegos, movimiento y recolección en Orbit, pedidos en Cruiser (360 puntos → Bronze 5% guardado), canción de Groove (récord/recompensa persistentes), secuencias/obstáculos de Volt, carga→precisión→vuelo en Rebel, carriles de Cyber, pausa/mute y reapertura. Los contadores mostraron, por ejemplo, túnel congelado en 837 mientras el juego avanzaba; en pausa permanecieron fijos los contadores de ambos motores; al cerrar, Live games volvió a 0 y el túnel retomó frames. Se trata de comprobación de ciclo de vida, no de una certificación de FPS/energía en todos los teléfonos.

La combinación de balance, frecuencia de obstáculos y tolerancias se puede ajustar con pruebas de usuarios; no hay llamadas a checkout, emisión de cupones ni persistencia remota.

Validación responsive: viewport CSS 390×844, controles de carril operables, pausa con contadores congelados y restauración del viewport de escritorio. Es una emulación de tamaño, no una certificación en hardware móvil físico.

Smoke final tras una recarga limpia: Orbit y Rebel cargaron sus assets/audio, se pausaron, se cerraron y regresaron al túnel. Cero errores nuevos en consola y cero canvas de juego al cerrar. Capturas: [Orbit final](screenshots/kampus-arcade-orbit-final.jpg), [Rebel final](screenshots/kampus-arcade-rebel-final.jpg), [resultado Cruiser](screenshots/kampus-arcade-cruiser-results.png).
