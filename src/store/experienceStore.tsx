import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  CAMERA_END_Z,
  CAMERA_START_Z,
  TUNNEL_SEGMENTS,
  getSegmentAtZ,
} from '../data/scenes';

import { CAMPAIGN_PHOTOS } from '../data/campaignPhoto';
import { TunnelDesign } from '../data/tunnelDesigns';
import { getNavigationPosition, LAUNCH_CONFIG, LAUNCH_ENTRY_Z, LaunchState } from '../data/launch';

export interface HoveredObjectInfo {
  id: string;
  label: string;
  screenX: number;
  screenY: number;
}

interface ExperienceContextValue {
  campaignPhotoOpen: boolean;
  campaignPhotoIndex: number;
  openCampaignPhoto: (index?:number) => void;
  closeCampaignPhoto: () => void;
  artDirection: TunnelDesign;
  setArtDirection: (design:TunnelDesign) => void;
  ribbonHeader: boolean;
  toggleHeader: () => void;
  threeDEnabled: boolean;
  toggleThreeD: () => void;
  tunnelShine: boolean;
  toggleTunnelShine: () => void;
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
  navigationPosition: number;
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
    targetZ: LAUNCH_ENTRY_Z,
    currentZ: LAUNCH_ENTRY_Z,
    velocityZ: 0,
  });

  const [campaignPhotoOpen, setCampaignPhotoOpen] = useState(false);
  const [campaignPhotoIndex,setCampaignPhotoIndex] = useState(0);
  const openCampaignPhoto = useCallback((index=0) => {
    if(!explorationRef.current)return;
    window.dispatchEvent(new Event('kampus:interaction-click'));
    setCampaignPhotoIndex(CAMPAIGN_PHOTOS[index] ? index : 0);
    cameraStateRef.current.targetZ=cameraStateRef.current.currentZ;
    setInspectedObjectId(null);setHoveredObject(null);setCampaignPhotoOpen(true);
  },[]);
  const closeCampaignPhoto = useCallback(() => setCampaignPhotoOpen(false),[]);

  const [artDirection, setArtDirection] = useState<TunnelDesign>('campaign');
  const [ribbonHeader, setRibbonHeader] = useState(false);
  const toggleHeader = useCallback(() => setRibbonHeader(value => !value), []);
  const [threeDEnabled, setThreeDEnabled] = useState(false);
  const toggleThreeD = useCallback(() => setThreeDEnabled(value => !value), []);
  const [tunnelShine, setTunnelShine] = useState(true);
  const toggleTunnelShine = useCallback(() => setTunnelShine(value => !value), []);

  const [activeSegmentIndex, setActiveSegmentIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [navigationPosition, setNavigationPosition] = useState(() => getNavigationPosition(LAUNCH_ENTRY_Z));
  const lastNavigationPosition = useRef(getNavigationPosition(LAUNCH_ENTRY_Z));
  const pendingNavigationIndex = useRef<number | null>(null);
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
    // Play synchronously inside the originating click, key or wheel event.
    window.dispatchEvent(new CustomEvent('kampus:shutter-change', {detail: next}));
    launchRef.current = next;
    pendingNavigationIndex.current = null;
    explorationRef.current = false;
    setInspectedObjectId(null); setHoveredObject(null); setCampaignPhotoOpen(false);
    if (next === 'OPEN') {
      // Make the first product resident during the shutter animation, before it is revealed.
      cameraStateRef.current = {targetZ: LAUNCH_ENTRY_Z, currentZ: LAUNCH_ENTRY_Z, velocityZ: 0};
      setActiveSegmentIndex(0);
    } else cameraStateRef.current.targetZ = cameraStateRef.current.currentZ;
    setDesiredState(next); setTransitioning(true);
  }, []);
  const completeLaunchTransition = useCallback((expected: LaunchState) => {
    if (launchRef.current !== expected) return;
    if (expected === 'OPEN') {
      cameraStateRef.current = {targetZ: LAUNCH_ENTRY_Z, currentZ: LAUNCH_ENTRY_Z, velocityZ: 0};
      setHasScrolled(false);
      setActiveSegmentIndex(0); lastSyncedSegment.current = 0;
      const position = getNavigationPosition(LAUNCH_ENTRY_Z);
      lastNavigationPosition.current = position; setNavigationPosition(position);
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
      pendingNavigationIndex.current = null;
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
    window.dispatchEvent(new Event('kampus:interaction-click'));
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
    const segment = getSegmentAtZ(cameraStateRef.current.targetZ);
    pendingNavigationIndex.current = segment.index;
    lastSyncedSegment.current = segment.index; setActiveSegmentIndex(segment.index);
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
      const desiredZ = seg.zStart;
      cameraStateRef.current.targetZ = desiredZ;
      pendingNavigationIndex.current = segmentIndex;
      lastSyncedSegment.current = segmentIndex; setActiveSegmentIndex(segmentIndex);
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

    const position = getNavigationPosition(currentZ);
    if (Math.abs(position - lastNavigationPosition.current) > 0.001 || (Number.isInteger(position) && position !== lastNavigationPosition.current)) {
      lastNavigationPosition.current = position; setNavigationPosition(position);
    }
    const pending = pendingNavigationIndex.current;
    if (pending !== null) {
      const destination = TUNNEL_SEGMENTS[pending].zStart;
      if (Math.abs(cameraStateRef.current.targetZ - destination) > 0.00001 || Math.abs(currentZ - destination) < 0.00001) pendingNavigationIndex.current = null;
      else return;
    }
    const seg = getSegmentAtZ(currentZ);
    if (seg.index !== lastSyncedSegment.current) {
      lastSyncedSegment.current = seg.index;
      setActiveSegmentIndex(seg.index);
    }
  }, []);

  const value = useMemo<ExperienceContextValue>(
    () => ({
      campaignPhotoOpen, campaignPhotoIndex, openCampaignPhoto, closeCampaignPhoto,
      artDirection, setArtDirection, ribbonHeader, toggleHeader, tunnelShine, toggleTunnelShine, threeDEnabled, toggleThreeD,
      launchState, isTransitioning, canExplore, setLaunchState, completeLaunchTransition,
      cameraStateRef,
      activeSegmentIndex,
      scrollProgress,
      navigationPosition,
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
      campaignPhotoOpen, campaignPhotoIndex, openCampaignPhoto, closeCampaignPhoto,
      artDirection, setArtDirection, ribbonHeader, toggleHeader, tunnelShine, toggleTunnelShine, threeDEnabled, toggleThreeD,
      launchState, isTransitioning, canExplore, setLaunchState, completeLaunchTransition,
      activeSegmentIndex,
      scrollProgress,
      navigationPosition,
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

