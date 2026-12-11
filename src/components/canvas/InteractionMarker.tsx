import React, { useEffect, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { DRAG_THRESHOLD } from '../../interaction/DragRotation';
import { suppressObjectDragClick } from '../../interaction/objectGesture';

interface Props {
  action:'VIEW DETAIL'|'VIEW GALLERY'|'SIGN WALL'|'PLAY GAME';
  name:string;
  position:[number,number,number];
  hovered:boolean;
  onActivate:()=>void;
}

/** Screen-facing, fixed-size affordance anchored to the real object.
 * Html projects in the existing R3F frame driver; no extra RAF, polling or raycast occlusion. */
export const InteractionMarker:React.FC<Props> = ({action,name,position,hovered,onActivate}) => {
  const [pointerHover,setPointerHover]=useState(false),[focused,setFocused]=useState(false);
  const gesture=useRef({x:0,y:0,dragged:false});
  const expanded=hovered||pointerHover||focused;
  const wasExpanded=useRef(false);
  useEffect(()=>{
    if(expanded&&!wasExpanded.current)window.dispatchEvent(new Event('kampus:interaction-hover'));
    wasExpanded.current=expanded;
  },[expanded]);
  return <Html position={position} center eps={.5} zIndexRange={[15,14]} occlude={false}
    wrapperClass="interaction-marker-position" style={{pointerEvents:'none'}}>
    <button type="button" className={`interaction-marker ${action==='VIEW GALLERY'?'is-gallery':'is-product'} ${expanded?'is-expanded':''}`}
      aria-label={`${action==='VIEW GALLERY'?'View gallery':action==='SIGN WALL'?'Sign wall':action==='PLAY GAME'?'Play game':'View detail'} — ${name}`}
      onPointerOver={event=>{event.stopPropagation();setPointerHover(true);}}
      onPointerOut={event=>{event.stopPropagation();setPointerHover(false);}}
      onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
      onPointerDown={event=>{event.stopPropagation();gesture.current={x:event.clientX,y:event.clientY,dragged:false};}}
      onPointerMove={event=>{event.stopPropagation();if(event.buttons)gesture.current.dragged ||= Math.hypot(event.clientX-gesture.current.x,event.clientY-gesture.current.y)>=DRAG_THRESHOLD;}}
      onPointerUp={event=>{event.stopPropagation();gesture.current.dragged ||= Math.hypot(event.clientX-gesture.current.x,event.clientY-gesture.current.y)>=DRAG_THRESHOLD;}}
      onPointerCancel={()=>{gesture.current.dragged=true;}}
      onClick={event=>{event.stopPropagation();if((event.detail>0&&gesture.current.dragged)||suppressObjectDragClick())return;onActivate();}}>
      <span className="interaction-marker-dot" aria-hidden="true"/>
      <span className="interaction-marker-label" aria-hidden="true">{action}</span>
    </button>
  </Html>;
};
