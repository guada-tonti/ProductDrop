/** One collection supplies both real wall prints and the front-facing gallery. */
export const CRUISER_CAMPAIGN_PHOTOS = [
  {
    id:'cruiser-campaign-wall-poster',
    url:`${import.meta.env.BASE_URL}campaign/editorial/cruiser-50-campaign.webp`,
    title:'CRUISER 50',caption:'LIMITED-EDITION DROP / CAMPAIGN 01',
    alt:'Campaña retro de CRUISER 50: modelo sentado en un sillón rojo con zapatillas crema, verde menta y rojo sobre un piso damero.',
    wall:'right',depth:9,
  },
  {
    id:'cruiser-campaign-motel',
    url:`${import.meta.env.BASE_URL}campaign/editorial/cruiser-50-motel.webp`,
    title:'CRUISER 50',caption:'LIMITED-EDITION DROP / CAMPAIGN 02',
    alt:'Campaña CRUISER 50: dos modelos con gafas de sol y zapatillas crema, menta y rojo frente a un motel retro con palmeras.',
    wall:'left',depth:18.25,
  },
  {
    id:'cruiser-campaign-diner',
    url:`${import.meta.env.BASE_URL}campaign/editorial/cruiser-50-diner.webp`,
    title:'CRUISER 50',caption:'LIMITED-EDITION DROP / CAMPAIGN 03',
    alt:'Campaña CRUISER 50: modelo en un sillón rojo de un diner retro con zapatillas crema, menta y rojo, una malteada y un reloj de pared.',
    wall:'right',depth:21,
  },
] as const;
export const ORBIT_CAMPAIGN_PHOTOS = [
  {id:'orbit-campaign-man',url:`${import.meta.env.BASE_URL}campaign/editorial/orbit-60-man.webp`,title:'ORBIT 60',caption:'THE SPACE-AGE SNEAKER / CAMPAIGN 01',alt:'ORBIT 60: modelo en sillón naranja en un interior retro espacial.',wall:'right',depth:9},
  {id:'orbit-campaign-woman',url:`${import.meta.env.BASE_URL}campaign/editorial/orbit-60-woman.webp`,title:'ORBIT 60',caption:'THE SPACE-AGE SNEAKER / CAMPAIGN 02',alt:'ORBIT 60: modelo con conjunto crema en un sillón naranja.',wall:'left',depth:18.25},
  {id:'orbit-campaign-couple',url:`${import.meta.env.BASE_URL}campaign/editorial/orbit-60-couple.webp`,title:'ORBIT 60',caption:'THE SPACE-AGE SNEAKER / CAMPAIGN 03',alt:'ORBIT 60: pareja en un sofá naranja con la luna detrás.',wall:'right',depth:21},
] as const;
export const GROOVE_CAMPAIGN_PHOTOS = [
  {id:'groove-70-man',url:`${import.meta.env.BASE_URL}campaign/editorial/groove-70-man.webp`,title:'GROOVE 70',caption:'FEEL THE GROOVE / CAMPAIGN 01',alt:'GROOVE 70: modelo caminando frente a una tienda de discos.',wall:'right',depth:9},
  {id:'groove-70-woman',url:`${import.meta.env.BASE_URL}campaign/editorial/groove-70-woman.webp`,title:'GROOVE 70',caption:'FEEL THE GROOVE / CAMPAIGN 02',alt:'GROOVE 70: modelo sentada en escaleras de concreto con zapatillas retro.',wall:'left',depth:18.25},
  {id:'groove-70-couple',url:`${import.meta.env.BASE_URL}campaign/editorial/groove-70-couple.webp`,title:'GROOVE 70',caption:'FEEL THE GROOVE / CAMPAIGN 03',alt:'GROOVE 70: pareja en escalones urbanos frente a un mural de colores.',wall:'right',depth:21},
] as const;
export const VOLT_CAMPAIGN_PHOTOS = [
  {id:'volt-80-training',url:`${import.meta.env.BASE_URL}campaign/editorial/volt-80-training.webp`,title:'VOLT 80',caption:'NEXT LEVEL / CAMPAIGN 01',alt:'VOLT 80: modelo en gimnasio retro con luces de neón.',wall:'right',depth:9},
  {id:'volt-80-rollers',url:`${import.meta.env.BASE_URL}campaign/editorial/volt-80-rollers.webp`,title:'VOLT 80',caption:'NEXT LEVEL / CAMPAIGN 02',alt:'VOLT 80: modelo en pista de patinaje con estilo ochentero.',wall:'left',depth:18.25},
  {id:'volt-80-arcade',url:`${import.meta.env.BASE_URL}campaign/editorial/volt-80-arcade.webp`,title:'VOLT 80',caption:'NEXT LEVEL / CAMPAIGN 03',alt:'VOLT 80: pareja en un arcade iluminado con neón.',wall:'right',depth:21},
] as const;
export const REBEL_CAMPAIGN_PHOTOS = [
  {id:'rebel-90-couple',url:`${import.meta.env.BASE_URL}campaign/editorial/rebel-90-couple.webp`,title:'REBEL 90',caption:'RULE THE STREETS / CAMPAIGN 01',alt:'REBEL 90: pareja con conjuntos deportivos frente a un mural urbano.',wall:'right',depth:9},
  {id:'rebel-90-court',url:`${import.meta.env.BASE_URL}campaign/editorial/rebel-90-court.webp`,title:'REBEL 90',caption:'RULE THE STREETS / CAMPAIGN 02',alt:'REBEL 90: modelo en una cancha de básquet con estilo noventero.',wall:'left',depth:18.25},
  {id:'rebel-90-woman',url:`${import.meta.env.BASE_URL}campaign/editorial/rebel-90-woman.webp`,title:'REBEL 90',caption:'RULE THE STREETS / CAMPAIGN 03',alt:'REBEL 90: modelo en un interior retro con equipo de música y televisión.',wall:'right',depth:21},
] as const;
export const CYBER_CAMPAIGN_PHOTOS = [
  {id:'cyber-00-store',url:`${import.meta.env.BASE_URL}campaign/editorial/cyber-00-store.webp`,title:'CYBER 00',caption:'WELCOME TO THE FUTURE / CAMPAIGN 01',alt:'CYBER 00: modelo frente a un escaparate Y2K iluminado con neón.',wall:'right',depth:9},
  {id:'cyber-00-woman',url:`${import.meta.env.BASE_URL}campaign/editorial/cyber-00-woman.webp`,title:'CYBER 00',caption:'WELCOME TO THE FUTURE / CAMPAIGN 02',alt:'CYBER 00: modelo en un interior Y2K con detalles cromados y luz violeta.',wall:'left',depth:18.25},
  {id:'cyber-00-couple',url:`${import.meta.env.BASE_URL}campaign/editorial/cyber-00-couple.webp`,title:'CYBER 00',caption:'WELCOME TO THE FUTURE / CAMPAIGN 03',alt:'CYBER 00: pareja con zapatillas plateadas en una cancha al atardecer.',wall:'right',depth:21},
] as const;
export const CAMPAIGN_PHOTOS = [
  ...CRUISER_CAMPAIGN_PHOTOS.map(photo=>({...photo,sectionIndex:0})),
  ...ORBIT_CAMPAIGN_PHOTOS.map(photo=>({...photo,sectionIndex:1})),
  ...GROOVE_CAMPAIGN_PHOTOS.map(photo=>({...photo,sectionIndex:2})),
  ...VOLT_CAMPAIGN_PHOTOS.map(photo=>({...photo,sectionIndex:3})),
  ...REBEL_CAMPAIGN_PHOTOS.map(photo=>({...photo,sectionIndex:4})),
  ...CYBER_CAMPAIGN_PHOTOS.map(photo=>({...photo,sectionIndex:5})),
];
export type CampaignPhoto = typeof CAMPAIGN_PHOTOS[number];
