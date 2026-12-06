import React, { useEffect, useRef, useState } from 'react';
import { TUNNEL_DESIGNS } from '../../data/tunnelDesigns';
import { useExperience } from '../../store/experienceStore';

export const TunnelDesignControls:React.FC = () => {
  const {canExplore,artDirection,setArtDirection,tunnelShine,toggleTunnelShine,threeDEnabled,toggleThreeD}=useExperience();
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null), trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(root.current)root.current.inert=!canExplore;
    if(!canExplore)setOpen(false);
  },[canExplore]);
  const selected=TUNNEL_DESIGNS.find(design=>design.id===artDirection)!;
  useEffect(()=>{
    if(!open)return;
    const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false);};
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);trigger.current?.focus();}};
    window.addEventListener('pointerdown',outside);window.addEventListener('keydown',escape);
    return ()=>{window.removeEventListener('pointerdown',outside);window.removeEventListener('keydown',escape);};
  },[open]);
  return <div ref={root} className="tunnel-design-controls" aria-hidden={!canExplore} onWheel={event=>event.stopPropagation()}>
    {open&&<fieldset id="tunnel-design-options" className="tunnel-design-options">
      <legend>DISEÑO DEL TÚNEL</legend>
      {TUNNEL_DESIGNS.map(design=><button key={design.id} type="button" aria-pressed={artDirection===design.id} onClick={()=>{setArtDirection(design.id);setOpen(false);trigger.current?.focus();}}>
        <span className="tunnel-design-number">{design.number}</span>
        <span><strong>{design.label}</strong><small>{design.description}</small></span>
        <span className="tunnel-design-selected" aria-hidden="true">{artDirection===design.id?'●':'○'}</span>
      </button>)}
    </fieldset>}
    <button ref={trigger} type="button" className="tunnel-design-trigger" aria-label="Elegir diseño del túnel" aria-expanded={open} aria-controls="tunnel-design-options" onClick={()=>setOpen(value=>!value)}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></svg>
      <span>{selected.number}</span>
    </button>
    <button type="button" className="tunnel-shine-toggle" aria-label="Brillo del túnel" aria-pressed={tunnelShine} title={tunnelShine?'Apagar brillo del túnel':'Prender brillo del túnel'} onClick={toggleTunnelShine}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>
      <span className="tunnel-shine-state">{tunnelShine?'ON':'OFF'}</span>
    </button>
    <button type="button" className="tunnel-3d-toggle" aria-label="Modelos 3D" aria-pressed={threeDEnabled} title={threeDEnabled?'Mostrar PNG en todos los modelos':'Mostrar los modelos 3D disponibles'} onClick={toggleThreeD}>
      <span>3D</span><span className="tunnel-3d-state">{threeDEnabled?'ON':'OFF'}</span>
    </button>
  </div>;
};
