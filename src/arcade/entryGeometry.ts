import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {EntryType} from './entryPoints';
const colors=[['#a12b36','#9fbeab','#f7e7c8'],['#ec6826','#8dc5dd','#f8e8c7'],['#b94823','#3d7971','#ffe1a4'],['#f31579','#c9f13b','#eaf5ff'],['#b62d38','#4e999c','#eee5cd'],['#cc82b2','#88cce5','#e7eff8']];
const silver='#b8c8cf',dark='#192833';
type XYZ=[number,number,number];
type Surface='metal'|'paper'|'wood'|'paint'|'plastic'|'rubber'|'glass'|'cloth';
export function propElevation(_index:number,type:EntryType){return type==='box'?-1.70:-.35;}
/** Physical parts are merged into ONE indexed-free mesh per prop / one atlas material per era. */
export function buildEntryGeometry(index:number,type:EntryType){
 const [a,b]=colors[index];const parts:THREE.BufferGeometry[]=[];
 function add(g:THREE.BufferGeometry,color:string,position:XYZ=[0,0,0],rotation:XYZ=[0,0,0],textured=false,surface?:Surface){
  const buffer=g.index?g.toNonIndexed():g.clone();g.dispose();
  buffer.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(1,1,1)));
  const material:Surface=surface??(textured?(type==='box'?'paper':'paint'):color===silver?'metal':type==='box'?'paper':color==='#704830'||color==='#67412d'?'wood':color===dark&&g.type==='CylinderGeometry'?'rubber':color===dark||color==='#15292b'?'plastic':'paint');
  const profiles:Record<Surface,XYZ>={metal:[.35,.45,0],paper:[.97,0,0],wood:[.86,0,0],paint:[.72,.03,0],plastic:[.82,0,0],rubber:[.98,0,0],glass:[.16,.04,.14],cloth:[.99,0,0]};
  const profile=new Float32Array(buffer.getAttribute('position').count*3);
  for(let i=0;i<profile.length;i+=3)profile.set(profiles[material],i);
  buffer.setAttribute('propSurface',new THREE.BufferAttribute(profile,3));
  const rgb=new THREE.Color(color),count=buffer.getAttribute('position').count,array=new Float32Array(count*3);
  const positionAttribute=buffer.getAttribute('position'),normal=buffer.getAttribute('normal');
  buffer.computeBoundingBox();const bounds=buffer.boundingBox!;
  for(let i=0;i<count;i++){
   const height=(positionAttribute.getY(i)-bounds.min.y)/Math.max(.001,bounds.max.y-bounds.min.y);
   // Fixed local key from above / front-left; undersides and rear faces stay in ambient shade.
   const directional=.77+.19*Math.max(0,normal.getY(i))+.10*Math.max(0,normal.getZ(i))-.10*Math.max(0,normal.getX(i))-.10*Math.max(0,-normal.getY(i));
   const shade=textured?1:Math.min(1,directional*(.87+.13*height));
   array[i*3]=rgb.r*shade;array[i*3+1]=rgb.g*shade;array[i*3+2]=rgb.b*shade;
  }
  buffer.setAttribute('color',new THREE.BufferAttribute(array,3));
  if(!textured){
   const patches={metal:[768,512,256,256],paper:[512,768,256,256],wood:[768,768,128,128],paint:[896,768,128,128],plastic:[768,896,128,128],rubber:[896,896,128,128]};
   const [x,y,w,h]=patches[material==='cloth'?'rubber':material==='glass'?'plastic':material],uv=buffer.getAttribute('uv');
   let minU=Infinity,maxU=-Infinity,minV=Infinity,maxV=-Infinity;
   for(let i=0;i<uv.count;i++){minU=Math.min(minU,uv.getX(i));maxU=Math.max(maxU,uv.getX(i));minV=Math.min(minV,uv.getY(i));maxV=Math.max(maxV,uv.getY(i));}
   for(let i=0;i<uv.count;i++)uv.setXY(i,(x+2+(uv.getX(i)-minU)/Math.max(.001,maxU-minU)*(w-4))/1024,1-(y+h-2-(uv.getY(i)-minV)/Math.max(.001,maxV-minV)*(h-4))/1024);
  }
  parts.push(buffer);
 }
 const box=(w:number,h:number,d:number,color:string,p:XYZ,r:XYZ=[0,0,0],surface?:Surface)=>add(new THREE.BoxGeometry(w,h,d),color,p,r,false,surface);
 const cylinder=(radius:number,length:number,color:string,p:XYZ,r:XYZ=[Math.PI/2,0,0],sides=12,surface?:Surface)=>add(new THREE.CylinderGeometry(radius,radius,length,sides),color,p,r,false,surface);
 function panel(w:number,h:number,tile:number,p:XYZ,r:XYZ=[0,0,0],crop=[0,0,1,1],surface:Surface=tile===0?'glass':type==='box'?'paper':'paint'){
  const curved=tile===0&&index<5;
  const g=new THREE.PlaneGeometry(w,h,curved?12:1,curved?8:1),uv=g.getAttribute('uv');
  for(let n=0;n<uv.count;n++)uv.setXY(n,(tile%2)*.5+(crop[0]+uv.getX(n)*crop[2])*.5,(tile<2?.5:0)+(crop[1]+uv.getY(n)*crop[3])*.5);
  if(curved){const pos=g.getAttribute('position');for(let n=0;n<pos.count;n++)pos.setZ(n,.025*(1-(pos.getX(n)/(w/2))**2)*(1-(pos.getY(n)/(h/2))**2));g.computeVertexNormals();}
  // The curved tube sits in front of the solid bezel cap, including its bevel.
  if(type==='screen'&&tile===0)p=[p[0],p[1],p[2]+.028];
  add(g,'#ffffff',p,r,true,surface);
 }
 function rounded(w:number,h:number,d:number,radius:number,color:string,p:XYZ,surface?:Surface){
  const s=new THREE.Shape(),x=-w/2,y=-h/2,r=radius;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  add(new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.035,bevelThickness:.035,curveSegments:4}),color,p,[0,0,0],false,surface);
 }
 function rod(from:XYZ,to:XYZ,r:number,color:string){const start=new THREE.Vector3(...from),end=new THREE.Vector3(...to),v=end.sub(start);const g=new THREE.CylinderGeometry(r,r,v.length(),8);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize()));add(g,color,start.add(v.multiplyScalar(.5)).toArray() as XYZ);}
 if(type==='screen'){
  // A compact, wall-bolted appliance, not a scaled-up UI plaque.
  box(.68,.64,.045,'#4c5051',[0,-.06,.025],[0,0,0],'metal');
  for(const x of [-.31,.31]){
   box(.07,.74,.13,dark,[x,-.07,.095],[0,0,0],'metal');
   cylinder(.028,.02,silver,[x,-.42,.17],undefined,8);
  }
  if(index===0){
   rounded(1.78,1.18,.29,.14,'#563c31',[0,0,.10],'plastic');
   rounded(1.67,1.08,.045,.10,'#e6d9b7',[0,0,.398],'paint');
   rounded(1.27,.93,.025,.13,'#6d665b',[-.16,.04,.448],'metal');
   panel(1.12,.78,0,[-.16,.04,.49]);
   for(let n=0;n<2;n++){cylinder(.076,.06,'#46362b',[.67,.26-n*.30,.49],undefined,16,'rubber');cylinder(.052,.065,silver,[.67,.26-n*.30,.50],undefined,12);}
   box(.25,.21,.015,'#4f483c',[.65,-.32,.46],[0,0,0],'cloth');
   for(let n=0;n<6;n++)box(.22,.009,.008,'#aa9a78',[.65,-.40+n*.03,.473]);
  }else if(index===1){
   rounded(1.70,1.25,.29,.47,'#d9d7c1',[0,0,.10],'paint');
   rounded(1.51,1.09,.035,.35,'#b54e2b',[0,0,.405],'paint');
   rounded(1.28,.88,.025,.26,'#3b4241',[0,.04,.453],'plastic');
   panel(1.10,.70,0,[0,.05,.497]);
   for(const x of [-.43,.43])cylinder(.055,.052,x<0?'#35484c':'#a44328',[x,-.44,.46],undefined,12,'rubber');
   box(.35,.024,.015,silver,[0,-.45,.47]);
  }else if(index===2){
   rounded(1.94,1.20,.30,.035,'#704830',[0,0,.10],'wood');
   rounded(1.79,1.07,.035,.025,'#40372f',[0,0,.415],'plastic');
   rounded(1.31,.95,.025,.09,'#827560',[-.20,.025,.46],'metal');
   panel(1.15,.79,0,[-.20,.025,.502]);
   box(.32,.75,.025,'#524532',[.66,.10,.456],[0,0,0],'cloth');
   for(let n=0;n<9;n++)box(.29,.008,.008,'#9b8967',[.66,-.22+n*.075,.477]);
   for(const x of [.53,.79])cylinder(.058,.055,silver,[x,-.40,.48],undefined,16);
  }else if(index===3){
   rounded(1.67,1.25,.30,.045,'#303535',[0,0,.10],'plastic');
   rounded(1.49,1.10,.035,.04,'#171d20',[0,.025,.415],'plastic');
   panel(1.29,.85,0,[0,.08,.467]);
   box(1.34,.14,.025,'#353b3b',[0,-.49,.455]);
   for(let n=0;n<5;n++)box(.08,.028,.022,n===4?a:'#6a7474',[-.43+n*.17,-.49,.48]);
   box(.08,.012,.012,b,[.55,-.49,.482]);
   box(.95,.026,.045,dark,[0,.69,.23]);for(const x of [-.46,.46])box(.04,.10,.045,dark,[x,.65,.23]);
  }else if(index===4){
   rounded(1.65,1.25,.28,.035,'#727a77',[0,0,.10],'paint');
   rounded(1.48,1.07,.035,.025,'#282e30',[0,.035,.40],'plastic');
   panel(1.29,.86,0,[0,.10,.453]);
   for(let n=0;n<5;n++)cylinder(.027,.024,n===0?a:'#818b86',[-.45+n*.17,-.49,.448],undefined,10);
   for(const x of [-.79,.79]){box(.045,.92,.09,dark,[x,0,.45],[0,0,0],'rubber');box(.11,.045,.08,dark,[x,-.46,.42]);}
   box(.09,.018,.018,'#96af6e',[.56,-.49,.45]);
  }else{
   rounded(1.96,1.23,.12,.045,'#b9cbd0',[0,0,.15],'plastic');
   rounded(1.78,1.06,.025,.025,silver,[0,.035,.29],'metal');
   panel(1.61,.89,0,[0,.035,.342]);
   for(const x of [-.96,.96])box(.035,1.18,.035,'#d6e6e7',[x,0,.29],[0,0,0],'glass');
   box(.40,.026,.022,'#aa7c94',[0,-.55,.32]);cylinder(.024,.018,'#b9d0b8',[.76,-.55,.325],undefined,12);
  }
  // Small physical fixings, case seams and one cable ending at the wall grommet.
  if(index>=2){const face=[0,0,.491,.491,.476,.356][index],x=index===5?.86:index===2?.82:.70;
   for(const side of [-x,x])for(const y of [-.48,.48])cylinder(.016,.012,'#727877',[side,y,face],undefined,8);
  }
  for(let n=0;n<5;n++)box(.016,.006,.10,dark,[-.23+n*.10,[.627,.662,.637,.662,.662,.652][index],.22]);
  rod([.29,-.49,.11],[.29,-.72,.07],.011,dark);rod([.29,-.72,.07],[.12,-.84,.035],.011,dark);cylinder(.028,.022,dark,[.12,-.84,.035],undefined,10);
 }else if(type==='box'){
  // Small wall modules: concealed mounting plate + physical standoffs, no floor structure.
  box(.56,.25,.026,'#4c5051',[0,0,-.025],[0,0,0],'metal');
  for(const x of [-.20,.20])box(.045,.10,.10,dark,[x,0,.025],[0,0,0],'metal');
  function receipt(y:number,z:number,folds=3){
   for(let n=0;n<folds;n++){
    // Enlarge the printed paper 30%, keeping its top edge inside the slot.
    const py=y-.016-n*.130,pz=z+n*.017,angle=[-.10,-.23,.08][n];
    box(.215,.138,.004,'#e8ddc5',[0,py,pz],[angle,0,0],'paper');
    panel(.205,.130,3,[0,py,pz+.004],[angle,0,0],[0,.5,.5,.5]);
    box(.202,.002,.005,'#ad9c7f',[0,py-.059,pz+.004]);
   }
  }
  function slips(z:number){
   for(let n=0;n<3;n++){
    const x=(n-1)*.145,y=-.204-n*.012,angle=(n-1)*.055;
    box(.181,.293,.004,'#eee1c6',[x,y,z+n*.008],[-.10,0,angle],'paper');
    panel(.175,.283,3,[x,y,z+n*.008+.004],[-.10,0,angle],[0,.5,.5,.5]);
   }
  }
  if(index===0){
   rounded(.72,.31,.20,.075,'#563c31',[0,0,.055],'plastic');
   rounded(.68,.26,.020,.055,'#e6d9b7',[0,0,.270],'paint');
   panel(.43,.105,1,[-.045,.052,.331]);
   box(.32,.027,.025,dark,[0,-.067,.337],[0,0,0],'rubber');
   box(.35,.013,.025,silver,[0,-.088,.345],[0,0,0],'metal');
   cylinder(.030,.035,'#46362b',[.29,.045,.335],undefined,12,'rubber');
   for(const x of [-.29,.29])cylinder(.010,.012,silver,[x,-.10,.331],undefined,8);
   receipt(-.125,.346);
  }else if(index===1){
   rounded(.70,.36,.19,.15,'#d9d7c1',[0,0,.055],'paint');
   rounded(.62,.285,.020,.105,'#b54e2b',[0,0,.255],'paint');
   panel(.46,.105,1,[0,.047,.318]);
   box(.29,.026,.026,'#253737',[0,-.075,.331],[0,0,0],'rubber');
   for(const x of [-.25,.25])cylinder(.021,.026,x<0?'#35484c':'#a44328',[x,.018,.323],undefined,12,'rubber');
   receipt(-.127,.344);
  }else if(index===2){
   rounded(.78,.30,.20,.025,'#704830',[0,0,.055],'wood');
   box(.73,.25,.025,'#40372f',[0,0,.290],[0,0,0],'plastic');
   panel(.47,.10,1,[-.055,.050,.309]);
   box(.48,.030,.023,dark,[0,-.058,.316],[0,0,0],'rubber');
   box(.50,.013,.026,'#a18f69',[0,-.081,.330],[0,0,0],'metal');
   for(const x of [-.33,.33])cylinder(.010,.014,silver,[x,.04,.311],undefined,8);
   slips(.343);
  }else if(index===3){
   rounded(.69,.33,.22,.025,'#303535',[0,0,.055],'plastic');
   box(.65,.27,.022,'#171d20',[0,0,.296],[0,0,0],'plastic');
   panel(.45,.11,1,[-.030,.040,.316]);
   box(.31,.030,.025,'#0e1719',[0,-.083,.323],[0,0,0],'rubber');
   cylinder(.018,.31,dark,[0,-.087,.335],[0,0,Math.PI/2],12,'rubber');
   cylinder(.022,.020,a,[.25,.035,.327],undefined,12,'plastic');
   box(.026,.006,.009,b,[.25,-.012,.330]);
   for(let n=0;n<3;n++)box(.006,.012,.055,dark,[.382,-.04+n*.04,.17]);
   receipt(-.136,.347);
  }else if(index===4){
   rounded(.70,.30,.20,.018,'#727a77',[0,0,.055],'paint');
   for(const x of [-.382,.382])box(.035,.32,.20,dark,[x,0,.155],[0,0,0],'rubber');
   panel(.48,.10,1,[-.030,.046,.300]);
   box(.44,.028,.025,dark,[0,-.064,.311],[0,0,0],'rubber');
   box(.46,.012,.030,silver,[0,-.086,.325],[0,0,0],'metal');
   cylinder(.019,.018,'#a63b40',[.28,.041,.313],undefined,10,'plastic');
   slips(.337);
  }else{
   rounded(.82,.28,.18,.035,'#b9cbd0',[0,0,.055],'plastic');
   rounded(.76,.23,.020,.022,silver,[0,0,.240],'metal');
   panel(.54,.095,1,[-.037,.038,.301]);
   for(const x of [-.405,.405])box(.018,.26,.030,'#d6e6e7',[x,0,.255],[0,0,0],'glass');
   box(.31,.024,.025,'#1b2b34',[0,-.074,.312],[0,0,0],'rubber');
   cylinder(.020,.020,'#aa7c94',[.30,.027,.310],undefined,12,'plastic');
   receipt(-.128,.335,2);
  }
 }
 const merged=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());
 if(!merged)throw Error('Unable to merge arcade prop');
 if(type==='box'){
  merged.computeBoundingBox();const bounds=merged.boundingBox!,rear=bounds.min.z;
  merged.translate(-(bounds.min.x+bounds.max.x)/2,0,0);
  // Keep the wall mounting fixed while halving casing, controls and paper depth together.
  merged.scale(1,1,.5);
  merged.translate(0,0,rear*.5);
 }
 if(type==='screen'&&index!==5){
  // Cyber 00's frontmost glass is at z=.37. Keep the rear mount fixed and
  // compress every physical part together to match that exact protrusion.
  merged.computeBoundingBox();
  const bounds=merged.boundingBox!,rear=bounds.min.z;
  const depthScale=(.37-rear)/(bounds.max.z-rear);
  merged.scale(1,1,depthScale);
  merged.translate(0,0,rear*(1-depthScale));
 }
 merged.computeBoundingSphere();
 return merged;
}
