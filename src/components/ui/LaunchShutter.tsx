import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LAUNCH_CONFIG } from '../../data/launch';
import { useExperience } from '../../store/experienceStore';

export const LaunchShutter = () => {
  const {launchState, isTransitioning, completeLaunchTransition, setLaunchState} = useExperience();
  const shutterRef = useRef<HTMLElement>(null);
  // Scale the 1512 × 827 Figma composition on resize, without an animation loop.
  const [scale,setScale] = useState(()=>Math.max(window.innerWidth<=600?.65:0,Math.min(window.innerWidth/1512,window.innerHeight/827)));
  useEffect(()=>{
    const resize=()=>setScale(Math.max(window.innerWidth<=600?.65:0,Math.min(window.innerWidth/1512,window.innerHeight/827)));
    window.addEventListener('resize',resize);return ()=>window.removeEventListener('resize',resize);
  },[]);
  useEffect(()=>{
    const shutter=shutterRef.current;
    if(!shutter||launchState!=='CLOSED'||isTransitioning)return;
    const enter=(event:WheelEvent)=>{
      if(event.deltaY<=0||event.ctrlKey)return;
      event.preventDefault();
      if(document.activeElement instanceof HTMLElement&&shutter.contains(document.activeElement))document.activeElement.blur();
      setLaunchState('OPEN');
    };
    shutter.addEventListener('wheel',enter,{passive:false});
    return ()=>shutter.removeEventListener('wheel',enter);
  },[launchState,isTransitioning,setLaunchState]);
  useEffect(() => {
    const shutter = shutterRef.current;
    if (!shutter || launchState !== 'CLOSED' || isTransitioning) return;
    // CSS masks reveal the already rendered scene; pointer movement never wakes WebGL.
    let shrinkTimer: number | undefined;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const restingRadius = () => Math.max(80, Math.min(100, window.innerWidth * 0.075));
    const hide = () => {
      clearTimeout(shrinkTimer);
      delete shutter.dataset.revealing;
      shutter.style.setProperty('--reveal-radius', `${restingRadius()}px`);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      const entering = !shutter.dataset.revealing;
      const styles = getComputedStyle(shutter);
      const x = parseFloat(styles.getPropertyValue('--reveal-x'));
      const y = parseFloat(styles.getPropertyValue('--reveal-y'));
      const lag = entering ? 0 : Math.hypot(event.clientX - x, event.clientY - y);
      const base = restingRadius();
      clearTimeout(shrinkTimer);
      shutter.style.setProperty('--reveal-size-duration', '650ms');
      shutter.style.setProperty('--reveal-radius', `${base + (reducedMotion ? 0 : Math.min(35, lag * 0.25))}px`);
      shutter.style.setProperty('--reveal-x', `${event.clientX}px`);
      shutter.style.setProperty('--reveal-y', `${event.clientY}px`);
      // Set the entry position before enabling interpolation, avoiding a flight from center.
      if (entering) getComputedStyle(shutter).getPropertyValue('--reveal-x');
      if (!reducedMotion) shrinkTimer = window.setTimeout(() => {
        shutter.style.setProperty('--reveal-size-duration', '1200ms');
        shutter.style.setProperty('--reveal-radius', `${base}px`);
      }, 120);
      shutter.dataset.revealing = 'true';
    };
    const visibility = () => { if (document.hidden) hide(); };
    window.addEventListener('pointermove', move, {passive: true});
    document.documentElement.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);
    window.addEventListener('resize', hide);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      hide();
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', hide);
      window.removeEventListener('blur', hide);
      window.removeEventListener('resize', hide);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [launchState, isTransitioning]);
  return <section ref={shutterRef} id="launch-shutter" className={`launch-shutter launch-shutter-minimal ${launchState === 'OPEN' ? 'is-open' : ''}`} aria-label="IC26 collection launch" aria-hidden={launchState === 'OPEN'} style={{'--closed-scale':scale,willChange:isTransitioning?'transform':undefined} as CSSProperties} onTransitionEnd={event => {
    if (event.target === event.currentTarget && event.propertyName === 'transform') completeLaunchTransition(launchState);
  }}>
    <div className="shutter-background" aria-hidden="true">
      <div className="shutter-slats">{Array.from({length:24},(_,index)=><div key={index} style={{backgroundImage:`url("${import.meta.env.BASE_URL}brand/closed/${index===0?'shutter-line-top':'shutter-line'}.svg")`}}/>)}</div>
    </div>
    <div className="shutter-identity">
      <h1 className="shutter-outline-title">IC26</h1>
      <p className="shutter-launch-date">{LAUNCH_CONFIG.teaserLaunchLabel}</p>
      <div className="shutter-brand" aria-label="Kampus Footwear">
        <div className="shutter-wordmark"><span>KAMPUS</span><span>FOOTWEAR</span></div>
        <img src={`${import.meta.env.BASE_URL}brand/closed/kampus-star.svg`} alt="" width={81.5928} height={29.2938}/>
      </div>
    </div>
    <div className="shutter-reveal-ink" aria-hidden="true">
      <div className="shutter-identity"><span className="shutter-outline-title shutter-solid-title">IC26</span></div>
    </div>
    <button className="shutter-entry-cue" type="button" aria-label="Open the collection" onClick={event=>{event.currentTarget.blur();setLaunchState('OPEN');}}>
      <span className="shutter-mouse" aria-hidden="true"><span/></span>
      <span>SCROLL TO EXPLORE</span>
    </button>
  </section>;
};
