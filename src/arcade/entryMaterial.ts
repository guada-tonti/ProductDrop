import type * as THREE from 'three';
/** Material properties travel with merged parts: glass, veneer and paper no longer share one finish.
 * Static attributes + one Standard shader; no new textures, passes, transmission or render loop. */
export const entryMaterialKey=()=> 'kampus-physical-props-v2';
export function configureEntryMaterial(shader:Parameters<THREE.MeshStandardMaterial['onBeforeCompile']>[0]){
 shader.vertexShader='attribute vec3 propSurface;\nvarying vec3 vPropSurface;\n'+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvPropSurface = propSurface;');
 shader.fragmentShader='varying vec3 vPropSurface;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor = max(0.08, vPropSurface.x);');
 shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor = vPropSurface.y;');
 shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vPropSurface.z;');
}
