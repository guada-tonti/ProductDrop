import React from 'react';
import { TUNNEL_OBJECTS, TUNNEL_SEGMENTS } from '../../data/scenes';
import { useExperience } from '../../store/experienceStore';

export const ExperienceOverlay: React.FC = () => {
  const {
    activeSegmentIndex,
    scrollProgress,
    hasScrolled,
    inspectedObjectId,
    hoveredObject,
    closeInspection,
    jumpToSegment,
  } = useExperience();

  const activeSegment = TUNNEL_SEGMENTS[activeSegmentIndex] ?? TUNNEL_SEGMENTS[0];
  const inspectedObject =
    inspectedObjectId !== null
      ? TUNNEL_OBJECTS.find((item) => item.id === inspectedObjectId) ?? null
      : null;

  return (
    <>
      {/* Minimal subordinate HUD */}
      <div className="hud-layer">
        <div className="hud-topbar">
          <div className="hud-brand">
            <div className="hud-badge">
              <span className="hud-badge-dot" />
              <span>BUENOS AIRES · 1990—1999</span>
            </div>
          </div>

          <div className="hud-chapter-pill">
            <span className="hud-chapter-code">{activeSegment.chapterCode}</span>
            <span>{activeSegment.title}</span>
            <span style={{ opacity: 0.45 }}>/</span>
            <span style={{ opacity: 0.78 }}>{activeSegment.subtitle}</span>
          </div>
        </div>

        <div className="hud-bottom">
          <div className="hud-rail" aria-label="Capítulos del recorrido">
            {TUNNEL_SEGMENTS.map((seg) => (
              <button
                key={seg.id}
                type="button"
                className={`hud-rail-step ${seg.index === activeSegmentIndex ? 'is-active' : ''}`}
                onClick={() => jumpToSegment(seg.index)}
              >
                {seg.chapterCode} {seg.title}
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
      </div>

      {/* Center subtle scroll prompt on entry screen */}
      <div className={`scroll-cue ${hasScrolled || inspectedObject ? 'is-hidden' : ''}`}>
        <div className="scroll-cue-pill">
          <span>SCROLLEÁ PARA AVANZAR</span>
          <span>↓</span>
        </div>
        <div className="scroll-cue-line" />
      </div>

      {/* Hover label near hovered 3D object */}
      {hoveredObject && !inspectedObject && (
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
      {inspectedObject && (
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

