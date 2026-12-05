import { useEffect, useRef, useState } from 'react';
import { countdownAt, LAUNCH_CONFIG } from '../../data/launch';
import { useExperience } from '../../store/experienceStore';

const Countdown = () => {
  const [remaining, setRemaining] = useState(LAUNCH_CONFIG.demoCountdownSeconds);
  const remainingRef = useRef(remaining);
  const [now, setNow] = useState(Date.now);
  const {launchState} = useExperience();
  useEffect(() => {
    if (launchState !== 'CLOSED') return;
    const startedAt = Date.now();
    const initialSeconds = remainingRef.current;
    const timer = window.setInterval(() => {
      const timestamp = Date.now();
      if (LAUNCH_CONFIG.launchAt) { if (!document.hidden) setNow(timestamp); return; }
      const next = Math.max(0, initialSeconds - Math.floor((timestamp - startedAt) / 1000));
      remainingRef.current = next;
      if (!document.hidden) setRemaining(next);
    }, 1000);
    return () => {
      if (!LAUNCH_CONFIG.launchAt) remainingRef.current = Math.max(0, initialSeconds - Math.floor((Date.now() - startedAt) / 1000));
      clearInterval(timer);
    };
  }, [launchState]);
  const values = LAUNCH_CONFIG.launchAt ? countdownAt(LAUNCH_CONFIG.launchAt, now) : countdownAt(new Date(remaining * 1000).toISOString(), 0);
  return <div className="launch-countdown" aria-label={values ? 'Time until launch' : 'Launch date to be announced'}>
    <div className="launch-countdown-label">{LAUNCH_CONFIG.launchAt ? 'THE COUNTDOWN IS ON' : 'COUNTDOWN TO THE DROP / PREVIEW'}</div>
    <div className="countdown-cells">{['DAYS','HRS','MIN','SEC'].map((label,i)=><div key={label}><strong>{values ? String(values[i]).padStart(2,'0') : '—'}</strong><span>{label}</span></div>)}</div>
  </div>;
};

export const LaunchShutter = () => {
  const {launchState, isTransitioning, completeLaunchTransition} = useExperience();
  const [feedback, setFeedback] = useState('');
  const unavailable = launchState === 'OPEN' || isTransitioning;
  return <section id="launch-shutter" className={`launch-shutter ${launchState === 'OPEN' ? 'is-open' : ''}`} aria-label="IC26 DROP launch teaser" aria-hidden={launchState === 'OPEN'} style={{willChange:isTransitioning?'transform':undefined}} onTransitionEnd={event=>{
    if(event.target===event.currentTarget && event.propertyName==='transform') completeLaunchTransition(launchState);
  }}>
    <div className="shutter-graphics" aria-hidden="true">
      <div className="shutter-marquee"><span>UN NUEVO DROP ESTÁ POR LLEGAR</span><span>IC26 / FIRST EDITION</span><span>EL FUTURO TIENE HISTORIA</span></div>
      <div className="shutter-side shutter-side-left"><div className="side-caption">BUENOS AIRES / EST. 2026</div><div className="side-word">IC26<br/>DROP</div><div className="side-star">✳</div><div className="side-strip">RETRO / FUTURE / FOOTWEAR</div><div className="side-number">01—100</div></div>
      <div className="shutter-side shutter-side-right"><div className="side-caption">PREPARATE PARA EL DESPEGUE</div><div className="side-word">NUEVA<br/>ERA</div><div className="side-orbits"><i/><i/><i/></div><div className="side-strip">UNA NUEVA ÓRBITA ↗</div><div className="side-number">COMING SOON</div></div>
    </div>
    <div className="shutter-inner">
      <div className="launch-copy">
        <p className="launch-eyebrow"><span className="launch-dot"/> FIRST EDITION / LIMITED RELEASE</p>
        <h1 aria-label="Coming soon">COMING<br/><span>SOON.</span></h1>
        <p className="launch-description">Meet <strong>{LAUNCH_CONFIG.collectionName}</strong>. A new collection of retro-future sneakers. Different silhouettes. One shared spirit.</p>
      <div className="launch-reveal" aria-hidden="true">
        <div className="reveal-label">{LAUNCH_CONFIG.productName} <span>FIRST LOOK ↘</span></div>
        <div className="reveal-view"><span className="reveal-cross">+</span><span className="reveal-stamp">UNDER<br/>WRAPS</span></div>
        <p>THE FUTURE HAS A FAMILIAR SHAPE.</p>
      </div>
        <Countdown/>
        <form className="waitlist-form" onSubmit={event=>{event.preventDefault();setFeedback('Preview complete. No registration has been sent.');}}>
          <label htmlFor="waitlist-email">GET THE FIRST SIGNAL.</label>
          <div className="waitlist-fields"><input id="waitlist-email" name="email" type="email" autoComplete="email" placeholder="Your email address" required disabled={unavailable}/><button type="submit" disabled={unavailable}>JOIN WAITLIST <span aria-hidden="true">↗</span></button></div>
          <p className="waitlist-note" role="status">{feedback || 'Form preview · Registration opens soon.'}</p>
        </form>
      </div>

    </div>
    <div className="shutter-footer"><span>IC26 DROP / BUENOS AIRES</span><span>RETRO FUTURE FOOTWEAR</span><span>EDITION OF {LAUNCH_CONFIG.stock.total}</span></div>
  </section>;
};
