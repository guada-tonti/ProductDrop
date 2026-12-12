# KAMPUS — estaciones TV + cuponera de pared

Las seis estaciones combinan las TV existentes con un módulo de cupones centrado debajo. Las TV se conservan exactamente: geometría, cable a pared, tamaño, posición, materiales, atlas, texto PLAY FOR PERKS, marco de color e iluminación. `tests/fixtures/arcadeTVGeometry.json` verifica el hash de todos los atributos de cada TV y su elevación.

## Cuponeras

- Sin pie, pedestal, riser ni estructura de piso. Placa trasera y pequeños separadores fijan el cuerpo a la pared.
- Ancho entre el 35% y el 50% de la TV, centrado horizontalmente; se comprueban la proporción y la separación del cable mediante tests.
- Ambas piezas mantienen la profundidad de ubicación de 23 m dentro de la sección. La TV sigue a −0,35 m de altura y la cuponera queda a −1,70 m, con una separación breve bajo el marco existente. No se conecta su papel ni su carcasa al cable de la TV.
- La profundidad completa de la cuponera se redujo al 50% del nuevo módulo, manteniendo fijo el plano de anclaje posterior. Incluye carcasa, perillas y pliegues de papel.
- Sombra suave de contacto contra la pared; no hay sombra de suelo ni geometría de apoyo inferior.

| Era | Módulo de pared | Relación con la TV |
|---|---|---|
| Cruiser 50 | Caja de bakelita con frente crema esmaltado, pequeña perilla y papel continuo | Misma carcasa marrón y mandos vintage |
| Orbit 60 | Cápsula crema/naranja, ranura baja y dos controles pequeños | Radios y terminación del TV espacial |
| Groove 70 | Mueble de madera con frente oscuro, labio metálico y tres cupones | Veta, marco oscuro y detalles de metal del gabinete |
| Volt 80 | Dispenser negro mate con rodillo, botón y luz de estado | Botonera y carcasa del CRT portátil |
| Rebel 90 | Módulo gris con protectores negros, ranura y pases individuales | Acabado industrial y extremos de goma del monitor |
| Cyber 00 | Impresora delgada de aluminio/plástico esmerilado y salida de papel | Marco metálico y costados claros del display |

## Un acceso por estación

La TV y la cuponera siguen teniendo sus propias superficies 3D clickeables, pero comparten un único marcador PLAY GAME. El hover de cualquiera activa ese marcador. La TV conserva su hover visual previo; pasar sobre la cuponera no modifica el tamaño ni el material de la TV. La apertura y cierre del arcade usan el mismo store, snapshot de cámara y suspensión del túnel.

La versión final siempre muestra TV y cuponera como una sola estación, con un indicador sobre la TV. Se retiraron el comparador temporal y los filtros por URL. El área de interacción incluye ambas piezas y el espacio intermedio; ambas se iluminan juntas.

## Rendimiento y reversibilidad

No hay nuevos assets, luces, texturas, shadow maps ni RAF. Se reutilizan los atlas y la sombra de contacto compartida; sigue habiendo una malla fusionada y un material por objeto. Solo las eras actual y adyacentes mantienen recursos residentes.

Las cuponeras anteriores con apoyo de piso y el código de su ubicación/interacción se guardan en `artwork/archive/floor-coupon-dispensers-v2/`. No se importan ni se cargan. Los Era Objects siguen archivados aparte y fuera del sitio. Para recuperar una versión anterior, extraer únicamente su rama box y elevación; no reemplazar las TV actuales.

La propuesta previa y sus referencias históricas están preservadas en `artwork/archive/floor-coupon-dispensers-v2/ENTRY-STUDY.floor-version.md`.
