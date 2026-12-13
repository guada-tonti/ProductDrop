import {arcade,useArcade} from '../../arcade/store';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ShutterSound } from '../../audio/ShutterSound';
import { COLLECTION_NAV } from '../../data/launch';
import { CAMPAIGN_PRODUCTS } from '../../data/campaign';
import { TUNNEL_OBJECTS } from '../../data/scenes';
import { useExperience } from '../../store/experienceStore';

export const ExperienceOverlay: React.FC = () => {
  const arcadeOpen=useArcade().index!==null;
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [shutterSound] = useState(() => new ShutterSound(import.meta.env.BASE_URL, undefined, setSoundBlocked));
  const [soundEnabled, setSoundEnabled] = useState(shutterSound.enabled);
  useEffect(()=>{arcade.sound(soundEnabled);},[soundEnabled]);
  useEffect(()=>{const request=(event:Event)=>{const enabled=Boolean((event as CustomEvent).detail);if(shutterSound.enabled!==enabled)setSoundEnabled(shutterSound.toggle());};const stop=()=>shutterSound.stop();window.addEventListener('kampus:request-sound',request);window.addEventListener('kampus:arcade-open',stop);return()=>{window.removeEventListener('kampus:request-sound',request);window.removeEventListener('kampus:arcade-open',stop);};},[shutterSound]);
  const { ribbonHeader, toggleHeader, threeDEnabled } = useExperience();
  const navigationRef = useRef<HTMLDivElement>(null);
  const [rulerGeometry, setRulerGeometry] = useState({first: 0, step: 0});
  useLayoutEffect(() => {
    const nav = navigationRef.current;
    if (!nav || !ribbonHeader) return;
    const measure = () => {
      const markers = nav.querySelectorAll('.model-ruler-major');
      if (markers.length < 2) return;
      const first = markers[0].getBoundingClientRect(), last = markers[markers.length - 1].getBoundingClientRect();
      const x = first.left + first.width / 2, step = (last.left + last.width / 2 - x) / (markers.length - 1);
      setRulerGeometry(previous => previous.first === x && previous.step === step ? previous : {first: x, step});
    };
    const observer = new ResizeObserver(measure); observer.observe(nav);
    window.addEventListener('resize', measure); nav.addEventListener('scroll', measure, {passive:true});
    measure();
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); nav.removeEventListener('scroll', measure); };
  }, [ribbonHeader]);
  useEffect(() => {
    const visibility = () => { if (document.hidden) shutterSound.stop(); };
    document.addEventListener('visibilitychange', visibility);
    return () => { document.removeEventListener('visibilitychange', visibility); shutterSound.dispose(); };
  }, [shutterSound]);
  const {
    launchState, isTransitioning, canExplore, setLaunchState,
    activeSegmentIndex,
    scrollProgress,
    navigationPosition,
    inspectedObjectId,
    closeInspection,
    jumpToPosition,
  } = useExperience();

  useEffect(() => {
    const play = (event: Event) => shutterSound.play((event as CustomEvent<'OPEN' | 'CLOSED'>).detail);
    const hover=()=>{if(!document.hidden&&arcade.get().index===null)shutterSound.playHover();};
    const click=()=>{if(!document.hidden&&arcade.get().index===null)shutterSound.playClick();};
    window.addEventListener('kampus:interaction-click',click);
    window.addEventListener('kampus:shutter-change', play);
    window.addEventListener('kampus:interaction-hover',hover);
    return () => {window.removeEventListener('kampus:interaction-click',click);window.removeEventListener('kampus:shutter-change', play);window.removeEventListener('kampus:interaction-hover',hover);};
  }, [shutterSound]);

  const activeModelIndex = activeSegmentIndex;
  const inspectedObject =
    inspectedObjectId !== null
      ? [...TUNNEL_OBJECTS, ...CAMPAIGN_PRODUCTS].find((item) => item.id === inspectedObjectId) ?? null
      : null;

  return (
    <div aria-hidden={arcadeOpen} style={{visibility:arcadeOpen?'hidden':undefined}} className={`experience-overlay ${ribbonHeader ? 'is-ribbon' : ''}`}>
      {ribbonHeader && <div className="ribbon-backplate" aria-hidden="true">
        <div className="ribbon-progress-fill" style={{width:`${Math.max(0, rulerGeometry.first + navigationPosition * rulerGeometry.step)}px`}} />

      </div>}
      <div className="launch-header tunnel-header is-open" aria-hidden={!canExplore}>
        <button type="button" className="launch-brand header-style-toggle" disabled={!canExplore} aria-label="Cambiar estilo del header" aria-pressed={ribbonHeader} title={ribbonHeader ? 'Volver al header flotante' : 'Probar header de barra continua'} onClick={toggleHeader}><img src={`${import.meta.env.BASE_URL}brand/logo.svg`} alt="Kampus" width="212" height="30" /></button>
      </div>
      <header className={`launch-header launch-controls ${launchState === 'OPEN' ? 'is-open' : ''}`}>
        <div className="launch-state-switch" role="group" aria-label="Launch state">
          {ribbonHeader ? <button type="button" aria-label={launchState==='OPEN'?'Cerrar persiana':'Abrir persiana'} aria-controls="launch-shutter" onClick={()=>{const next=launchState==='OPEN'?'CLOSED':'OPEN';setLaunchState(next);}}><span className={`state-dot ${launchState==='OPEN'?'is-live':''}`}/>{launchState}</button> : (['CLOSED','OPEN'] as const).map(state=><button key={state} type="button" aria-pressed={launchState===state} aria-controls="launch-shutter" onClick={()=>{if (launchState !== state) {setLaunchState(state);}}}><span className="state-dot"/>{state}</button>)}
        </div>
        <span className="sr-only" role="status">{isTransitioning ? (launchState==='OPEN'?'Opening launch experience':'Closing launch experience') : (canExplore?'Launch open. Explore the tunnel.':'Launch closed. Coming soon.')}</span>
      </header>
      <div className="hud-layer" aria-hidden={!canExplore}>
        <div className="hud-bottom">
          <div ref={navigationRef} className="hud-rail" aria-label="Modelos de la colección">
            {COLLECTION_NAV.map((item, index) => (
              <div className="model-nav-item" key={item.name}>
              <button
                disabled={!canExplore}
                type="button"
                className={`hud-rail-step ${index === activeModelIndex ? 'is-active' : ''}`}
                aria-current={index === activeModelIndex ? 'location' : undefined}
                onClick={() => {window.dispatchEvent(new CustomEvent('kampus:tunnel-navigate',{detail:{index,z:item.cameraZ}}));jumpToPosition(item.cameraZ);}}
              >
                {item.name}
              </button>
              {ribbonHeader && <span className="model-ruler-markers" aria-hidden="true">
                <img className="model-ruler-major" src={`${import.meta.env.BASE_URL}brand/header-tick-8.svg`} alt="" width="1" height="8" />
                {index < COLLECTION_NAV.length - 1 && <span className="model-ruler-between">{Array.from({length:9},(_,tick)=><img key={tick} src={`${import.meta.env.BASE_URL}brand/header-tick-4.svg`} alt="" width="1" height="4" style={{left:`${(tick+1)*10}%`}} />)}</span>}
              </span>}
              </div>
            ))}
            <div className="hud-progress-track" aria-hidden="true">
              <div
                className="hud-progress-fill"
                style={{ width: `${Math.round(scrollProgress * 100)}%` }}
              />
            </div>
          </div>


        </div>
      </div>

      <button className="sound-toggle" type="button" aria-label={soundBlocked ? 'Habilitar sonido con un clic' : soundEnabled ? 'Desactivar sonido' : 'Activar sonido'} aria-pressed={soundEnabled} title={soundBlocked ? 'El navegador requiere un clic para habilitar el sonido' : soundEnabled ? 'Sonido activado' : 'Sonido desactivado'} onClick={()=>{if(soundBlocked){shutterSound.play(launchState);}else{setSoundEnabled(shutterSound.toggle());}}}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11 5 6 9H3v6h3l5 4V5Z"/>
          {soundEnabled ? <><path d="M15 8a6 6 0 0 1 0 8"/><path d="M18 5a10 10 0 0 1 0 14"/></> : <><path d="m16 9 5 6"/><path d="m21 9-5 6"/></>}
        </svg>
      </button>

      {/* Persistent scroll hint while exploring the tunnel */}
      {canExplore && !inspectedObject && <div className="scroll-cue">
        <div className="scroll-cue-line" aria-hidden="true" />
        <span className="scroll-cue-label">SCROLL TO EXPLORE</span>
      </div>}

      {/* Contextual Inspection Card */}
      {canExplore && inspectedObject && (
        <div className="inspect-overlay">
          <aside className="inspect-card" aria-label={inspectedObject.name}>
            <div className="inspect-meta-row">
              <span className="inspect-category">{inspectedObject.category}</span>
              <button type="button" className="inspect-year inspect-dismiss" aria-label="Cerrar detalle" title="Cerrar detalle" onClick={closeInspection}>×</button>
            </div>

            <h2 className="inspect-title">{inspectedObject.name}</h2>

            <p className="inspect-description">{inspectedObject.description}</p>

            <div className="inspect-cultural">{inspectedObject.culturalNote}</div>

            <div className="inspect-specs">
              {inspectedObject.specs.map((spec) => (
                <div className="inspect-spec-row" key={spec.label}>
                  <span className="inspect-spec-label">{spec.label}</span>
                  <span className="inspect-spec-value">{spec.value}</span>
                </div>
              ))}
            </div>

            <div className="inspect-actions">
              <span className="inspect-rotate-hint">↻ {(!threeDEnabled || !inspectedObject.modelUrl) ? 'Arrastrá para explorar' : 'Arrastrá para rotar en 3D'}</span>
              <button
                type="button"
                className="inspect-close-btn"
                onClick={closeInspection}
              >
                Volver al túnel
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

