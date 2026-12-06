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
  const labels = ['D', 'H', 'M', 'S'];
  return <div className="shutter-countdown" role="timer" aria-label="Time until launch">
    <span>OPEN IN </span>
    {values?.map((value, index) => <span key={labels[index]}>{String(value).padStart(2, '0')}{labels[index]}{index < 3 ? ':' : ''}</span>)}
  </div>;
};

export const LaunchShutter = () => {
  const {launchState, isTransitioning, completeLaunchTransition} = useExperience();
  const shutterRef = useRef<HTMLElement>(null);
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
  return <section ref={shutterRef} id="launch-shutter" className={`launch-shutter launch-shutter-minimal ${launchState === 'OPEN' ? 'is-open' : ''}`} aria-label="IC26 collection launch" aria-hidden={launchState === 'OPEN'} style={{willChange:isTransitioning?'transform':undefined}} onTransitionEnd={event => {
    if (event.target === event.currentTarget && event.propertyName === 'transform') completeLaunchTransition(launchState);
  }}>
    <div className="shutter-identity">
      <p className="shutter-launch-date">{LAUNCH_CONFIG.teaserLaunchLabel}</p>
      <h1 className="shutter-outline-title">IC26</h1>
      <img className="shutter-logo" src={`${import.meta.env.BASE_URL}brand/logo.svg`} alt="Kampus Footwear" width="212" height="30" />
    </div>
    <div className="shutter-reveal-ink" aria-hidden="true">
      <div className="shutter-identity">
        <p className="shutter-launch-date">{LAUNCH_CONFIG.teaserLaunchLabel}</p>
        <span className="shutter-outline-title shutter-solid-title">IC26</span>
        <img className="shutter-logo" src={`${import.meta.env.BASE_URL}brand/logo.svg`} alt="" width="212" height="30" />
      </div>
    </div>
    <Countdown />
  </section>;
};
