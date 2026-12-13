# KAMPUS — IC26 DROP

Experiencia web interactiva para una colección de seis zapatillas inspiradas en las décadas de 1950 a 2000. Un túnel 3D conecta productos, fotografías de campaña, estaciones de juego y una banda sonora que cambia con el recorrido.

**[Ver el proyecto en vivo](https://guada-tonti.github.io/ProductDrop/)**

## La experiencia

- **Entrada con persiana:** un clic en cualquier parte de la pantalla inicial abre el recorrido y permite activar el audio del navegador. El control de sonido funciona por separado.
- **Seis secciones:** Cruiser 50, Orbit 60, Groove 70, Volt 80, Rebel 90 y Cyber 00. Se recorren con scroll o desde la navegación del header.
- **Productos y campañas:** detalles de las zapatillas y galerías de imágenes integradas al espacio.
- **PLAY FOR PERKS:** cada sección tiene una estación de televisión y cuponera 3D que funciona como un único acceso al minijuego. El indicador aparece después de pasar la zapatilla.
- **Juegos en modal:** en desktop, el túnel permanece visible como fondo estático con blur sutil. En mobile, los juegos se presentan en pantalla completa. Al cerrar se recupera la posición del recorrido.
- **Radio por década:** cada zona tiene su propia música; una breve sintonización conecta los cambios de sección sin superponer canciones de distintas épocas. La música del túnel continúa en la portada del juego y cede a la música de la partida al comenzar.

## Minijuegos

| Colección | Juego | Mecánica |
| --- | --- | --- |
| Cruiser 50 | Shake It Up! | Preparar y entregar milkshakes según los pedidos. |
| Orbit 60 | Mission to the Moon | Saltar entre plataformas lunares, recoger estrellas y llegar a la base. |
| Groove 70 | Boogie All Night | Seguir las flechas al ritmo de la música. |
| Volt 80 | Roller Rush | Completar secuencias de trucos y saltar obstáculos. |
| Rebel 90 | Rule the Court | Encestar controlando la potencia y la precisión del tiro. |
| Cyber 00 | Cyber Download | Cambiar de carril, recolectar archivos y evitar virus. |

Las pantallas iniciales muestran los controles y los rangos de puntaje necesarios para Bronze, Silver y Gold, equivalentes a descuentos de demostración del **5%, 10% y 15%**. En Orbit y Cyber, Silver y Gold también requieren completar el objetivo del nivel.

Los récords y la mejor recompensa de cada juego se guardan en `localStorage`, por navegador y dispositivo. Los descuentos no se acumulan. **Esta versión es una demo: no emite cupones canjeables ni está conectada a un checkout o a un backend de validación.**

## Stack

- React 18 y TypeScript para la interfaz y el estado de la experiencia.
- Three.js, React Three Fiber y Drei para la escena 3D.
- GSAP para transiciones y animaciones.
- Phaser 3.90 para los seis juegos 2D.
- Web Audio API para la radio del túnel y los efectos de interfaz.
- Vite 5 para desarrollo y compilación; GitHub Actions y GitHub Pages para publicación.

## Ejecutar localmente

Requisitos: **Node.js 22** —la versión utilizada por CI— y npm. Los assets necesarios para la experiencia publicada están incluidos en el repositorio; no hacen falta variables de entorno para ejecutarla.

```sh
git clone https://github.com/guada-tonti/ProductDrop.git
cd ProductDrop
npm ci
npm run dev
```

Vite está configurado para usar [http://localhost:3090/](http://localhost:3090/). Si el puerto está ocupado, consultar la URL que imprime la terminal. Para usar exactamente el puerto de la sesión de trabajo actual:

```sh
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Abrir [http://127.0.0.1:5174/](http://127.0.0.1:5174/). Hacer clic sobre la persiana para entrar; el audio necesita un gesto del usuario y respeta el botón de sonido.

## Compilar y previsualizar

```sh
npm run build
npm run preview
```

El build se genera en `dist/`. La previsualización utiliza el puerto `4090` y la ruta de producción: [http://localhost:4090/ProductDrop/](http://localhost:4090/ProductDrop/).

`vite.config.ts` define `/ProductDrop/` como base del build para GitHub Pages y `/` durante desarrollo. Si cambia el nombre del repositorio o el destino de publicación, ajustar esa base. Las rutas de assets de la aplicación utilizan `import.meta.env.BASE_URL`.

## Verificaciones

| Comando | Cobertura |
| --- | --- |
| `npm run typecheck` | Tipos de TypeScript. |
| `npm run test:images` | Precarga, prioridad, cancelación y residencia de imágenes. |
| `npm run test:sound` | Persiana, hover, clic, mute y limpieza del audio de interfaz. |
| `npm run test:tunnel-radio` | Estaciones, sintonización, exclusividad musical, carga y ciclo de vida del audio. |
| `npm run test:render` | Planificación de frames, reposo y suspensión del render. |
| `npm run test:launch` | Estados de lanzamiento, navegación y encuadre inicial. |
| `npm run test:interaction` | Gestos, rotación, inercia y cancelación. |
| `npm run test:shadow` | Sombras de producto y estabilidad visual. |
| `npm run test:arcade` | Mecánicas, puntajes, premios y restauración de la cámara. |
| `npm run test:arcade-entries` | Geometría, materiales y composición de las estaciones 3D. |
| `npm run test:model-lab` | Recursos y gestos del laboratorio de modelos. |
| `npm run build` | Compilación de TypeScript y generación del sitio. |

El workflow de Pages ejecuta todas las suites `test:*` anteriores y el build antes de publicar. Las pruebas automatizadas no sustituyen comprobar imagen, audio y controles en navegadores y dispositivos reales.

## Publicación en GitHub Pages

Cada push a `main` activa [Deploy ProductDrop to GitHub Pages](.github/workflows/pages.yml). El workflow instala dependencias con `npm ci`, ejecuta las verificaciones, compila y publica `dist/`. También puede iniciarse manualmente desde Actions.

- **Sitio:** [guada-tonti.github.io/ProductDrop](https://guada-tonti.github.io/ProductDrop/)
- **Despliegues:** [GitHub Actions](https://github.com/guada-tonti/ProductDrop/actions/workflows/pages.yml)
- **Configuración del repositorio:** Settings → Pages → Source: **GitHub Actions**.

Para que una modificación local aparezca en el sitio, debe estar incluida en un commit enviado a `main` y su despliegue debe finalizar correctamente.

## Organización del repositorio

```text
src/
  components/canvas/   Túnel, productos, props y cámara
  components/ui/       Persiana, navegación y galerías
  arcade/              Overlay, configuración, runtime y escenas de los juegos
  audio/               Efectos y radio del túnel
  data/                Colección, campañas y configuración visual
  performance/         Políticas de render y suspensión
  model-lab/           Laboratorio de comparación de modelos
  store/               Estado de la experiencia
public/                Assets servidos por el sitio: imágenes, modelos, fuentes y audio
artwork/               Fuentes de trabajo y versiones archivadas
scripts/               Preparación y optimización offline de assets
tests/                Pruebas automatizadas
docs/                 Documentación técnica y de dirección de arte
tools/model-lab/      Dependencias separadas para el procesamiento offline de modelos
```

## Performance y assets

Las imágenes de entrada se precargan mientras la persiana está baja. El resto de las fotografías se carga progresivamente con prioridad y una cantidad acotada de texturas residentes. Los sprites se entregan en WebP sin pérdida y la música del túnel en AAC/M4A.

Phaser y las escenas de juego se cargan de forma diferida. Mientras hay un minijuego abierto, una captura temporal conserva el último frame del túnel y su render 3D queda suspendido: no se renderizan simultáneamente ambos motores. El cierre restaura la cámara y las animaciones. La radio utiliza carga serial y una caché acotada de pistas.

Los maestros y variantes locales del laboratorio 3D están en `.local-models/`, ignorado por Git y fuera de `public/`. No son necesarios para ejecutar el sitio; para regenerar variantes se necesitan los archivos fuente y las herramientas offline indicadas en la documentación del laboratorio. Algunos scripts de preparación también requieren fuentes locales originales y utilidades de macOS: no forman parte del build ni del runtime web.

## Documentación adicional

- [Minijuegos: arquitectura, controles, arte, audio y recompensas](docs/arcade/README.md)
- [Estaciones interactivas 3D](docs/arcade/ENTRY-STUDY.md)
- [Radio del túnel: mezcla, assets y preparación del audio](docs/audio/TUNNEL-RADIO.md)
- [Laboratorio y optimización de modelos 3D](docs/model-lab/README.md)
- [Dirección de arte](ART_DIRECTION.md)
- [Ajuste de las zapatillas del personaje de Cruiser 50](artwork/cruiser-shoe-wave/README.md)

Para ajustes de diagnóstico: `?radioLab=1` abre el panel de radio; en desarrollo, `?arcadeQA=1` muestra contadores de los juegos y `?modelLab=1` habilita el laboratorio 3D. Agregar el parámetro a la URL del servidor que se esté utilizando.
