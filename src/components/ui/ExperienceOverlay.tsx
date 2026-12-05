import React from 'react';
import { COLLECTION_NAV, LAUNCH_CONFIG, stockLabel } from '../../data/launch';
import { TUNNEL_OBJECTS } from '../../data/scenes';
import { useExperience } from '../../store/experienceStore';

export const ExperienceOverlay: React.FC = () => {
  const {
    launchState, isTransitioning, canExplore, setLaunchState, inspectObject, cameraStateRef,
    scrollProgress,
    hasScrolled,
    inspectedObjectId,
    hoveredObject,
    closeInspection,
    jumpToPosition,
  } = useExperience();

  const activeModelIndex = COLLECTION_NAV.reduce((nearest, item, index) =>
    Math.abs(cameraStateRef.current.currentZ - item.cameraZ) < Math.abs(cameraStateRef.current.currentZ - COLLECTION_NAV[nearest].cameraZ) ? index : nearest, 0);
  const product = TUNNEL_OBJECTS.find(item => item.id === LAUNCH_CONFIG.productId)!;
  const distance = cameraStateRef.current.currentZ - product.position[2];
  const showProduct = canExplore && !inspectedObjectId && distance > 2.5 && distance < 15;
  const inspectedObject =
    inspectedObjectId !== null
      ? TUNNEL_OBJECTS.find((item) => item.id === inspectedObjectId) ?? null
      : null;

  return (
    <>
      <header className="launch-header">
        <div className="launch-brand"><span className="brand-star" aria-hidden="true">✳</span><span>{LAUNCH_CONFIG.collectionName}<small>RETRO FUTURE FOOTWEAR</small></span></div>
        <div className="launch-state-switch" role="group" aria-label="Launch state">
          {(['CLOSED','OPEN'] as const).map(state=><button key={state} type="button" aria-pressed={launchState===state} aria-controls="launch-shutter" onClick={()=>setLaunchState(state)}><span className="state-dot"/>{state}</button>)}
        </div>
        <span className="sr-only" role="status">{isTransitioning ? (launchState==='OPEN'?'Opening launch experience':'Closing launch experience') : (canExplore?'Launch open. Explore the tunnel.':'Launch closed. Coming soon.')}</span>
      </header>
      {canExplore && <div className="hud-layer">
        <div className="hud-bottom">
          <div className="hud-rail" aria-label="Modelos de la colección">
            {COLLECTION_NAV.map((item, index) => (
              <button
                key={item.name}
                type="button"
                className={`hud-rail-step ${index === activeModelIndex ? 'is-active' : ''}`}
                aria-current={index === activeModelIndex ? 'location' : undefined}
                onClick={() => jumpToPosition(item.cameraZ)}
              >
                {item.name}
              </button>
            ))}
            <div className="hud-progress-track" aria-hidden="true">
              <div
                className="hud-progress-fill"
                style={{ width: `${Math.round(scrollProgress * 100)}%` }}
              />
            </div>
          </div>

          <div className="hud-object-counter">
            {inspectedObject
              ? 'MODO INSPECCIÓN · ESC PARA SALIR'
              : `RECORRIDO ${Math.round(scrollProgress * 100)}% · ${TUNNEL_OBJECTS.length} OBJETOS`}
          </div>
        </div>
      </div>}

      {showProduct && <aside className="product-launch-info" aria-label="ORBIT 60 product information">
        <p className="product-edition">IC26 DROP / FIRST EDITION</p><h2>ORBIT 60</h2>
        <p className="product-description">Sixties spirit. A future-facing silhouette.</p>
        <div className="product-stock">{stockLabel(LAUNCH_CONFIG.stock.remaining, LAUNCH_CONFIG.stock.total)}<span>LIMITED RELEASE</span></div>
        <button type="button" onClick={()=>inspectObject(product.id)}>EXPLORE THE SNEAKER <span aria-hidden="true">↗</span></button>
      </aside>}

      {/* Center subtle scroll prompt on entry screen */}
      {canExplore && !hasScrolled && !inspectedObject && <div className="scroll-cue">
        <div className="scroll-cue-pill">
          <span>SCROLLEÁ PARA AVANZAR</span>
          <span>↓</span>
        </div>
        <div className="scroll-cue-line" />
      </div>}

      {/* Hover label near hovered 3D object */}
      {canExplore && hoveredObject && !inspectedObject && (
        <div
          className="hover-tag"
          style={{
            left: `${hoveredObject.screenX}px`,
            top: `${hoveredObject.screenY}px`,
          }}
        >
          <div className="hover-tag-card">
            <span>{hoveredObject.label}</span>
            <span className="hover-tag-action">· VER</span>
          </div>
        </div>
      )}

      {/* Contextual Inspection Card */}
      {canExplore && inspectedObject && (
        <div className="inspect-overlay">
          <aside className="inspect-card" aria-label={inspectedObject.name}>
            <div className="inspect-meta-row">
              <span className="inspect-category">{inspectedObject.category}</span>
              <span className="inspect-year">{inspectedObject.year}</span>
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
              <span className="inspect-rotate-hint">↻ Arrastrá para rotar en 3D</span>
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
    </>
  );
};

