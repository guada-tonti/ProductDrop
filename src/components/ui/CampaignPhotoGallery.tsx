import React, { useEffect, useRef } from 'react';
import { CAMPAIGN_PHOTOS } from '../../data/campaignPhoto';
import { useExperience } from '../../store/experienceStore';

/** Native modal keeps keyboard focus inside and makes the experience behind it inert. */
export const CampaignPhotoGallery:React.FC = () => {
  const {campaignPhotoOpen,campaignPhotoIndex,closeCampaignPhoto}=useExperience();
  const photo=CAMPAIGN_PHOTOS[campaignPhotoIndex]??CAMPAIGN_PHOTOS[0];
  const sectionPhotos=CAMPAIGN_PHOTOS.filter(item=>item.sectionIndex===photo.sectionIndex);
  const sectionPhotoIndex=sectionPhotos.indexOf(photo);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const node=dialog.current;if(!node)return;
    if(campaignPhotoOpen&&!node.open)node.showModal();
    else if(!campaignPhotoOpen&&node.open)node.close();
  },[campaignPhotoOpen]);
  return <dialog ref={dialog} className="campaign-photo-gallery" aria-labelledby="campaign-photo-title"
    onCancel={event=>{event.preventDefault();closeCampaignPhoto();}}
    onClose={closeCampaignPhoto}
    onClick={event=>{if(event.target===event.currentTarget)closeCampaignPhoto();}}>
    <button type="button" className="campaign-photo-close" aria-label="Cerrar galería" onClick={closeCampaignPhoto}>×</button>
    {campaignPhotoOpen&&<figure className="campaign-photo-frame">
      <img src={photo.url} alt={photo.alt}/>
      <figcaption><span id="campaign-photo-title">{photo.title}</span><span>{photo.caption}</span><span>{String(sectionPhotoIndex+1).padStart(2,'0')} / {String(sectionPhotos.length).padStart(2,'0')}</span></figcaption>
    </figure>}
  </dialog>;
};
