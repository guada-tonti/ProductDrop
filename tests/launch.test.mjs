import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';
const source = await fs.readFile(new URL('../src/data/launch.ts',import.meta.url),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText;
const {countdownAt,stockLabel,LAUNCH_CONFIG,teaserCamera,COLLECTION_NAV,COLLECTION_AREA_LENGTH,getNavigationPosition,LAUNCH_ENTRY_Z}=await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
assert.equal(countdownAt(null,0),null);
assert.equal(countdownAt('invalid',0),null);
assert.deepEqual(countdownAt('2027-01-02T01:02:03Z',Date.parse('2027-01-01T00:00:00Z')),[1,1,2,3]);
assert.deepEqual(countdownAt('2026-01-01T00:00:00Z',Date.now()),[0,0,0,0]);
assert.equal(stockLabel(24,100),'STOCK 024 / 100');
assert.equal(stockLabel(-1,100),'STOCK 000 / 100');
assert.equal(stockLabel(101,100),'STOCK 100 / 100');
assert.equal(LAUNCH_CONFIG.launchAt,null);
assert.notDeepEqual(teaserCamera(390),teaserCamera(1280));
console.log('PASS: unset/invalid/expired launch dates, countdown rollover, stock display and bounds, responsive teaser pose');

assert.equal(COLLECTION_NAV.length,6);
assert.equal(COLLECTION_AREA_LENGTH,36);
for (const [i, area] of COLLECTION_NAV.entries()) {
 assert.equal(area.length,36);
 assert.equal(area.cameraZ,area.zStart);
 if (i) assert.equal(COLLECTION_NAV[i-1].zStart-COLLECTION_NAV[i-1].length,area.zStart);
}
assert.equal(COLLECTION_NAV[1].name,'ORBIT 60');
const sceneSource=(await fs.readFile(new URL('../src/data/scenes.ts',import.meta.url),'utf8')).replace("'./launch'",JSON.stringify(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)).replaceAll('import.meta.env.BASE_URL',"'/'");
const sceneCode=ts.transpileModule(sceneSource,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText;
const {TUNNEL_SEGMENTS,TUNNEL_OBJECTS,getSegmentAtZ,CAMERA_END_Z,CAMERA_START_Z}=await import(`data:text/javascript;base64,${Buffer.from(sceneCode).toString('base64')}`);
assert.equal(TUNNEL_SEGMENTS.length,6);
for (const area of COLLECTION_NAV) assert.equal(getSegmentAtZ(area.cameraZ).id,area.id);
const orbit=TUNNEL_SEGMENTS[1],shoe=TUNNEL_OBJECTS[0];
assert.equal(shoe.segmentId,orbit.id);
assert.ok(shoe.position[2]<orbit.zStart && shoe.position[2]>orbit.zStart-orbit.length);
assert.equal(COLLECTION_NAV[1].cameraZ-shoe.position[2],7);
assert.ok(CAMERA_END_Z<=COLLECTION_NAV[5].cameraZ);
console.log('PASS: six equal contiguous areas, entry navigation, area detection, ORBIT ownership and product framing');

const sceneView=await fs.readFile(new URL('../src/components/canvas/ExperienceScene.tsx',import.meta.url),'utf8');
assert.ok(sceneView.includes("args={['#0B1E46', 28, 72]}"),'fog distances stay unchanged');

for (const [index, area] of COLLECTION_NAV.entries()) {
 assert.equal(getNavigationPosition(area.cameraZ),index);
 if (index < COLLECTION_NAV.length-1) assert.equal(getNavigationPosition((area.cameraZ+COLLECTION_NAV[index+1].cameraZ)/2),index+.5);
}
assert.ok(getNavigationPosition(COLLECTION_NAV[0].cameraZ+3)<0);
assert.ok(getNavigationPosition(COLLECTION_NAV[5].cameraZ-3)>5);
console.log('PASS: exact navigation anchors, manual interpolation, movement before/after the model anchors');

assert.equal(LAUNCH_ENTRY_Z,COLLECTION_NAV[0].cameraZ);
assert.equal(getNavigationPosition(LAUNCH_ENTRY_Z),0);
assert.ok(CAMERA_START_Z>LAUNCH_ENTRY_Z,"opening at CRUISER still leaves corridor behind the camera for backward scrolling");
console.log("PASS: opening uses the first model anchor and preserves backward exploration");
