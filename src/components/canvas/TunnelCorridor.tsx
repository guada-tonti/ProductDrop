import React, { useEffect, useMemo, useState } from 'react';
import { PALETTE, TUNNEL_HEIGHT, TUNNEL_SEGMENTS, TUNNEL_WIDTH } from '../../data/scenes';
import { createCollarTexture, createEndPortalTexture } from '../../utils/tunnelTextures';
import { useExperience } from '../../store/experienceStore';
import { CAMPAIGN_EDITIONS } from '../../data/campaign';
import { isCampaignDesign } from '../../data/tunnelDesigns';
import { TunnelSurfaceMaterial } from './TunnelSurfaceMaterial';
import { useRenderPolicy } from '../../performance/RenderPolicy';
import { InteractionMarker } from './InteractionMarker';
import { SIGN_STYLES, useWall, wallStore } from '../../interaction/signWall';
import { TunnelSegment } from './TunnelSegment';

export const TunnelCorridor: React.FC = () => {
  const { artDirection, canExplore, activeSegmentIndex, inspectedObjectId } = useExperience();
  const [wallHovered,setWallHovered]=useState(false);
  const {signatures,open:wallOpen}=useWall();
  const {activity} = useRenderPolicy();
  const campaign = isCampaignDesign(artDirection);
  const plainCampaign=campaign&&artDirection!=='campaign-framed';
  const edition = CAMPAIGN_EDITIONS[0];
  const collarTextures = useMemo(() => {
    if(artDirection==='original'){const map=createCollarTexture();return {left:map,right:map,ceiling:map,floor:map};}
    return {left:createCollarTexture(edition.wall,edition.ink),right:createCollarTexture(edition.wall,edition.ink),ceiling:createCollarTexture(edition.ceiling,edition.ink),floor:createCollarTexture(edition.floor,edition.ink)};
  }, [artDirection,edition]);
  const endPortalTexture = useMemo(() => createEndPortalTexture(), []);

  useEffect(() => {
    return () => {
      new Set(Object.values(collarTextures)).forEach(map=>map.dispose());
    };
  }, [collarTextures]);

  useEffect(() => {
    let active = true;
    const logo = new Image();
    logo.onload = () => {
      if (!active) return;
      const canvas = endPortalTexture.image as HTMLCanvasElement;
      const ctx = canvas.getContext('2d')!;
      const width = canvas.width * .52;
      const height = width * logo.naturalHeight / logo.naturalWidth;
      ctx.fillStyle = '#172938'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(logo, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
      signatures.forEach(signature=>{
        const font=SIGN_STYLES[signature.style].font;
        ctx.font=`42px ${font}`;
        ctx.fillStyle='#f0e4ca';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillText(signature.name,signature.x*canvas.width,signature.y*canvas.height,canvas.width*.26);
      });
      endPortalTexture.needsUpdate = true;
      activity.wake();
    };
    logo.src = `${import.meta.env.BASE_URL}brand/logo.svg`;
    return () => {active = false; logo.onload = null;};
  }, [endPortalTexture, activity, signatures]);
  useEffect(()=>()=>endPortalTexture.dispose(),[endPortalTexture]);

  const halfW = TUNNEL_WIDTH / 2;
  const halfH = TUNNEL_HEIGHT / 2;

  // Front collar spans from z = +5.5 to z = -4.5 (length 10, center +0.5)
  const collarLength = 10;
  const collarCenterZ = 0.5;

  const lastSeg = TUNNEL_SEGMENTS[TUNNEL_SEGMENTS.length - 1];
  const endWallZ = lastSeg.zStart - lastSeg.length;

  return (
    <group>
      {/* Entry Collar (prevents empty edges behind initial camera frustum) */}
      <group position={[0, 0, collarCenterZ]}>
        <mesh position={[-halfW, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[collarLength, TUNNEL_HEIGHT]} />
          {plainCampaign ? <TunnelSurfaceMaterial color={edition.wall} emissive={edition.wall} emissiveIntensity={0.42} roughness={0.9} metalness={0.02} /> : (<TunnelSurfaceMaterial
            map={collarTextures.left}
            color={artDirection==='original'?PALETTE.deepBlue:'#ffffff'}
            emissive={artDirection==='original'?PALETTE.deepBlue:'#ffffff'}
            emissiveMap={artDirection==='original'?undefined:collarTextures.left}
            emissiveIntensity={0.45}
            roughness={0.9}
          />)}
        </mesh>
        <mesh position={[halfW, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[collarLength, TUNNEL_HEIGHT]} />
          {plainCampaign ? <TunnelSurfaceMaterial color={edition.wall} emissive={edition.wall} emissiveIntensity={0.42} roughness={0.9} metalness={0.02} /> : (<TunnelSurfaceMaterial
            map={collarTextures.right}
            color={artDirection==='original'?PALETTE.deepBlue:'#ffffff'}
            emissive={artDirection==='original'?PALETTE.deepBlue:'#ffffff'}
            emissiveMap={artDirection==='original'?undefined:collarTextures.right}
            emissiveIntensity={0.45}
            roughness={0.9}
          />)}
        </mesh>
        <mesh position={[0, halfH, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[TUNNEL_WIDTH, collarLength]} />
          {plainCampaign ? <TunnelSurfaceMaterial color={edition.ceiling} emissive={edition.ceiling} emissiveIntensity={0.42} roughness={0.9} metalness={0.02} /> : (<TunnelSurfaceMaterial
            map={collarTextures.ceiling}
            color={artDirection==='original'?PALETTE.deepBlue:'#ffffff'}
            emissive={artDirection==='original'?PALETTE.deepBlue:'#ffffff'}
            emissiveMap={artDirection==='original'?undefined:collarTextures.ceiling}
            emissiveIntensity={0.45}
            roughness={0.9}
          />)}
        </mesh>
        <mesh position={[0, -halfH, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[TUNNEL_WIDTH, collarLength]} />
          {plainCampaign ? <TunnelSurfaceMaterial color={edition.floor} emissive={edition.floor} emissiveIntensity={0.42} roughness={0.9} metalness={0.02} /> : (<TunnelSurfaceMaterial
            map={collarTextures.floor}
            color={artDirection==='original'?PALETTE.deepBlue:'#ffffff'}
            emissive={artDirection==='original'?PALETTE.deepBlue:'#ffffff'}
            emissiveMap={artDirection==='original'?undefined:collarTextures.floor}
            emissiveIntensity={0.45}
            roughness={0.9}
          />)}
        </mesh>
      </group>

      {/* Modular Tunnel Segments */}
      {TUNNEL_SEGMENTS.map((segment) => (
        <TunnelSegment key={segment.id} segment={segment} />
      ))}

      {/* Back Portal Wall */}
      <mesh position={[0, 0, endWallZ]} onPointerOver={()=>setWallHovered(true)} onPointerOut={()=>setWallHovered(false)} onClick={event=>{if(canExplore&&activeSegmentIndex===5&&!inspectedObjectId&&event.delta<6){event.stopPropagation();wallStore.open();}}}>
        <planeGeometry args={[TUNNEL_WIDTH, TUNNEL_HEIGHT]} />
        <meshBasicMaterial map={endPortalTexture} toneMapped={false} />
        {canExplore&&activeSegmentIndex===5&&!inspectedObjectId&&!wallOpen&&<InteractionMarker action="SIGN WALL" name="Kampus" position={[0,-1.35,.03]} hovered={wallHovered} onActivate={()=>wallStore.open()}/>}
      </mesh>
    </group>
  );
};

