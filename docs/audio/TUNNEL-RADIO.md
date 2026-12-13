# KAMPUS / radio a través de las décadas

## Estado y alcance

La arquitectura, el panel y las **seis pistas musicales de prueba entregadas por la usuaria** están incorporados. Los originales WAV permanecen intactos en Downloads. Las versiones web AAC estéreo de 160 kbps están en `public/audio/tunnel/`, igualadas a aproximadamente -18 LUFS; `tunnel-music-delivery.json` registra hashes de origen, medidas, tamaños y procesamiento.

Se quitaron únicamente colas casi silenciosas (220 ms en Rebel, 60 ms en Cyber) y se aplicaron rampas técnicas de 6 ms para evitar discontinuidades de muestra. No se cambió el arreglo musical. Los empalmes de frase se validan por escucha: una rampa técnica no garantiza por sí sola que el bucle musical sea perfecto.

La interferencia de prueba **Dialing Through Stations** también está incorporada: mono AAC a 96 kbps, banda suavizada de 160 Hz a 4.5 kHz y sonoridad de aproximadamente -24 LUFS antes de su control de volumen ambiental. Utiliza exclusivamente el tramo original de 28 a 30 s, seleccionado por su ruido continuo y mayor variación espectral frente al inicio casi silencioso. Un empalme de 20 ms deja un loop final de 1.98 s, de unos 22 KB. Cada conexión reinicia el gesto desde cero; únicamente las canciones conservan su punto de reproducción. `tunnel-interference-delivery.json` registra las medidas y el hash del WAV original intacto. La sintonización con caída de señal y filtros se activa cuando el loop termina de cargar; hasta entonces se utiliza un fundido de salida y entrada sin superponer décadas. No se reutiliza audio de los juegos.

El bus ambiental tiene su propio AudioContext, salida, ganancias y filtros. No modifica ShutterSound, los sonidos de interacción, el AudioContext de Phaser, el volumen ni los assets de los juegos. El estado global de sonido existente es únicamente una entrada para habilitar o silenciar la radio.

## Comportamiento

- Al abrir la persiana, una introducción de dos segundos parte del dial y sintoniza directamente Cruiser 50. Se ignora la cámara teaser de Orbit durante esa introducción. El reloj empieza cuando el loop real está disponible, sin reproducir Orbit como relleno. También se aplica al volver a abrir la persiana.

- Se lee `camera.position.z` después de CameraRig en los frames que ya renderiza el túnel. No hay RAF, intervalos ni renderizados adicionales para el audio.
- Los destinos del header (`COLLECTION_NAV.cameraZ`) reproducen únicamente la música de su sección. El conector espacial ocupa las últimas seis unidades de la sección anterior, por lo que el ancla del header queda fuera de la interferencia.
- Cambiar de estación dispara una sintonización de 2.2 s por defecto: salida de la pista actual, radio sola, entrada de la nueva pista. Nunca hay dos músicas de décadas distintas sonando a la vez, tampoco en las colas de salida. El ruido se retira al completar la transición, aunque el usuario se quede quieto.
- Con scroll se dispara la sintonización antes del límite de sección, en el centro de esa franja; una histéresis espacial de 0.25 unidades evita fluctuaciones por pequeños movimientos. Retroceder sintoniza la estación anterior. Un salto rápido conserva el conector durante unos segundos.
- El header indica explícitamente el destino de audio: durante el traslado no se sintonizan todas las décadas intermedias. Se sostiene el dial hasta que transcurra la duración mínima y la cámara alcance el destino. Un nuevo clic sustituye el destino; scroll manual permite interrumpir el traslado y vuelve a seguir la posición real.
- Solo durante la sintonización hay un temporizador de 50 ms para actualizar la fase; no existe RAF de audio ni timer continuo al quedarse en una estación, ni se despierta el render 3D por el audio.
- Las automatizaciones nativas de AudioParam suavizan los cambios. La interferencia producida puede incluir fluctuaciones y pequeñas búsquedas de dial en su propio loop, sin crear osciladores ni ruido provisional en código.
- Desactivar la interferencia permite comparar el fundido de salida/entrada, conservando siempre la exclusividad de una sola década.
- Los loops musicales retienen su punto de reproducción cuando dejan de sonar. La interferencia comienza siempre desde el inicio del recorte. No se reinician por pequeños movimientos o por detener la cámara.
- Una pista de década y una interferencia reutilizable como máximo en régimen normal. Las colas musicales se desconectan antes de iniciar una nueva década.
- Carga serial y progresiva: primero la estación actual o el destino explícito, luego la interferencia y las adyacentes. Caché de hasta tres pistas decodificadas, más la interferencia; se cancelan descargas que dejan de ser relevantes y se liberan buffers lejanos. El AudioContext se crea en una interacción de teclado/puntero válida, nunca con autoplay forzado por scroll.
- La portada del minijuego conserva la música del túnel, incluida la carga inicial del modal. Al iniciar la partida o mostrar resultados, mute o CLOSED: fade de salida propio de la radio y suspensión del contexto a los 420 ms. Al regresar, recupera el offset y hace fade de entrada. El evento de apertura del juego no altera la música propia de Phaser.
- Pestaña oculta: silencio y suspensión inmediatos. Al volver, solo se recupera si corresponde al estado actual. Si el navegador bloquea el audio, se espera otra interacción válida.
- Los eventos nativos de video (`play`, `pause`, `ended`, `volumechange`, `emptied`) silencian la radio mientras hay un video reproduciéndose con audio. Las fotos no silencian la música. El sitio actual tiene galería de fotos; esta integración queda lista para un video promocional HTMLVideoElement.

## Panel temporal

Abrir el sitio con `?radioLab=1` (por ejemplo `http://127.0.0.1:5174/?radioLab=1`). Desplegar RADIO LAB. No aparece en la URL habitual y se oculta mientras hay un juego abierto.

Permite modificar volumen de música, volumen de interferencia, ancho espacial del conector, duración de sintonización, intensidad del filtro, suavizado y activación de interferencia. Los cambios son de sesión; Restablecer devuelve los valores de referencia. Importar los seis audios y el loop de interferencia desde el equipo para audicionar. Los archivos locales usan object URLs, no se suben, no se guardan en localStorage y se liberan al salir. Pulsar Activar radio si el navegador requiere un gesto. El mute global siempre prevalece. La interferencia usa por defecto ganancia 0.18 (antes 0.055) y entrada de 45 ms, para que el gesto corto se perciba. Solo en Radio Lab se conecta un medidor de señal real después de esa ganancia; muestra dBFS durante el conector y no se crea en el sitio normal.

Límites de importación: 8 MB por archivo, música de hasta 60 s, estática de hasta 60 s, mono o estéreo. La duración se comprueba después de decodificar. La caché de tres pistas evita mantener las seis en memoria; el peso decodificado depende del sample rate y la duración.

## Entrega de assets de producción

| Archivo previsto | Identidad | Tempo sugerido | Loop |
| --- | --- | --- | --- |
| cruiser-50.m4a | Rock & roll / rockabilly instrumental | 144 BPM | 16 compases, ~26.7 s |
| orbit-60.m4a | Space age pop / surf instrumental | 120 BPM | 16 compases, 32 s |
| groove-70.m4a | Disco / funk instrumental | 112 BPM | 16 compases, ~34.3 s |
| volt-80.m4a | Synth-pop / electro instrumental | 120 BPM | 16 compases, 32 s |
| rebel-90.m4a | Boom bap instrumental | 90 BPM | 16 compases, ~42.7 s |
| cyber-00.m4a | Y2K breakbeat / dance instrumental | 132 BPM | 16 compases, ~29.1 s |
| radio-tuning-28-30.m4a | Dialing Through Stations, recorte 28–30 s | Sin pulso marcado | 1.98 s |

Conservar masters WAV PCM de 24 bits / 44.1 o 48 kHz fuera de `public`. Entrega web sugerida: AAC-LC estéreo a 128–160 kbps, estática mono a 64–96 kbps. El archivo debe decodificar correctamente en los navegadores objetivo. Probar el empalme real del archivo comprimido, no solo el master. Corregir cualquier padding, silencio inicial/final o clic del loop antes de incorporarlo.

Orientación de mezcla: música alrededor de -18 LUFS integrados y true peak máximo -1 dBTP antes del gain ambiental; igualar por escucha y medición, no normalizar cada pico sin referencia. Estática aproximadamente -24 LUFS en esta prueba, sin transientes sobresalientes y con banda acotada (~180 Hz a 4.5 kHz); revisar en auriculares y parlantes. Estos valores son puntos de partida de producción y se ajustan por escucha. Los trims por década (`trimDb`) permiten correcciones finas sin tocar el máster de los juegos.

Guardar los archivos web en `public/audio/tunnel/` y completar las rutas relativas `audio/tunnel/<id>.m4a` del manifiesto y la ruta de interferencia. Hasta entonces permanecen nulas. Las seis rutas musicales y la interferencia ya están completas.

Registrar por cada asset: autor/proveedor, fecha, identificador de generación o compra, versión, evidencia de los derechos de uso previstos, master, edición final y niveles. No usar canciones comerciales ni samplear grabaciones sin autorización. Verificar las condiciones de la herramienta o de la licencia elegida antes de publicar.

## Prompts para generar externamente

Usar el bloque común seguido del prompt de cada década. La salida debe ser instrumental original. No solicitar imitaciones de artistas ni melodías conocidas.

### Bloque común

> Original instrumental music for KAMPUS FOOTWEAR, a premium sneaker campaign travelling through six decades via an analog radio dial. Sophisticated, stylish, rhythmically confident, tactile instrumentation and a memorable original musical motif. Music must support a visual experience, leaving room for interface sounds. No vocals, spoken words, lyrics, recognizable songs, artist imitation, commercial samples, nursery melodies, generic corporate stock music, chiptune or children's-game aesthetic. Deliver a seamless 16-bar loop at the stated tempo, starting directly in the groove, no fade-in, no fade-out, no introductory silence, no final crash or ending cadence. Keep the arrangement engaging but stable enough to loop repeatedly. Controlled transients and low end; consistent perceived loudness across the collection. Deliver a clean full-band master; radio filtering and tuning will be added separately in the website. Preserve reverb tails across the loop boundary.

### CRUISER 50

> 144 BPM, 4/4. Late-1950s instrumental rock & roll / rockabilly: warm clean electric guitar with a restrained slapback echo, upright bass with a subtle woody slap, rhythmic acoustic drums with brushed/snappy snare, and economical boogie piano fills. American diner and jukebox youth culture, playful confidence with mature production. A short original guitar riff, strong danceable backbeat and authentic performance dynamics. No exaggerated novelty effects, cartoon sound effects, guitar shredding or distorted modern rock. Sixteen bars, approximately 26.7 seconds, a perfectly continuous loop.

### ORBIT 60

> 120 BPM, 4/4. Early-1960s space-age pop meeting instrumental surf: spring-reverb electric guitar, rounded electric organ, tight acoustic percussion, warm bass and very subtle high-register space-age electronic accents. Optimistic lunar exploration, modernist interiors and retrofuturist wonder. Elegant syncopation, bright clear harmony and a memorable guitar/organ exchange. No spaceship sound effects, laser noises, cinematic crescendos or childish adventure cues. Sixteen bars, 32 seconds, continuous loop with spring-reverb tails connected.

### GROOVE 70

> 112 BPM, 4/4. Late-1970s disco/funk: expressive fingered electric bass with a distinctive syncopated line, dry rhythmic guitar with tasteful wah accents, acoustic four-on-the-floor kit, hi-hat movement, congas/shaker and restrained lush string phrases. Warm analog studio sound, stylish nightclub energy, irresistible pocket, premium fashion campaign. Original harmonic and melodic material; no recognizable disco references, cheesy fanfare, overcompressed festival house or solos that take over. Sixteen bars, approximately 34.3 seconds, seamless dance groove loop.

### VOLT 80

> 120 BPM, 4/4. Mid-1980s synth-pop / electro instrumental: warm analog poly-synth chords, a precise but expressive sequenced arpeggio, punchy electronic kick/snare with short controlled gated ambience, round synth bass and a concise original lead motif. Neon, urban movement and arcade culture interpreted as refined fashion, not an actual video-game soundtrack. No 8-bit sounds, novelty lasers, giant cinematic drums, retro parody or overly bright fatiguing leads. Sixteen bars, 32 seconds, seamless loop.

### REBEL 90

> 90 BPM, 4/4 with a subtle swung pocket. Original 1990s boom-bap instrumental: deep but controlled kick, dry punchy snare, warm electric/synth bass, sparse original electric-piano or jazz-organ chord stabs, understated vinyl-like texture and a few short original turntable scratches without any vocal fragments or copyrighted samples. Street basketball court confidence, rebellious and grounded, sophisticated editorial campaign. No rap, trap hi-hats, modern drill, aggressive distortion, comedy scratches or licensed-record samples. Sixteen bars, approximately 42.7 seconds, a seamless pocket that remains satisfying on repeat.

### CYBER 00

> 132 BPM, 4/4. Early-2000s Y2K electronic breakbeat / dance instrumental: crisp syncopated chopped-style drums made from original sounds, clean electronic bass, glassy digital synth chords, a short optimistic melodic motif and subtle technological texture. Shimmering silver, pink/cyan reflections, internet-era optimism and forward motion. Polished, spacious premium fashion production. No dubstep drops, aggressive glitch, cinematic risers, robotic voices, alarm sounds or children's-game melodies. Sixteen bars, approximately 29.1 seconds, seamless dance loop with no build-up or ending.

### Interferencia reutilizable

> Original sound-design texture: an elegant analog FM radio softly searching between stations, 10 seconds, perfectly seamless loop. Warm band-limited static, very subtle low-level fine crackle, small irregular fluctuations in clarity and one or two understated tuning whistles or soft narrow-band sweeps. No music, voices, announcers, recognizable broadcasts, electrical pops, piercing tones, aggressive hiss, sub-bass, cinematic whooshes, sci-fi lasers, robotic glitch or dramatic transitions. Calm enough to remain audible while a visitor stands still at the edge between stations. Smooth dynamics, soft transients and muted high frequencies. Mono, with no initial silence, no fade and no audible loop seam. This is a subtle premium interface atmosphere, not a startling sound effect.

## Validación

`npm run test:tunnel-radio` verifica el mapeo espacial, simetría al retroceder, continuidad en límites, exclusividad de estación, duración del conector, destinos del header, continuidad en la portada del juego, clamps, gesto inicial, carga serial y prioritaria, caché acotada, suspensión, retorno al offset, pestaña oculta, errores, cancelación y disposición. Usa un host de audio simulado; no acredita calidad musical ni compatibilidad audible final de los archivos de producción.

Antes de considerar cerrada la dirección sonora: importar los siete masters web, recorrer lentamente cada límite en ambas direcciones, detenerse en el centro 20 s, usar header para cruzar varias décadas, abrir/cerrar todos los juegos, probar mute en túnel y juego, CLOSED/OPEN, ocultar/volver, video con audio/mute, clicks y hover existentes, auriculares/parlantes y navegadores objetivo. Validar especialmente los loops comprimidos, mezcla perceptual, ausencia de clics y el fade corto al abrir un juego. Los niveles finales se eligen escuchando música real; el panel no sustituye esa revisión.
