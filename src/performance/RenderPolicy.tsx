import {arcadeQA} from '../arcade/diagnostics';
import {arcade,useArcade} from '../arcade/store';
import {MODEL_LAB} from '../model-lab/state';
import {measureLabFrame,rendererConditions} from '../model-lab/metrics';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { FrameDriver, RenderOptions } from './frameDriver';
import { useExperience } from '../store/experienceStore';

class RenderActivity {
  driver: FrameDriver | null = null;
  private tweens = new Map<gsap.core.Tween, boolean>();
  private blocked = false;
  wake = () => this.driver?.wake();
  continue = () => this.driver?.continue();
  track(tween: gsap.core.Tween) {
    this.tweens.set(tween, false);
    if (this.blocked) { tween.pause(); this.tweens.set(tween, true); }
    this.wake();
    return () => { this.tweens.delete(tween); tween.kill(); };
  }
  setBlocked(blocked: boolean) {
    this.blocked = blocked;
    this.tweens.forEach((pausedByUs, tween) => {
      if (blocked && !tween.paused() && tween.progress() < 1) { tween.pause(); this.tweens.set(tween,true); }
      else if (!blocked && pausedByUs) { tween.resume(); this.tweens.set(tween,false); }
    });
  }
}
interface Policy { activity: RenderActivity; options: RenderOptions; setOption: (key: keyof RenderOptions, value: boolean) => void; }
const Context = createContext<Policy | null>(null);
export const useRenderPolicy = () => {
  const value = useContext(Context);
  if (!value) throw new Error('RenderPolicyProvider is required');
  return value;
};
export const RenderPolicyProvider: React.FC<{children:React.ReactNode}> = ({children}) => {
  const [activity] = useState(() => new RenderActivity());
  const [options, setOptions] = useState<RenderOptions>(() => {
    const query = new URLSearchParams(location.search);
    return {fps60:query.get('fps60')!=='0',idle:query.get('idle')!=='0',hidden:query.get('hidden')!=='0'};
  });
  const value = useMemo(() => ({activity,options,setOption:(key:keyof RenderOptions,value:boolean)=>{
    setOptions(previous=>({...previous,[key]:value}));
    const url=new URL(location.href);url.searchParams.set(key,value?'1':'0');history.replaceState(null,'',url);
  }}),[activity,options]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
};

/** Optional comparison controls; absent from the normal product experience. */
export const RenderComparisonControls = () => {
  const {options,setOption} = useRenderPolicy();
  if (new URLSearchParams(location.search).get('performance')!=='1') return null;
  return <fieldset style={{position:'fixed',top:80,left:16,zIndex:1000,padding:12,background:'#f3ede0',color:'#0b1e46',font:'12px monospace',border:'1px solid #0b1e46'}}>
    <legend style={{background:'#f3ede0'}}>Comparar rendimiento</legend>
    {([['fps60','Límite de 60 FPS'],['idle','Reposo bajo demanda'],['hidden','Pausa en pestaña oculta']] as const).map(([key,label])=><label key={key} style={{display:'block',padding:'4px 0'}}><input type="checkbox" checked={options[key]} onChange={e=>setOption(key,e.target.checked)}/> {label}</label>)}
  </fieldset>;
};

export const RenderScheduler = () => {
  const {activity,options} = useRenderPolicy();
  const advance = useThree(state=>state.advance);
  const size = useThree(state=>state.size);
  const gl = useThree(state=>state.gl);
  const clock = useThree(state=>state.clock);
  const getRoot = useThree(state=>state.get);
  const experience = useExperience();
  const arcadeOpen=useArcade().index!==null;
  const exploration = useRef(false); exploration.current = experience.canExplore || experience.isTransitioning;
  const latestOptions = useRef(options); latestOptions.current=options;
  useEffect(()=>{
    let frozenFrame: HTMLCanvasElement | null = null;
    const releaseFrame = () => { frozenFrame?.remove(); frozenFrame=null; };
    const freezeFrame = () => {
      if (frozenFrame) return;
      // One readback at entry, before Phaser exists. The original WebGL drawing
      // buffer can be cleared by the browser, so keep a separate static 2D copy.
      const {scene,camera}=getRoot();
      gl.render(scene,camera);
      const copy=document.createElement('canvas');
      copy.width=gl.domElement.width; copy.height=gl.domElement.height;
      const context=copy.getContext('2d');
      if (!context) return;
      context.drawImage(gl.domElement,0,0);
      copy.setAttribute('aria-hidden','true');
      copy.dataset.arcadeFrozenFrame='true';
      Object.assign(copy.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'1'});
      gl.domElement.closest('.canvas-layer')?.appendChild(copy);
      frozenFrame=copy;
    };
    const driver=new FrameDriver({now:()=>performance.now(),raf:callback=>requestAnimationFrame(callback),cancelRaf:id=>cancelAnimationFrame(id)},seconds=>{arcadeQA.tunnel();if(MODEL_LAB)measureLabFrame(gl,()=>advance(seconds,true));else advance(seconds,true);if(arcade.get().index===null)releaseFrame();},latestOptions.current,clock.elapsedTime);
    activity.driver=driver;
    const visibility=()=>{activity.setBlocked(arcade.get().index!==null||(latestOptions.current.hidden&&document.hidden));driver.setSuspended(arcade.get().index!==null);driver.setInvisible(document.hidden);};
    const wake=(event: Event)=>{if(exploration.current || ['resize','pageshow','webglcontextrestored'].includes(event.type))activity.wake();};
    const events=['pointermove','pointerdown','pointerup','pointercancel','wheel','keydown','touchstart','touchmove','touchend','resize','pageshow','kampus:model-lab-wake'];
    events.forEach(event=>window.addEventListener(event,wake,{passive:true}));
    document.addEventListener('visibilitychange',visibility);
    gl.domElement.addEventListener('webglcontextrestored',wake);
    // Subscribe synchronously: preserve the last presented canvas frame before
    // React mounts the game. Only one capture is made per session.
    const unsubscribeArcade = arcade.subscribe(()=>{if(arcade.get().index!==null)freezeFrame();visibility();});
    visibility();driver.wake();
    if(MODEL_LAB)window.dispatchEvent(new CustomEvent('kampus:model-lab-conditions',{detail:rendererConditions(gl)}));
    return ()=>{releaseFrame();unsubscribeArcade();driver.dispose();activity.driver=null;activity.setBlocked(false);events.forEach(event=>window.removeEventListener(event,wake));document.removeEventListener('visibilitychange',visibility);gl.domElement.removeEventListener('webglcontextrestored',wake);};
  },[activity,advance,gl,clock,getRoot]);
  useEffect(()=>{activity.setBlocked(arcadeOpen||(options.hidden&&document.hidden));activity.driver?.setSuspended(arcadeOpen);activity.driver?.setOptions(options);arcadeQA.flush();},[activity,options,arcadeOpen]);
  // React HUD/inspection changes and responsive resize must wake a manual R3F root.
  useEffect(()=>{activity.wake();},[activity,size,experience]);
  return null;
};
