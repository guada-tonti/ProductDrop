import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';
const source=await fs.readFile(new URL('../src/interaction/DragRotation.ts',import.meta.url),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText;
const {DragRotation}=await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
{
 const d=new DragRotation();assert.ok(d.begin(1,0,0,0));assert.equal(d.begin(2,0,0,0),false);d.move(2,100,100,10);assert.equal(d.targetYaw,0);d.move(1,3,3,10);assert.equal(d.dragged,false);assert.equal(d.end(1,20),false);assert.equal(d.targetYaw,0);
}
{
 const d=new DragRotation();d.begin(1,0,0,0);d.move(1,30,20,20);d.move(1,0,0,40);assert.equal(d.dragged,true,'drag-out-and-back cannot become a click');assert.equal(d.end(1,41),true);
}
{
 const d=new DragRotation();d.begin(1,0,0,0);d.move(1,50,10,20);d.end(1,21);const yaw=d.targetYaw;assert.ok(d.update(1/60));assert.ok(d.targetYaw>yaw,'inertia after release');let moving=true;for(let i=0;i<300;i++)moving=d.update(1/60);assert.equal(moving,false);assert.equal(d.velocityYaw,0);assert.equal(d.currentYaw,d.targetYaw,'eventually settles for on-demand rendering');const remembered=d.currentYaw;d.stopMotion();assert.equal(d.currentYaw,remembered,'detail transition preserves user angle');assert.equal(d.targetYaw,remembered);
}
{
 const d=new DragRotation();d.begin(1,0,0,0);d.move(1,50,10,20);d.move(1,50,10,300);d.end(1,300);assert.equal(d.velocityYaw,0,'holding still before release must not fling');
 d.begin(2,0,0,400);d.move(2,50,10000,420);d.end(2,421,true);for(let i=0;i<200;i++)d.update(1/60);assert.ok(Math.abs(d.currentPitch)<=.75);assert.equal(d.velocityYaw,0,'cancellation has no inertia');
}
{
 const simulate=fps=>{const d=new DragRotation();d.begin(1,0,0,0);d.move(1,50,20,20);d.end(1,21);for(let i=0;i<fps;i++)d.update(1/fps);return d.targetYaw;};assert.ok(Math.abs(simulate(30)-simulate(60))<.002,'inertia independent of frame rate');
}
console.log('PASS: click threshold, pointer ownership, drag-out/back, inertia, rest, retained angle, stale fling, cancellation, pitch limits, 30/60 FPS');
