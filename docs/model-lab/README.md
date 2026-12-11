# Laboratorio local de modelos 3D

Abrir `http://127.0.0.1:5173/?modelLab=1` con Vite corriendo. El sitio normal mantiene el modelo actual y 3D apagado por defecto. Este panel existe solo en desarrollo y con el parámetro `modelLab=1`.

1. Pulsar **Activar 3D / abrir**, **Ir a ORBIT** y opcionalmente **Inspeccionar**.
2. Seleccionar Actual, Maestro o una reducción. En reducciones, alternar normales original / bake 2K / bake 4K.
3. **Pose fija para comparar** detiene la flotación y restablece la rotación para comparar; desactivarla permite probar la animación normal. Colapsar el panel libera la vista.
4. **Medir todas** recorre las 14 variantes bajo las mismas condiciones. No tocar la cámara ni ocultar la pestaña durante la prueba. Ocultarla cancela el ensayo.
5. El resultado se guarda en `.local-models/reports/benchmark-*.json`; los resultados por fase se pueden desplegar en el panel.

## Preservación y publicación

- Original actual: `public/models/retro-space-sneaker.glb`, sin cambios.
- Copia actual: `.local-models/masters/current-textured-16mb.glb`.
- Maestro nuevo: `.local-models/masters/retro-sneaker-master-146mb.glb`; el original de Downloads tampoco cambia.
- Derivados: `.local-models/variants/retro-sneaker-{300,150,100,50}k-{original-pbr,baked-2k,baked-4k}.glb`.
- `.local-models` está ignorado por Git y fuera de `public`. El middleware solo existe en `configureServer`; `vite build` no copia estos archivos. No abrir Vite a la red para este laboratorio. No mover el maestro a `public`.
- La preparación escribe modelos nuevos con exclusión de archivos existentes y verifica los maestros existentes byte a byte. Si se quiere experimentar, usar otro workspace o carpeta; no sobrescribir derivados.

## Herramientas offline

Node 22+, meshoptimizer 1.3.0, sharp 0.35.6 y Blender 4.5 LTS. Las herramientas de proceso están separadas de las dependencias del sitio:

```sh
npm ci --prefix tools/model-lab
node scripts/model-lab/prepare.mjs --source '/ruta/modelo.glb' --blender '/ruta/Blender.app/Contents/MacOS/Blender'
```

La sesión original usó Blender 4.5.16 oficial ARM64 montado temporalmente en `/private/tmp/kampus-blender-volume/Blender.app/Contents/MacOS/Blender`; esa ruta puede desaparecer al reiniciar. Usar una instalación local de Blender para trabajos futuros. Sin Blender, `--skip-bake` genera geometría y auditoría; no finge producir normales de alta resolución.

Para otro producto: `--workspace .local-models/producto-02`. Los nombres internos son convenciones del laboratorio y conservan `retro-sneaker`; la URL del panel actual usa exclusivamente `.local-models/reports/manifest.json`. Auditar otro workspace no lo publica ni lo conecta automáticamente a ORBIT. Antes de integrarlo, añadir su configuración y validar orientación/tamaño específicos.

El simplificador actual valida un solo mesh/primitiva, posiciones/normales/UV Float32 contiguos e índices Uint32. Rechaza otras estructuras para no producir silenciosamente un archivo incorrecto. Los modelos con varios materiales, atributos extra, compresión o buffers intercalados requieren adaptar primero la lectura y procesar cada primitiva; no se garantiza automatización universal para cualquier GLB.

### Métodos

`scripts/model-lab/simplify.mjs` parte del maestro para cada objetivo; QEM pondera normales (0,05) y UV (0,25), regulariza triángulos y preserva pliegues. El modo permisivo permite cruzar costuras para llegar al objetivo. El ensayo sin ese modo se conserva en `experiments/seam-locked`; se detuvo alrededor de 389k. Los atributos retenidos y las imágenes PBR se preservan, pero hay artefactos visuales que requieren una etapa de retopología/reproyección antes de aprobar calidad.

`bake_normals.py` usa Cycles CPU, 4 threads, selected-to-active, espacio tangente, margen 12px, cage 0,006, distancia máxima 0,02 (unidades del modelo). Estos parámetros son un punto de partida para ESTE maestro, no valores universales. Cada producto necesita revisar distancias, UV, rayos y costuras. Exporta tangentes, normales y las texturas originales de color y metallic/roughness; solo reemplaza normal. Blender elimina unos pocos triángulos degenerados al exportar y añade vértices en discontinuidades de tangente.

`audit.mjs` cuenta recursos, valida índices, extrae resoluciones y hashes y estima memoria. `prepare.mjs` verifica/copias, simplifica, hornea, audita y genera checksums. Omite salidas ya terminadas sin sobrescribirlas.

```sh
node scripts/model-lab/audit.mjs tools/model-lab/node_modules/sharp/dist/index.mjs
node scripts/model-lab/report.mjs .local-models/reports/benchmark-<fecha>.json
node tests/modelLab.test.mjs
node tests/modelLabGesture.test.mjs
npm run typecheck
npm run build
```

## Medición

Se conserva el driver original, sin otro requestAnimationFrame. La instrumentación mide CPU alrededor del advance del renderer y GPU con queries asíncronas. Calentamiento 3s y ventanas de 2s. La inercia de inspección se duerme al terminar: comparar FPS activos además de FPS de ventana. El reposo despierta una sola vez por fase y su única muestra GPU no es representativa. Descargar desde localhost no representa la conexión del visitante. La memoria estimada no equivale a una lectura de VRAM física.

La segunda captura diagnóstica se descartó porque el gesto automático no despertaba el render antes de cruzar el umbral de drag. Se corrigió y se añadió una prueba de regresión. Usar el informe final `benchmark-2026-12-07T16-59-24-511Z.json` para las 14 variantes.

## Seis modelos: siguiente integración

Mantener residentes solo el producto visible y, si el presupuesto lo permite, un vecino. Precargar progresivamente por proximidad con una cola de baja concurrencia; abortar fetch de productos lejanos y disponer los recursos cuando salen de la ventana. El producto inspeccionado queda fijado hasta cerrar su vista. No precargar seis GLB de alta resolución detrás de la persiana: primero imágenes y el primer modelo seleccionado. El loader actual ya cancela y libera por selección; la política multisección se incorporará cuando existan los otros cinco GLB.

Elegir calidad visual antes de Meshopt/KTX2. Compresión reduce transferencia y/o texturas residentes; simplificación reduce geometría a renderizar. No intercambiar esas métricas.
