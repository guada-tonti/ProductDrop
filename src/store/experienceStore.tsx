import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  CAMERA_END_Z,
  CAMERA_START_Z,
  TUNNEL_SEGMENTS,
  getSegmentAtZ,
} from '../data/scenes';

import { LAUNCH_CONFIG, LaunchState } from '../data/launch';

export interface HoveredObjectInfo {
  id: string;
  label: string;
  screenX: number;
  screenY: number;
}

interface ExperienceContextValue {
  launchState: LaunchState;
  isTransitioning: boolean;
  canExplore: boolean;
  setLaunchState: (state: LaunchState) => void;
  completeLaunchTransition: (state: LaunchState) => void;
  /** High-frequency camera Z refs (read inside R3F useFrame with zero React re-renders) */
  cameraStateRef: React.MutableRefObject<{
    targetZ: number;
    currentZ: number;
    velocityZ: number;
  }>;
  activeSegmentIndex: number;
  scrollProgress: number;
  hasScrolled: boolean;
  inspectedObjectId: string | null;
  hoveredObject: HoveredObjectInfo | null;
  setHoveredObject: (info: HoveredObjectInfo | null) => void;
  inspectObject: (id: string) => void;
  closeInspection: () => void;
  jumpToSegment: (segmentIndex: number) => void;
  jumpToPosition: (z: number) => void;
  syncHudFromFrame: (currentZ: number) => void;
  nudgeTargetZ: (deltaZ: number) => void;
}

const ExperienceContext = createContext<ExperienceContextValue | null>(null);

export const ExperienceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const cameraStateRef = useRef({
    targetZ: CAMERA_START_Z,
    currentZ: CAMERA_START_Z,
    velocityZ: 0,
  });

  const [activeSegmentIndex, setActiveSegmentIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [inspectedObjectId, setInspectedObjectId] = useState<string | null>(null);
  const [hoveredObject, setHoveredObject] = useState<HoveredObjectInfo | null>(null);

  const [launchState, setDesiredState] = useState<LaunchState>('CLOSED');
  const [isTransitioning, setTransitioning] = useState(false);
  const launchRef = useRef<LaunchState>('CLOSED');
  const explorationRef = useRef(false);
  const canExplore = launchState === 'OPEN' && !isTransitioning;
  explorationRef.current = canExplore;
  const setLaunchState = useCallback((next: LaunchState) => {
    if (launchRef.current === next) return;
    launchRef.current = next;
    explorationRef.current = false;
    setInspectedObjectId(null); setHoveredObject(null);
    cameraStateRef.current.targetZ = cameraStateRef.current.currentZ;
    setDesiredState(next); setTransitioning(true);
  }, []);
  const completeLaunchTransition = useCallback((expected: LaunchState) => {
    if (launchRef.current !== expected) return;
    if (expected === 'OPEN') {
      cameraStateRef.current = {targetZ: 0, currentZ: 0, velocityZ: 0};
      setHasScrolled(false);
    }
    setTransitioning(false);
  }, []);
  useEffect(() => {
    if (!isTransitioning) return;
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : LAUNCH_CONFIG.shutterDurationMs;
    const timer = window.setTimeout(() => completeLaunchTransition(launchState), duration + 100);
    return () => clearTimeout(timer);
  }, [isTransitioning, launchState, completeLaunchTransition]);

  const lastSyncedProgress = useRef(0);
  const lastSyncedSegment = useRef(0);

  const nudgeTargetZ = useCallback(
    (deltaZ: number) => {
      if (!explorationRef.current || inspectedObjectId !== null) return;
      const next = Math.max(
        CAMERA_END_Z,
        Math.min(CAMERA_START_Z, cameraStateRef.current.targetZ + deltaZ)
      );
      cameraStateRef.current.targetZ = next;
      if (Math.abs(next - CAMERA_START_Z) > 0.35) {
        setHasScrolled(true);
      }
    },
    [inspectedObjectId]
  );

  const inspectObject = useCallback((id: string) => {
    if (!explorationRef.current) return;
    setHoveredObject(null);
    setInspectedObjectId(id);
  }, []);

  const closeInspection = useCallback(() => {
    setInspectedObjectId(null);
  }, []);

  const jumpToPosition = useCallback((z: number) => {
    if (!explorationRef.current) return;
    setInspectedObjectId(null);
    setHoveredObject(null);
    cameraStateRef.current.targetZ = Math.max(CAMERA_END_Z, Math.min(CAMERA_START_Z, z));
    if (Math.abs(z - CAMERA_START_Z) > 0.35) setHasScrolled(true);
  }, []);

  const jumpToSegment = useCallback(
    (segmentIndex: number) => {
      if (!explorationRef.current) return;
      if (inspectedObjectId !== null) {
        setInspectedObjectId(null);
      }
      const seg = TUNNEL_SEGMENTS[segmentIndex];
      if (!seg) return;
      // Position camera cleanly near the beginning of the selected segment
      const desiredZ =
        segmentIndex === 0
          ? CAMERA_START_Z
          : Math.max(CAMERA_END_Z, Math.min(CAMERA_START_Z, seg.zStart + 2.5));
      cameraStateRef.current.targetZ = desiredZ;
      if (segmentIndex > 0) setHasScrolled(true);
    },
    [inspectedObjectId]
  );

  const syncHudFromFrame = useCallback((currentZ: number) => {
    const totalSpan = Math.abs(CAMERA_END_Z - CAMERA_START_Z);
    const rawProgress = Math.max(0, Math.min(1, Math.abs(currentZ - CAMERA_START_Z) / totalSpan));
    const roundedProgress = Math.round(rawProgress * 200) / 200;

    if (Math.abs(roundedProgress - lastSyncedProgress.current) >= 0.005) {
      lastSyncedProgress.current = roundedProgress;
      setScrollProgress(roundedProgress);
    }

    const seg = getSegmentAtZ(currentZ - 9.5);
    if (seg.index !== lastSyncedSegment.current) {
      lastSyncedSegment.current = seg.index;
      setActiveSegmentIndex(seg.index);
    }
  }, []);

  const value = useMemo<ExperienceContextValue>(
    () => ({
      launchState, isTransitioning, canExplore, setLaunchState, completeLaunchTransition,
      cameraStateRef,
      activeSegmentIndex,
      scrollProgress,
      hasScrolled,
      inspectedObjectId,
      hoveredObject,
      setHoveredObject,
      inspectObject,
      closeInspection,
      jumpToSegment,
      jumpToPosition,
      syncHudFromFrame,
      nudgeTargetZ,
    }),
    [
      launchState, isTransitioning, canExplore, setLaunchState, completeLaunchTransition,
      activeSegmentIndex,
      scrollProgress,
      hasScrolled,
      inspectedObjectId,
      hoveredObject,
      inspectObject,
      closeInspection,
      jumpToSegment,
      jumpToPosition,
      syncHudFromFrame,
      nudgeTargetZ,
    ]
  );

  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
};

export function useExperience(): ExperienceContextValue {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    throw new Error('useExperience must be used inside ExperienceProvider');
  }
  return ctx;
}

