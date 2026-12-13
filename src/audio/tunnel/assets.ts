/** User-supplied trial music, level-matched and encoded independently of game audio.
 * WAV originals remain in Downloads; see docs/audio/tunnel-music-delivery.json. */
export const TUNNEL_RADIO_ASSETS:{id:string;name:string;src:string|null;trimDb:number}[]=[
  {id:'cruiser-50',name:'CRUISER 50',src:'audio/tunnel/cruiser-50.m4a',trimDb:0},
  {id:'orbit-60',name:'ORBIT 60',src:'audio/tunnel/orbit-60.m4a',trimDb:0},
  {id:'groove-70',name:'GROOVE 70',src:'audio/tunnel/groove-70.m4a',trimDb:0},
  {id:'volt-80',name:'VOLT 80',src:'audio/tunnel/volt-80.m4a',trimDb:0},
  {id:'rebel-90',name:'REBEL 90',src:'audio/tunnel/rebel-90.m4a',trimDb:0},
  {id:'cyber-00',name:'CYBER 00',src:'audio/tunnel/cyber-00.m4a',trimDb:0},
];
export const TUNNEL_INTERFERENCE_SRC:string|null='audio/tunnel/radio-tuning-28-30.m4a';
