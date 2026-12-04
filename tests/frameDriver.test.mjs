import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';
const source=await fs.readFile(new URL('../src/performance/frameDriver.ts',import.meta.url),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText;
const {FrameDriver}=await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
function setup(options={fps60:true,idle:true,hidden:true},animate=false,initialNow=0){
 let time=initialNow,id=0,frames=[],tasks=new Map();
 const host={now:()=>time,raf:cb=>{const n=++id;tasks.set(n,{at:(Math.floor((time+.001)/(1000/120))+1)*(1000/120),cb});return n;},cancelRaf:n=>tasks.delete(n),timer:(cb,delay)=>{const n=++id;tasks.set(n,{at:time+delay,cb});return n;},cancelTimer:n=>tasks.delete(n)};
 const driver=new FrameDriver(host,seconds=>{frames.push({at:time,seconds});if(animate)driver.continue();},options);
 return {driver,frames,tasks,run(ms){const end=time+ms;let guard=0;while(tasks.size){const [key,task]=[...tasks].sort((a,b)=>a[1].at-b[1].at)[0];if(task.at>end)break;if(++guard>100000)throw Error('busy loop');tasks.delete(key);time=task.at;task.cb(time);}time=end;}};
}
{
 const s=setup(undefined,true);s.driver.wake();s.run(10000);assert.ok(s.frames.length>=599&&s.frames.length<=601,`60fps: ${s.frames.length}`);s.driver.dispose();assert.equal(s.tasks.size,0);
}
{
 const s=setup({fps60:false,idle:false,hidden:false});s.driver.wake();s.run(1000);assert.ok(s.frames.length>=119&&s.frames.length<=121);s.driver.dispose();
}
{
 const s=setup();s.driver.wake();s.run(1000);assert.equal(s.frames.length,1);assert.equal(s.tasks.size,0);const first=s.frames[0].seconds;s.run(60000);s.driver.wake();s.run(100);assert.equal(s.frames.length,2);assert.ok(s.frames[1].seconds-first<.02,'no clock jump after idle');
 s.driver.setOptions({fps60:true,idle:false,hidden:true});s.run(1000);assert.ok(s.frames.length>50,'idle can be disabled independently');
}
{
 const s=setup(undefined,true);s.driver.wake();s.run(1000);s.driver.setInvisible(true);const count=s.frames.length;assert.equal(s.tasks.size,0);s.driver.wake();s.run(60000);assert.equal(s.frames.length,count);s.driver.setInvisible(false);s.run(100);assert.ok(s.frames.length>count);assert.ok(s.frames[count].seconds-s.frames[count-1].seconds<.02,'no clock jump after hidden');
 s.driver.setInvisible(true);s.driver.setOptions({fps60:true,idle:true,hidden:false});s.run(1000);assert.ok(s.frames.length>count+50,'hidden pause independent');s.driver.dispose();
}
{
 const s=setup();s.driver.wake();s.driver.wake();s.driver.wake();assert.equal(s.tasks.size,1,'coalesce multiple wake requests');s.run(100);assert.equal(s.frames.length,1);s.driver.dispose();s.driver.wake();s.run(100);assert.equal(s.frames.length,1,'disposed driver cannot restart');
}
{
 const s=setup({fps60:true,idle:false,hidden:true},true,4.15);s.driver.wake();s.run(1000);const intervals=s.frames.slice(1).map((f,i)=>f.at-s.frames[i].at);assert.ok(intervals.every(t=>Math.abs(t-1000/60)<.01),'first frame must anchor cap to display vsync');s.driver.dispose();
}
console.log('PASS: cap 60/120, idle/wake, independent flags, hidden cancellation/resume, clock continuity, disposal');
