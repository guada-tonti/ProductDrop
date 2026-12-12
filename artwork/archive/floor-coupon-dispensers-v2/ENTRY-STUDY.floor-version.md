> Los seis Era Objects fueron retirados del sitio. Sus geometrías y gráficos están archivados en `artwork/archive/era-objects/`; no se generan, importan ni cargan en producción. Quedan activos únicamente TV y dispensadores.

# KAMPUS — TV y dispensadores físicos / versión 2

La nueva tanda conserva dos accesos nuevos al minijuego por era y reemplaza las TV grandes y las cajas abiertas anteriores por aparatos compactos y dispositivos promocionales construidos. La TV y el dispenser siguen juntos a **23 m de la entrada, en la pared izquierda después de la fotografía**. Los terceros objetos de la derecha están archivados y no se cargan.

## Propuesta por década

| Era | TV / display | Dispenser / objeto promocional |
|---|---|---|
| Cruiser 50 | Carcasa marrón tipo bakelita, frente crema esmaltado, marco de metal envejecido, vidrio curvo, dos perillas, altavoz y antena pequeña | Dispenser de tickets esmaltado sobre pie metálico, mando lateral, ranura y tira de papel articulada |
| Orbit 60 | Cápsula crema/naranja con marco interior oscuro, controles bajos y transmisión monocroma | Terminal de pases de misión con carcasa más recta, apoyo metálico y tickets continuos |
| Groove 70 | Gabinete rectangular de chapa de madera, altavoz textil lateral y mandos metálicos | Exhibidor de cartón mate con cantos kraft visibles, bandeja abierta, cinco cupones y pequeño riser de madera |
| Volt 80 | CRT portátil negro mate, botonera horizontal, luz de estado y asa superior | Máquina de bonus tickets de chapa pintada, frente reemplazable, ranura, papel y rejillas |
| Rebel 90 | Mini monitor de video gris con protectores laterales, botones bajos y vidrio CRT | Bandeja de pases deportivos en cartón impreso, pestañas y cabecera, sobre una base de retail pintada |
| Cyber 00 | Display plano con marco de aluminio y costados de plástico esmerilado, mando pequeño y cableado | Impresora de rewards con cuerpo metálico, cabezal superior, pulsador y papel continuo |

La gráfica KAMPUS pasa de grandes bloques publicitarios a placas, frentes impresos y contenido de transmisión: Lucky Break / Mission Bonus / Good Vibes / Press Play / Hidden Game / Play.exe. Las cinco pantallas CRT tienen curvatura geométrica suave; el LCD de Cyber es plano. No se copian marcas ni aparatos exactos de terceros.

## Referencias aplicadas

- [National Museums Scotland, TV de bakelita y portátiles](https://www.nms.ac.uk/collections/search/results?object-name=Television&page=1&view=cards): materialidad y construcción de los 50; [Smithsonian, Predicta de 1959](https://www.si.edu/object/predicta-television-princess-model%3Achndm_2008-29-1): esmalte, metal, rejillas y controles físicos.
- [Sony, hitos de televisión](https://www.sony.com/SonyInfo/CorporateInfo/History/sonyhistory-c.html): televisores portátiles de transistores de 1960. La cápsula de Orbit combina esa escala de aparato con el [lenguaje Space Age del V&A](https://www.vam.ac.uk/articles/space-age-chairs).
- [Science Museum, televisores de colección](https://collection.sciencemuseumgroup.org.uk/search/categories/television): proporciones, altavoces, mandos y diversidad de gabinetes. El mueble de madera de Groove es una interpretación audiovisual de época, no una reproducción de un modelo específico.
- [Sony, cronología de televisores y monitores](https://www.sony.com.mx/corporate/MX/acerca/infocorporativa/historia_productos_televisores.html): separación entre TV portátil y monitor de video para las versiones 80/90.
- [Apple, displays presentados en julio de 2000](https://www.apple.com/newsroom/2000/07/19Apple-Unveils-All-New-Family-of-Displays-to-Complement-Power-Mac-G4-Cube-and-Power-Mac-G4/): cuerpos de cristal/plástico claro, CRT y paneles planos como contexto del display Cyber. La versión KAMPUS usa acabado esmerilado, sin transmisión óptica costosa.
- [Science Museum, máquinas de tickets](https://collection.sciencemuseumgroup.org.uk/search/object_type/platform-ticket-machine): referente constructivo para chapa pintada, placas esmaltadas y emisión de tickets. Los seis dispensadores son propuestas de campaña originales, no reconstrucciones históricas.

## Integración

- TV de **1,65–1,96 m de ancho**, frente a los 3 m anteriores. Profundidad final alrededor de 0,37–0,55 m, incluidos controles y soporte; no se vuelve a la profundidad inicial del primer prototipo.
- Montaje en pared mediante placa y dos raíles, pernos y cable que termina en un pasacables. No reaparecen las patas ni la gran tabla retiradas anteriormente.
- Dispensadores de menos de **1,1 m de ancho**, con base, pie, riser o gabinete apoyado en el piso. El objeto se origina a −3,18 m y ninguna tira de papel atraviesa el suelo.
- Frentes impresos dentro de superficies físicas; vidrio delante del marco, no enterrado en una tapa sólida. Espesores de papel milimétricos, diferencias de altura y pequeñas inclinaciones en los cupones.
- Sombras de contacto estáticas ajustadas al tamaño nuevo. Perspectiva real de la pared y el piso, con iluminación existente del túnel.
- Se conserva hover de escala 1→1,025, marcador PLAY GAME, sonido de interacción, bloqueo de drag y el mismo modal del arcade. Galería, inspección, firma y otro arcade abierto bloquean los accesos.

## Materiales y rendimiento

`entryGeometry.ts` asigna a cada pieza UV, color/sombreado fijo y un atributo estático `propSurface` (rugosidad, metalicidad y emisión leve del vidrio). `entryMaterial.ts` incorpora ese atributo al shader Standard existente. Esto permite metal, pintura, bakelita/plástico mate, madera, tela, cartón, papel y vidrio en **una sola malla/material por prop**, sin forzar el mismo brillo a todo el aparato.

No se agregan luces, normal maps, pases de transmisión ni loops de animación. El grano y las vetas están en seis atlas **WebP lossless 1024²**, que ahora suman aproximadamente **383 KiB**, frente a los 478 KiB anteriores. Las nuevas TV tienen **790–1300 triángulos** y los dispensadores **194–530**. Se conservan cinco draw calls adicionales por era (incluido el marco de la TV) contando las sombras estáticas, hasta tres eras residentes y descarte por frustum.

La carga continúa pasando por la cola progresiva; los recursos se liberan al salir de las eras vecinas. El túnel se suspende durante el arcade y conserva su captura estática, sin renderizar 3D y juego a la vez.

## Prueba y comparación

Abrir `http://127.0.0.1:5190/?entryLab=1`, levantar la persiana y pulsar **VIEW PROP AREA**. El panel permite ALL / TV / REWARD BOX / ORIGINAL. Cambiar de era con el header para recorrer las seis propuestas. ORIGINAL oculta los accesos nuevos y conserva el túnel; no restaura el prototipo plástico anterior.

Fuentes editables: `artwork/arcade-entries/`; generador: `scripts/arcade/build-entry-art.mjs`. El build consume los WebP ya generados y no depende de sharp. `npm run test:arcade-entries` verifica volumen, escala, suelo, UV, atributos de materiales, presupuesto de polígonos, assets y filtros reversibles. Se mantienen las pruebas de arcade y suspensión del render.
