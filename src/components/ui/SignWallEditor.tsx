import {useEffect,useRef,useState} from 'react';
import {SIGN_STYLES,useWall,wallStore} from '../../interaction/signWall';
import {useExperience} from '../../store/experienceStore';
export function SignWallEditor(){
  const {open,signatures}=useWall();
  const {canExplore}=useExperience();
  const dialog=useRef<HTMLDialogElement>(null);
  const [name,setName]=useState(''),[style,setStyle]=useState(0),[point,setPoint]=useState({x:.5,y:.72}),[error,setError]=useState('');
  useEffect(()=>{if(open&&canExplore){dialog.current?.showModal();dialog.current?.querySelector('input')?.focus();setError('');}else{dialog.current?.close();if(open)wallStore.close();}},[open,canExplore]);
  const place=(event:React.PointerEvent<HTMLDivElement>)=>{
    const rect=event.currentTarget.getBoundingClientRect();
    setPoint({x:Math.max(.14,Math.min(.86,(event.clientX-rect.left)/rect.width)),y:Math.max(.08,Math.min(.92,(event.clientY-rect.top)/rect.height))});
  };
  return <dialog ref={dialog} className="sign-wall-editor" aria-labelledby="sign-wall-title" onCancel={e=>{e.preventDefault();wallStore.close();}} onClose={()=>{if(open)wallStore.close();}}>
    <form onSubmit={e=>{e.preventDefault();if(!name.trim())return;try{wallStore.save({name:name.trim(),style,...point});setName('');}catch{setError('Could not save. Please allow browser storage and try again.');}}}>
      <div className="sign-wall-heading"><h2 id="sign-wall-title">SIGN WALL</h2><button type="button" aria-label="Close signature editor" onClick={()=>wallStore.close()}>×</button></div>
      <p>Leave your mark. Choose a style, then place your signature on the wall.</p>
      <label>Your name<input autoFocus required maxLength={32} value={name} onChange={e=>setName(e.target.value)} placeholder="Your signature"/></label>
      <fieldset><legend>Style</legend>{SIGN_STYLES.map((item,i)=><button type="button" key={item.name} aria-pressed={style===i} style={{font:`20px ${item.font}`}} onClick={()=>setStyle(i)}>{item.name}</button>)}</fieldset>
      <div className="sign-wall-preview" role="slider" tabIndex={0} aria-label="Signature position. Drag or use arrow keys." aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(point.x*100)} aria-valuetext={`${Math.round(point.x*100)} percent from left, ${Math.round(point.y*100)} percent from top`}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);place(e);}} onPointerMove={e=>{if(e.buttons)place(e);}}
        onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();setPoint(p=>({x:Math.max(.14,Math.min(.86,p.x+(e.key==='ArrowRight'?.02:e.key==='ArrowLeft'?-.02:0))),y:Math.max(.08,Math.min(.92,p.y+(e.key==='ArrowDown'?.02:e.key==='ArrowUp'?-.02:0)))}));}}>
        <img src={`${import.meta.env.BASE_URL}brand/logo.svg`} alt="Kampus" draggable={false}/>
        {signatures.map((s,i)=><span key={i} style={{left:`${s.x*100}%`,top:`${s.y*100}%`,font:`clamp(14px,2.8vw,26px) ${SIGN_STYLES[s.style].font}`}}>{s.name}</span>)}
        <span className="is-draft" style={{left:`${point.x*100}%`,top:`${point.y*100}%`,font:`clamp(14px,2.8vw,26px) ${SIGN_STYLES[style].font}`}}>{name.trim()||'Your signature'}</span>
      </div>
      <p className="sign-wall-note">Click or drag to place · Arrow keys to adjust · Saved on this browser</p>
      {error&&<p role="alert">{error}</p>}
      {signatures.length>0&&<button type="button" onClick={()=>{try{wallStore.removeLast();}catch{setError('Could not update browser storage.');}}}>UNDO LAST SIGNATURE</button>}
      <button className="sign-wall-save" type="submit" disabled={!name.trim()}>SAVE SIGNATURE ↗</button>
    </form>
  </dialog>;
}
