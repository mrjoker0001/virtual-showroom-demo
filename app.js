import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const products=[
 {name:'The Form Overcoat',category:'WOMENSWEAR / OUTERWEAR',ref:'AT-001',price:'PKR 24,500',desc:'A tailored longline silhouette in a warm stone finish.',color:0x89836f,swatch:'linear-gradient(120deg,#827c68,#b3a58d 48%,#4c5042)'},
 {name:'The Evening Dress',category:'WOMENSWEAR / DRESSES',ref:'AT-002',price:'PKR 18,900',desc:'A fluid evening shape with a refined, sculpted waist.',color:0x6e3945,swatch:'linear-gradient(120deg,#42242c,#a66e78 55%,#342027)'},
 {name:'The Modern Suit',category:'MENSWEAR / TAILORING',ref:'AT-003',price:'PKR 29,800',desc:'A clean contemporary suit made for a confident entrance.',color:0x343d43,swatch:'linear-gradient(120deg,#202a30,#68727a 55%,#30383c)'},
 {name:'The Junior Set',category:'KIDS / EVERYDAY',ref:'AT-004',price:'PKR 8,200',desc:'A playful, comfortable two-piece look for little explorers.',color:0x9a9b83,swatch:'linear-gradient(120deg,#777d60,#c4c49c 55%,#555c45)'}
];
let active=0,productSpin=false;
const $=id=>document.getElementById(id);
function renderProduct(){
 const p=products[active];
 $('category').textContent=p.category;$('product-name').innerHTML=p.name.replace(' ','<br>');
 $('product-description').textContent=p.desc;$('product-ref').textContent=p.ref;$('product-price').textContent=p.price;
 $('swatch').style.background=p.swatch;$('look-number').textContent=String(active+1).padStart(2,'0');
 $('enquire').href='https://wa.me/?text='+encodeURIComponent('Hello, I am interested in '+p.name+' ('+p.ref+'). Please share more details.');
 if(typeof dressMannequin==='function')dressMannequin(active);
}
const host=$('scene');
let scene,camera,renderer,raycaster,mouse,boutiqueMannequin,realMannequin=null,theta=0,phi=1.24,radius=7.8,dragging=false,draggingMannequin=false,downX=0,downY=0,lastX=0,lastY=0,mannequinCloth,railItems=[];
let walkMode=false,walkYaw=0,walkPitch=0,walkPosition=new THREE.Vector3(0,1.65,5.1),walkKeys={};
const gltfLoader=new GLTFLoader();
function wovenFabricTexture(seed){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#f0eee8';ctx.fillRect(0,0,256,256);
 for(let i=0;i<256;i+=3){ctx.strokeStyle=i%2?'rgba(92,79,62,.075)':'rgba(255,255,255,.42)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,256);ctx.stroke();ctx.strokeStyle='rgba(105,91,72,.055)';ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(256,i);ctx.stroke()}
 for(let i=0;i<520;i++){const x=(i*73+seed*41)%256,y=(i*137+seed*19)%256;ctx.fillStyle=i%3?'rgba(255,255,255,.22)':'rgba(91,79,64,.08)';ctx.fillRect(x,y,1,1)}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(1.35,1.35);texture.anisotropy=4;return texture;
}
function wovenBumpTexture(seed){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#808080';ctx.fillRect(0,0,256,256);
 for(let i=0;i<256;i+=3){
  const shade= i%2 ? 119 : 139;
  ctx.strokeStyle='rgb('+shade+','+shade+','+shade+')';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,256);ctx.stroke();
  const cross=i%3===0?136:122;
  ctx.strokeStyle='rgb('+cross+','+cross+','+cross+')';
  ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(256,i);ctx.stroke();
 }
 for(let i=0;i<420;i++){
  const x=(i*73+seed*41)%256,y=(i*137+seed*19)%256,shade=i%2?145:112;
  ctx.fillStyle='rgb('+shade+','+shade+','+shade+')';ctx.fillRect(x,y,1,1);
 }
 const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.repeat.set(1.35,1.35);texture.anisotropy=4;return texture;
}
const garmentColors=products.map((p,i)=>{
 const weave=wovenFabricTexture(i+1),relief=wovenBumpTexture(i+1);
 // A slightly finer weave reads as textile at close inspection without looking grainy.
 weave.repeat.set(1.9,1.9);relief.repeat.set(1.9,1.9);
 return new THREE.MeshPhysicalMaterial({
  color:p.color,map:weave,bumpMap:relief,bumpScale:.01,
  roughness:.94,metalness:0,clearcoat:.025,clearcoatRoughness:.96,
  sheen:.16,sheenRoughness:.94,sheenColor:new THREE.Color(p.color),
  side:THREE.DoubleSide
 });
});
function marbleFloorTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const ctx=canvas.getContext('2d');
 const base=ctx.createLinearGradient(0,0,1024,1024);base.addColorStop(0,'#e9e1d4');base.addColorStop(.48,'#d8cdbd');base.addColorStop(1,'#eee7dc');
 ctx.fillStyle=base;ctx.fillRect(0,0,1024,1024);
 for(let i=0;i<19;i++){
  const x=(i*173+67)%1024,y=(i*257+113)%1024;
  ctx.beginPath();ctx.moveTo(x-180,y-90);ctx.bezierCurveTo(x-70,y-35,x+40,y+55,x+210,y+135);ctx.bezierCurveTo(x+255,y+155,x+285,y+175,x+330,y+165);
  ctx.strokeStyle=i%3===0?'rgba(153,132,105,.16)':'rgba(255,255,255,.42)';ctx.lineWidth=i%4===0?5:2.2;ctx.stroke();
  ctx.beginPath();ctx.moveTo(x-85,y-46);ctx.quadraticCurveTo(x+5,y+12,x+92,y+80);ctx.strokeStyle='rgba(164,145,120,.10)';ctx.lineWidth=1.4;ctx.stroke();
 }
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(2.1,1.8);tex.anisotropy=8;return tex;
}

function mat(color,roughness=.75,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
function addBox(parent,w,h,d,material,pos){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function garmentShape(material,kind=0,withHanger=true){
 const g=new THREE.Group();
 const shape=new THREE.Shape();
 if(kind===1){
  // Fluid evening-dress outline: narrow bodice, gathered waist and a softly opening skirt.
  shape.moveTo(-.31,.73);shape.quadraticCurveTo(-.37,.62,-.29,.43);
  shape.quadraticCurveTo(-.25,.27,-.19,.12);shape.quadraticCurveTo(-.23,-.25,-.31,-.68);
  shape.quadraticCurveTo(0,-.83,.31,-.68);shape.quadraticCurveTo(.23,-.25,.19,.12);
  shape.quadraticCurveTo(.25,.27,.29,.43);shape.quadraticCurveTo(.37,.62,.31,.73);
  shape.quadraticCurveTo(.16,.67,0,.55);shape.quadraticCurveTo(-.16,.67,-.31,.73);shape.closePath();
 }else{
  // Rounded shoulder slope, shaped armholes, a gentle waist and a softly weighted hem.
  const shoulder=kind===2?.37:.38,waist=kind===2?.255:.245,hem=kind===2?.255:.245;
  const hemY=kind===2?-.65:-.72;
  shape.moveTo(-shoulder,.70);
  shape.quadraticCurveTo(-.29,.68,-.16,.59);
  shape.quadraticCurveTo(-.055,.51,0,.51);
  shape.quadraticCurveTo(.055,.51,.16,.59);
  shape.quadraticCurveTo(.29,.68,shoulder,.70);
  shape.quadraticCurveTo(.34,.42,.285,.22);
  shape.quadraticCurveTo(.265,.06,waist,.015);
  shape.quadraticCurveTo(.255,-.24,hem,-.43);
  shape.quadraticCurveTo(hem+.012,hemY-.035,0,hemY);
  shape.quadraticCurveTo(-hem-.012,hemY-.035,-hem,-.43);
  shape.quadraticCurveTo(-.255,-.24,-waist,.015);
  shape.quadraticCurveTo(-.265,.06,-.285,.22);
  shape.quadraticCurveTo(-.34,.42,-shoulder,.70);
  shape.closePath();
 }
 const panelGeometry=new THREE.ExtrudeGeometry(shape,{depth:.038,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.009,bevelThickness:.008,curveSegments:24});
 // Gently bow the front panel outward and let the lower fabric fall in a soft vertical wave.
 // This adds real geometric volume rather than relying on painted highlights alone.
 const panelPositions=panelGeometry.attributes.position;
 for(let i=0;i<panelPositions.count;i++){
  const x=panelPositions.getX(i),y=panelPositions.getY(i),z=panelPositions.getZ(i);
  const width=kind===1?.36:.4;
  const across=Math.max(0,1-Math.pow(x/width,2));
  const fullness=.105*across;
  const drape=.012*Math.sin((y+.78)*7.5+Math.abs(x)*3)*across;
  panelPositions.setZ(i,z+fullness+drape);
 }
 panelPositions.needsUpdate=true;panelGeometry.computeVertexNormals();
 const mesh=new THREE.Mesh(panelGeometry,material);mesh.position.z=-.035;g.add(mesh);
 // A subdivided cloth face creates continuous rounded fullness and vertical hanging folds.
 // Unlike a single extruded board, this surface changes shape gradually from shoulder to hem.
 const clothRows=24,clothCols=18,clothPositions=[],clothUvs=[],clothIndices=[];
 const clothTop=.69,clothBottom=kind===1?-.77:kind===2?-.69:-.76;
 const widthAt=t=>{
  if(kind===1)return .245+.075*t+.018*Math.sin(t*Math.PI);
  const shoulder=.34,waist=kind===2?.235:.225,hem=kind===2?.245:.245;
  if(t<.32)return shoulder-(shoulder-waist)*(t/.32);
  return waist+(hem-waist)*((t-.32)/.68);
 };
 for(let row=0;row<=clothRows;row++){
  const t=row/clothRows,y=clothTop+(clothBottom-clothTop)*t,w=widthAt(t);
  for(let col=0;col<=clothCols;col++){
   const u=col/clothCols,x=(u*2-1)*w;
   const edgeFade=Math.sin(u*Math.PI);
   const chestFullness=.082*edgeFade;
   const softPleats=(.009*Math.sin(u*Math.PI*7+t*2.2)+.005*Math.sin(u*Math.PI*11-t*1.6))*edgeFade;
   const hemRipple=t>.72?.009*Math.sin(u*Math.PI*6+t*5)*((t-.72)/.28):0;
   clothPositions.push(x,y,.045+chestFullness+softPleats+hemRipple);
   clothUvs.push(u,t);
  }
 }
 for(let row=0;row<clothRows;row++)for(let col=0;col<clothCols;col++){
  const a=row*(clothCols+1)+col,b=a+1,c=a+clothCols+1,d=c+1;
  clothIndices.push(a,c,b,b,c,d);
 }
 const clothGeometry=new THREE.BufferGeometry();
 clothGeometry.setAttribute('position',new THREE.Float32BufferAttribute(clothPositions,3));
 clothGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(clothUvs,2));
 clothGeometry.setIndex(clothIndices);clothGeometry.computeVertexNormals();
 const clothFaceMaterial=material.clone();clothFaceMaterial.side=THREE.DoubleSide;const clothFace=new THREE.Mesh(clothGeometry,clothFaceMaterial);clothFace.castShadow=true;clothFace.receiveShadow=true;clothFace.userData.hangingCloth=true;clothFace.userData.basePositions=new Float32Array(clothPositions);clothFace.userData.rows=clothRows;clothFace.userData.cols=clothCols;g.add(clothFace);
 // Curved side gussets connect the front and back faces, giving the garment a readable side profile.
 // The softly convex cross-section adds real thickness instead of a paper-thin extruded silhouette.
 const gussetMaterial=material;
 const hemSide=kind===1?.205:kind===2?.245:.245;
 const sideWidthAtY=y=>{
  const t=Math.max(0,Math.min(1,(.58-y)/1.28));
  return kind===1?.285-(.285-hemSide)*t:kind===2?.31-(.31-hemSide)*t:.32-(.32-hemSide)*t;
 };
 for(const side of [-1,1]){
  const rows=[.58,.3,.02,-.28,-.56,kind===1?-.735:kind===2?-.665:-.735];
  const cols=5,positions=[],indices=[],uvs=[];
  rows.forEach((y,row)=>{
   const edge=sideWidthAtY(y);
   for(let col=0;col<cols;col++){
    const u=col/(cols-1);
    const z=.072-u*.132;
    const bulge=Math.sin(u*Math.PI)*.018;
    positions.push(side*(edge+bulge),y+.008*Math.sin(u*Math.PI+row*.45),z);
    uvs.push(u,row/(rows.length-1));
   }
  });
  for(let row=0;row<rows.length-1;row++){
   for(let col=0;col<cols-1;col++){
    const a=row*cols+col,b=a+1,c=a+cols,d=c+1;
    if(side===1)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
   }
  }
  const gussetGeometry=new THREE.BufferGeometry();
  gussetGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  gussetGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  gussetGeometry.setIndex(indices);gussetGeometry.computeVertexNormals();
  const gusset=new THREE.Mesh(gussetGeometry,gussetMaterial);gusset.castShadow=true;gusset.receiveShadow=true;g.add(gusset);
  // Fine piping traces the side edge and catches the warm boutique light.
  const edgeCurve=new THREE.CatmullRomCurve3(rows.map(y=>new THREE.Vector3(side*sideWidthAtY(y),y,.075)));
  const edgePiping=new THREE.Mesh(new THREE.TubeGeometry(edgeCurve,28,.0045,5,false),new THREE.MeshStandardMaterial({color:0xe6d9c5,roughness:.95,transparent:true,opacity:.28}));
  edgePiping.castShadow=false;g.add(edgePiping);
 }
 // Reverse-side tailoring: subtle seams remain visible when the visitor walks around the rail.
 const backThread=new THREE.MeshStandardMaterial({color:0x746653,roughness:1,transparent:true,opacity:.34});
 const backSeam=(points,radius=.0045)=>{
  const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
  const line=new THREE.Mesh(new THREE.TubeGeometry(curve,22,radius,5,false),backThread);
  line.castShadow=false;g.add(line);
 };
 const backZ=-.047;
 backSeam([[-.29,.61,backZ],[-.16,.55,backZ],[0,.53,backZ],[.16,.55,backZ],[.29,.61,backZ]],.005);
 backSeam([[0,.51,backZ],[0,.2,backZ],[0,-.18,backZ],[0,-.48,backZ]],.004);
 for(const side of [-1,1]){
  backSeam([[side*.31,.58,backZ],[side*.27,.22,backZ],[side*.235,-.22,backZ],[side*.21,-.68,backZ]],.004);
 }
 const backHem=kind===1?-.735:kind===2?-.665:-.735;
 backSeam([[-.22,backHem,backZ],[-.11,backHem-.012,backZ],[0,backHem-.016,backZ],[.11,backHem-.012,backZ],[.22,backHem,backZ]],.005);
 if(kind===0||kind===2){
  backSeam([[-.22,-.09,backZ],[-.1,-.105,backZ],[0,-.11,backZ],[.1,-.105,backZ],[.22,-.09,backZ]],.004);
 }
 // A softly shaped rear cloth panel gives the reverse view its own volume and drape.
 // Keep the detail low-contrast so it reads as fabric under warm showroom lighting.
 const rearPositions=[],rearIndices=[],rearUvs=[];
 const rearRows=[.58,.34,.08,-.2,-.48,kind===1?-.735:kind===2?-.665:-.735];
 const rearCols=9;
 rearRows.forEach((y,row)=>{
  const half=kind===1?.29:kind===2?.31:.32;
  for(let col=0;col<rearCols;col++){
   const u=col/(rearCols-1),x=(u*2-1)*half;
   const fullness=Math.sin(u*Math.PI)*.035;
   const verticalWave=.012*Math.sin((y+.7)*8+u*9)*Math.sin(u*Math.PI);
   rearPositions.push(x,y+verticalWave,-.054-fullness);
   rearUvs.push(u,row/(rearRows.length-1));
  }
 });
 for(let row=0;row<rearRows.length-1;row++){
  for(let col=0;col<rearCols-1;col++){
   const a=row*rearCols+col,b=a+1,c=a+rearCols,d=c+1;
   rearIndices.push(a,b,c,b,d,c);
  }
 }
 const rearGeometry=new THREE.BufferGeometry();
 rearGeometry.setAttribute('position',new THREE.Float32BufferAttribute(rearPositions,3));
 rearGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(rearUvs,2));
 rearGeometry.setIndex(rearIndices);rearGeometry.computeVertexNormals();
 const rearMaterial=material.clone();rearMaterial.side=THREE.DoubleSide;
 const rearPanel=new THREE.Mesh(rearGeometry,rearMaterial);rearPanel.castShadow=true;rearPanel.receiveShadow=true;rearPanel.userData.hangingRear=true;rearPanel.userData.basePositions=new Float32Array(rearPositions);rearPanel.userData.rows=rearRows.length-1;rearPanel.userData.cols=rearCols-1;g.add(rearPanel);
 // Rear drape folds follow gravity from the shoulder and gather gently toward the hem.
 const rearFoldMaterial=new THREE.MeshStandardMaterial({color:0xf0e6d8,roughness:1,transparent:true,opacity:.17});
 for(const side of [-1,0,1]){
  const x=side*(kind===1?.13:.16);
  const rearCurve=new THREE.CatmullRomCurve3([
   new THREE.Vector3(x*.82,.48,-.085),
   new THREE.Vector3(x,.16,-.09),
   new THREE.Vector3(x*.92,-.2,-.09),
   new THREE.Vector3(x*1.12,kind===1?-.52:-.5,-.083)
  ]);
  const rearFold=new THREE.Mesh(new THREE.TubeGeometry(rearCurve,20,.0045,5,false),rearFoldMaterial);
  rearFold.castShadow=false;g.add(rearFold);
 }
 // Back shaping differs by garment: darts for dresses, a shaped yoke and centre vent for tailoring.
 if(kind===1){
  for(const side of [-1,1]){
   backSeam([[side*.19,.34,-.086],[side*.145,.12,-.091],[side*.13,-.12,-.092],[side*.18,-.38,-.087]],.0035);
   backSeam([[side*.12,.13,-.091],[side*.15,.1,-.092],[side*.18,.13,-.09]],.003);
  }
  // A restrained waist seam gives the dress back a fitted bodice-to-skirt transition.
  backSeam([[-.18,.08,-.091],[-.09,.055,-.094],[0,.05,-.095],[.09,.055,-.094],[.18,.08,-.091]],.004);
 }else{
  // Subtle paired back darts taper into the waist instead of running as rigid straight lines.
  for(const side of [-1,1]){
   backSeam([[side*.205,.35,-.087],[side*.17,.12,-.093],[side*.145,-.12,-.094],[side*.19,-.34,-.089]],.0036);
  }
  if(kind===0||kind===2){
   // Tailored centre-back vent: two short edges leave the lower hem free to move.
   backSeam([[-.012,-.43,-.09],[-.014,-.56,-.091],[-.022,-.665,-.086]],.0038);
   backSeam([[.012,-.43,-.09],[.014,-.56,-.091],[.022,-.665,-.086]],.0038);
  }
 }
 // Tailored details: folded collar, front placket, fine buttons and stitched seams.
 const detailMat=mat(0xe6d7bd,.7),buttonMat=mat(0xd5c4a2,.32,.25);
 // Each garment gets its own neckline construction instead of one generic collar.
 const addCollarLeaf=(points,z=.064)=>{
  const s=new THREE.Shape();s.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)s.lineTo(points[i][0],points[i][1]);
  s.closePath();const leaf=new THREE.Mesh(new THREE.ShapeGeometry(s,18),detailMat);
  leaf.position.z=z;g.add(leaf);return leaf;
 };
 const addNeckCurve=(points,radius=.009)=>{
  const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
  const edge=new THREE.Mesh(new THREE.TubeGeometry(curve,24,radius,7,false),detailMat);g.add(edge);
 };
 if(kind===1){
  // Evening dress: a softly dipped, double-finished neckline; no shirt collar.
  addNeckCurve([[-.245,.715,.061],[-.17,.655,.073],[-.08,.625,.079],[0,.615,.081],[.08,.625,.079],[.17,.655,.073],[.245,.715,.061]],.009);
  addNeckCurve([[-.225,.733,.059],[-.15,.68,.069],[0,.645,.075],[.15,.68,.069],[.225,.733,.059]],.0045);
 }else if(kind===0){
  // Outerwear: a raised collar stand with two long, softly pointed collar leaves.
  const stand=new THREE.Mesh(new THREE.BoxGeometry(.235,.055,.025),detailMat);stand.position.set(0,.704,.058);g.add(stand);
  addCollarLeaf([[-.015,.72],[-.145,.79],[-.115,.655],[-.025,.585]],.075);
  addCollarLeaf([[.015,.72],[.145,.79],[.115,.655],[.025,.585]],.075);
 }else if(kind===2){
  // Tailored suit: compact shirt collar peeking neatly above the lapels.
  const stand=new THREE.Mesh(new THREE.BoxGeometry(.19,.042,.022),detailMat);stand.position.set(0,.713,.057);g.add(stand);
  addCollarLeaf([[-.012,.73],[-.105,.785],[-.09,.685],[-.018,.645]],.072);
  addCollarLeaf([[.012,.73],[.105,.785],[.09,.685],[.018,.645]],.072);
 }else{
  // Junior jacket: a rounded, smaller collar with a softer profile.
  const soft=new THREE.Shape();soft.moveTo(-.13,.72);soft.quadraticCurveTo(-.105,.79,-.035,.755);
  soft.quadraticCurveTo(0,.735,.035,.755);soft.quadraticCurveTo(.105,.79,.13,.72);
  soft.quadraticCurveTo(.08,.665,0,.68);soft.quadraticCurveTo(-.08,.665,-.13,.72);soft.closePath();
  const childCollar=new THREE.Mesh(new THREE.ShapeGeometry(soft,24),detailMat);childCollar.position.z=.067;g.add(childCollar);
 }
 // Layered lapels give coats and suits a more tailored front silhouette.
 if(kind===0||kind===2){
  const lapelShape=new THREE.Shape();lapelShape.moveTo(0,.66);lapelShape.lineTo(.17,.62);lapelShape.lineTo(.095,.31);lapelShape.lineTo(.015,.43);lapelShape.closePath();
  const lapelMat=mat(0xc9b99f,.82);
  const leftLapel=new THREE.Mesh(new THREE.ShapeGeometry(lapelShape,12),lapelMat);leftLapel.position.set(-.105,0,.061);g.add(leftLapel);
  const rightLapel=leftLapel.clone();rightLapel.scale.x=-1;rightLapel.position.x=.105;g.add(rightLapel);
 }
 if(kind!==1){
  const placket=new THREE.Mesh(new THREE.BoxGeometry(.025,.78,.012),detailMat);placket.position.set(0,.12,.055);g.add(placket);
  for(let y of [.42,.22,.02,-.18,-.38]){
   const button=new THREE.Mesh(new THREE.SphereGeometry(.022,12,10),buttonMat);button.position.set(.045,y,.071);g.add(button);
   const buttonHole=new THREE.Mesh(new THREE.SphereGeometry(.006,6,6),mat(0x5b5144,.9));buttonHole.position.set(.045,y,.091);g.add(buttonHole);
  }
 }
 const seamMat=new THREE.LineBasicMaterial({color:0xe8ddca,transparent:true,opacity:.42});
 const addFold=(points,opacity=.32)=>{const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)));const fold=new THREE.Mesh(new THREE.TubeGeometry(curve,18,.006,5,false),new THREE.MeshStandardMaterial({color:0xf4ead8,roughness:.95,transparent:true,opacity}));g.add(fold)};
 for(const side of [-1,1])addFold([[side*.22,.48,.067],[side*.19,.12,.073],[side*.2,-.28,.073],[side*.18,-.61,.067]],.36);
 if(kind===1){addFold([[-.12,.12,.073],[-.1,-.12,.078],[-.16,-.42,.078],[-.19,-.68,.073]],.28);addFold([[.12,.12,.073],[.1,-.12,.078],[.16,-.42,.078],[.19,-.68,.073]],.28)}
 // Fine shoulder construction and curved hem piping make the hanging silhouette read more like a finished garment.
 addFold([[-.34,.69,.061],[-.19,.63,.069],[0,.56,.072],[.19,.63,.069],[.34,.69,.061]],.48);
 const hemY=kind===1?-.735:kind===2?-.665:-.735;
 addFold([[-.225,hemY,.061],[-.12,hemY-.012,.064],[0,hemY-.018,.065],[.12,hemY-.012,.064],[.225,hemY,.061]],.52);
 // Soft vertical drape lines break up the broad front panel without overpowering its fabric.
 for(const side of [-1,1]){
  addFold([[side*.105,.34,.071],[side*.13,.08,.075],[side*.115,-.2,.075],[side*.14,-.48,.07]],.2);
 }
 // Fine side seams and tension folds add depth to the hanging silhouette.
 for(const side of [-1,1]){
  addFold([[side*.34,.66,.052],[side*.29,.28,.061],[side*.245,-.22,.06],[side*.22,-.69,.052]],.3);
  if(kind!==1){
   addFold([[side*.29,.22,.067],[side*.19,.08,.078],[side*.12,-.04,.078]],.22);
   addFold([[side*.12,-.12,.077],[side*.2,-.25,.075],[side*.24,-.43,.067]],.18);
  }
 }
 if(kind===1){
  // Long, softly curved pleats give the evening skirt a more fluid drape.
  for(const x of [-.16,-.08,0,.08,.16]){
   const spread=x*.34;
   addFold([[x*.72,.16,.074],[x*.82,-.12,.078],[x+spread,-.43,.076],[x+spread*1.25,-.69,.069]],x===0?.34:.24);
  }
  addFold([[-.2,.18,.071],[-.1,.12,.079],[0,.1,.081],[.1,.12,.079],[.2,.18,.071]],.3);
 }else{
  // Gentle diagonal folds gather near the waist and lower side panels.
  addFold([[-.29,.3,.068],[-.2,.18,.076],[-.08,.1,.08]],.2);
  addFold([[.29,.3,.068],[.2,.18,.076],[.08,.1,.08]],.2);
 }
 if(kind===0){
  const beltMat=mat(0x8c755b,.78);
  const belt=new THREE.Mesh(new THREE.BoxGeometry(.47,.045,.018),beltMat);belt.position.set(0,-.08,.078);g.add(belt);
  const buckle=new THREE.Mesh(new THREE.BoxGeometry(.075,.06,.018),buttonMat);buckle.position.set(0,-.08,.091);g.add(buckle);
 }
 const cuffMat=mat(0xd7c9b2,.86);
 if(kind===1){
  // The evening dress uses delicate shoulder straps rather than coat-like sleeves.
  for(const side of [-1,1]){
   const strap=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.22,12),material);
   strap.position.set(side*.205,.66,.075);strap.rotation.z=side*-.12;g.add(strap);
  }
 }else{
  for(const side of [-1,1]){
   // A curved, open-ended sleeve shell: softly tapered rings avoid the hard cylinder look.
   const sleeveRings=12,sleeveSegments=20,sleevePositions=[],sleeveIndices=[];
   for(let ring=0;ring<=sleeveRings;ring++){
    const t=ring/sleeveRings;
    const centerX=side*(.305+.155*t+.012*Math.sin(t*Math.PI));
    const centerY=.505-.48*t;
    const radius=.105-.032*t+.004*Math.sin(t*Math.PI);
    for(let segment=0;segment<=sleeveSegments;segment++){
     const a=segment/sleeveSegments*Math.PI*2;
     const softRipple=.0025*Math.sin(a*3+t*5)*Math.sin(t*Math.PI);
     sleevePositions.push(centerX+Math.cos(a)*(radius+softRipple),centerY+.008*Math.sin(a*2+t*3),.055+Math.sin(a)*(radius*.78+softRipple));
    }
   }
   for(let ring=0;ring<sleeveRings;ring++)for(let segment=0;segment<sleeveSegments;segment++){
    const a=ring*(sleeveSegments+1)+segment,b=a+1,d=a+sleeveSegments+1,e=d+1;
    if(side>0)sleeveIndices.push(a,b,d,b,e,d);else sleeveIndices.push(a,d,b,b,d,e);
   }
   const sleeveGeo=new THREE.BufferGeometry();
   sleeveGeo.setAttribute('position',new THREE.Float32BufferAttribute(sleevePositions,3));
   sleeveGeo.setIndex(sleeveIndices);sleeveGeo.computeVertexNormals();
   const sleeve=new THREE.Mesh(sleeveGeo,material);sleeve.castShadow=true;sleeve.receiveShadow=true;sleeve.userData.hangingSleeve=true;sleeve.userData.basePositions=new Float32Array(sleevePositions);sleeve.userData.rings=sleeveRings;sleeve.userData.segments=sleeveSegments;g.add(sleeve);
   // Sculpted shoulder cap bridges the bodice and sleeve with a softer tailored slope.
   const shoulderCap=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),material);
   shoulderCap.position.set(side*.315,.535,.058);
   shoulderCap.scale.set(.126,.118,.094);g.add(shoulderCap);
   // Armhole seam wraps the shoulder joint and disappears naturally beneath the sleeve.
   const armhole=new THREE.CatmullRomCurve3([
    new THREE.Vector3(side*.205,.575,.105),
    new THREE.Vector3(side*.225,.655,.112),
    new THREE.Vector3(side*.305,.681,.12),
    new THREE.Vector3(side*.385,.625,.119),
    new THREE.Vector3(side*.425,.535,.108),
    new THREE.Vector3(side*.405,.445,.105)
   ]);
   g.add(new THREE.Mesh(new THREE.TubeGeometry(armhole,28,.0042,6,false),seamMat));
   // A second, finer stitch line gives the sleeve head a finished couture edge.
   const sleeveHead=new THREE.CatmullRomCurve3([
    new THREE.Vector3(side*.225,.568,.111),
    new THREE.Vector3(side*.29,.625,.139),
    new THREE.Vector3(side*.365,.59,.137),
    new THREE.Vector3(side*.425,.505,.116)
   ]);
   g.add(new THREE.Mesh(new THREE.TubeGeometry(sleeveHead,24,.0028,5,false),new THREE.MeshStandardMaterial({color:0xf0e5d4,roughness:.98,transparent:true,opacity:.3})));
   // Small tension folds radiate from the underarm, where sleeve fabric meets the side body.
   const underarmFoldMat=new THREE.MeshStandardMaterial({color:0xeee2d0,roughness:.98,transparent:true,opacity:.2});
   for(const fold of [
    [[.285,.405,.104],[.325,.365,.119],[.365,.345,.119]],
    [[.295,.445,.108],[.34,.415,.126],[.385,.405,.119]],
    [[.255,.37,.096],[.295,.33,.113],[.33,.315,.113]]
   ]){
    const points=fold.map(([x,y,z])=>new THREE.Vector3(side*x,y,z));
    const curve=new THREE.CatmullRomCurve3(points);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve,14,.0035,5,false),underarmFoldMat));
   }
   // A narrow inner armhole line completes the seam where the sleeve turns underneath.
   const innerArmhole=new THREE.CatmullRomCurve3([
    new THREE.Vector3(side*.245,.49,.085),
    new THREE.Vector3(side*.29,.445,.096),
    new THREE.Vector3(side*.335,.405,.101),
    new THREE.Vector3(side*.365,.375,.098)
   ]);
   g.add(new THREE.Mesh(new THREE.TubeGeometry(innerArmhole,18,.0025,5,false),seamMat));
   // Angle the cuff with the sleeve's natural outward fall so it closes the fabric cleanly.
   const sleeveAngle=-side*.31;
   const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.075,.073,.085,24,1,true),cuffMat);
   cuff.position.set(side*.46,.025,.055);cuff.rotation.z=sleeveAngle;g.add(cuff);
   const cuffEdge=new THREE.Mesh(new THREE.TorusGeometry(.074,.004,8,28),detailMat);
   cuffEdge.position.set(side*.46,-.018,.055);cuffEdge.rotation.x=Math.PI/2;cuffEdge.rotation.z=sleeveAngle;g.add(cuffEdge);
   // Fine sleeve seams and shallow elbow folds add construction detail without a rigid outline.
   const sleeveSeam=new THREE.CatmullRomCurve3([
    new THREE.Vector3(side*.34,.43,.125),
    new THREE.Vector3(side*.385,.29,.137),
    new THREE.Vector3(side*.425,.15,.132),
    new THREE.Vector3(side*.46,.045,.112)
   ]);
   g.add(new THREE.Mesh(new THREE.TubeGeometry(sleeveSeam,22,.0032,5,false),new THREE.MeshStandardMaterial({color:0xf0e5d4,roughness:.98,transparent:true,opacity:.23})));
   const elbow=new THREE.CatmullRomCurve3([
    new THREE.Vector3(side*.405,.28,.13),
    new THREE.Vector3(side*.44,.23,.132),
    new THREE.Vector3(side*.455,.18,.12)
   ]);
   g.add(new THREE.Mesh(new THREE.TubeGeometry(elbow,12,.004,5,false),new THREE.MeshStandardMaterial({color:0xf0e5d4,roughness:.95,transparent:true,opacity:.2})));
  }
 }
 // Tailored pockets make coats, suits and the junior jacket read as separate retail pieces.
 if(kind===0||kind===2||kind===3){
  const pocketMat=mat(kind===2?0x29343a:kind===3?0x85866f:0x77715f,.88);
  for(const side of [-1,1]){
   const px=side*.17,py=kind===0?-.25:kind===2?-.27:-.24;
   const pocket=new THREE.Mesh(new THREE.BoxGeometry(.145,.19,.018),pocketMat);
   pocket.position.set(px,py,.078);g.add(pocket);
   const flap=new THREE.Mesh(new THREE.BoxGeometry(.16,.052,.024),detailMat);
   flap.position.set(px,py+.105,.086);g.add(flap);
   const pocketStitch=new THREE.Mesh(new THREE.BoxGeometry(.132,.004,.004),seamMat);
   pocketStitch.position.set(px,py-.078,.091);g.add(pocketStitch);
  }
  if(kind===2){
   const breast=new THREE.Mesh(new THREE.BoxGeometry(.12,.018,.018),detailMat);
   breast.position.set(.19,.39,.078);breast.rotation.z=-.12;g.add(breast);
  }
 }
 // Shoulder yoke and sleeve-head stitching give the hanging pieces a finished tailored construction.
 if(kind!==1){
  addFold([[-.3,.62,.066],[-.18,.57,.078],[0,.54,.082],[.18,.57,.078],[.3,.62,.066]],.34);
  for(const side of [-1,1]){
   addFold([[side*.31,.47,.065],[side*.39,.34,.087],[side*.47,.2,.075]],.28);
   addFold([[side*.37,.39,.079],[side*.405,.27,.09],[side*.44,.15,.08]],.18);
  }
  // A restrained waist seam ties the side panels together without looking like a graphic stripe.
  if(kind===0||kind===2){
   addFold([[-.23,-.08,.071],[-.12,-.095,.083],[0,-.1,.086],[.12,-.095,.083],[.23,-.08,.071]],.24);
  }
 }
 // A second inner hem line suggests a folded fabric edge when the garment sways.
 const innerHem=kind===1?-.69:kind===2?-.62:-.69;
 addFold([[-.21,innerHem,.067],[-.11,innerHem-.008,.071],[0,innerHem-.012,.073],[.11,innerHem-.008,.071],[.21,innerHem,.067]],.22);
 if(withHanger){
  // Sculpted walnut hanger with a continuous shoulder profile and polished brass hook.
  const hanger=new THREE.Group(),wood=mat(0x76563b,.38,.08),brassHook=mat(0xc5a46b,.24,.82);
  const shoulder=new THREE.CatmullRomCurve3([
   new THREE.Vector3(-.36,.77,0),new THREE.Vector3(-.27,.84,.008),
   new THREE.Vector3(-.12,.89,.012),new THREE.Vector3(0,.9,.014),
   new THREE.Vector3(.12,.89,.012),new THREE.Vector3(.27,.84,.008),
   new THREE.Vector3(.36,.77,0)
  ]);
  hanger.add(new THREE.Mesh(new THREE.TubeGeometry(shoulder,28,.022,8,false),wood));
  const lowerBar=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.57,10),wood);lowerBar.rotation.z=Math.PI/2;lowerBar.position.set(0,.785,-.004);hanger.add(lowerBar);
  const hookCurve=new THREE.CatmullRomCurve3([
   new THREE.Vector3(0,.9,.014),new THREE.Vector3(0,.99,.014),
   new THREE.Vector3(.018,1.055,.014),new THREE.Vector3(.075,1.055,.014),
   new THREE.Vector3(.095,1.015,.014),new THREE.Vector3(.07,.99,.014)
  ]);
  hanger.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve,24,.009,8,false),brassHook));
  const collar=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.045,12),brassHook);collar.position.set(0,.91,.014);hanger.add(collar);
  g.add(hanger);
 }
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}
function makeRail(x,side){
 const dark=mat(0x554332,.42,.4),gold=mat(0xb39a6b,.32,.72);
 const rail=new THREE.Group();rail.position.set(x,0,-.15);scene.add(rail);
 addBox(rail,.12,2.7,.12,dark,[0,1.35,-1.45]);addBox(rail,.12,2.7,.12,dark,[0,1.35,2.1]);
 const bar=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,3.7,20),gold);bar.rotation.x=Math.PI/2;bar.position.set(0,2.58,.32);rail.add(bar);
 // Turned brass end caps and slim collars finish the boutique hanging rail.
 for(const z of [-1.54,2.18]){
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.09,20),gold);cap.rotation.x=Math.PI/2;cap.position.set(0,2.58,z);rail.add(cap);
  const collar=new THREE.Mesh(new THREE.CylinderGeometry(.047,.047,.025,20),mat(0xe0c38e,.24,.78));collar.rotation.x=Math.PI/2;collar.position.set(0,2.58,z+(z<0?.07:-.07));rail.add(collar);
 }
 for(let z of [-1.45,2.1]){
  const foot=addBox(rail,.68,.08,.68,dark,[0,.05,z]);foot.rotation.y=.15;
  const plate=addBox(rail,.48,.018,.48,gold,[0,.101,z]);plate.rotation.y=.15;
  const postRing=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.045,20),gold);postRing.position.set(0,2.43,z);rail.add(postRing);
 }
 const sign=addBox(rail,1.55,.42,.06,mat(0x30372d),[0,2.98,-1.5]);
 const labelCanvas=document.createElement('canvas');labelCanvas.width=768;labelCanvas.height=192;
 const labelCtx=labelCanvas.getContext('2d');labelCtx.fillStyle='#40382c';labelCtx.fillRect(0,0,768,192);
 labelCtx.strokeStyle='#c8aa78';labelCtx.lineWidth=4;labelCtx.strokeRect(12,12,744,168);
 labelCtx.fillStyle='#f4e8d5';labelCtx.textAlign='center';labelCtx.textBaseline='middle';
 labelCtx.font='600 42px Georgia';labelCtx.fillText(side<0?'WOMENSWEAR':'MENSWEAR  /  JUNIOR',384,91);
 const labelTexture=new THREE.CanvasTexture(labelCanvas);labelTexture.colorSpace=THREE.SRGBColorSpace;
 const labelFace=new THREE.Mesh(new THREE.PlaneGeometry(1.48,.37),new THREE.MeshBasicMaterial({map:labelTexture}));
 labelFace.position.set(0,2.98,-1.465);rail.add(labelFace);
 return rail;
}
function buildBoutique(){
 if(!host)return;
 scene=new THREE.Scene();scene.background=new THREE.Color(0xd8cbb7);scene.fog=new THREE.Fog(0xd8cbb7,18,34);
 camera=new THREE.PerspectiveCamera(48,1,.1,80);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xfff5e6,0x8b7963,2.5));
 const ceilingLight=new THREE.DirectionalLight(0xffedcf,4.2);
 ceilingLight.position.set(-3,8,5);ceilingLight.castShadow=true;
 ceilingLight.shadow.mapSize.set(1536,1536);
 ceilingLight.shadow.camera.left=-9;ceilingLight.shadow.camera.right=9;
 ceilingLight.shadow.camera.top=8;ceilingLight.shadow.camera.bottom=-8;
 ceilingLight.shadow.camera.near=.5;ceilingLight.shadow.camera.far=26;
 ceilingLight.shadow.camera.updateProjectionMatrix();
 ceilingLight.shadow.bias=-.00022;ceilingLight.shadow.normalBias=.028;
 ceilingLight.shadow.radius=4;
 scene.add(ceilingLight);
 // Focused warm-white fashion spots: soft pools of light on rails and hero display.
 const lightingPoints=[[-4.65,-1.35,-.2],[0,-1.9,.25],[4.65,-1.35,-.2],[-4.65,3.7,.2],[4.65,3.7,.2]];
 for(const [x,z,tx] of lightingPoints){
  const spot=new THREE.SpotLight(0xffe4bf,34,10,.43,.72,1.25);
  spot.position.set(x,5.48,z);spot.target.position.set(tx,1.35,z+.1);
  spot.castShadow=false;scene.add(spot,spot.target);
  const trim=new THREE.Mesh(new THREE.CylinderGeometry(.19,.16,.035,32),mat(0x9a8058,.3,.72));
  trim.position.set(x,5.79,z);scene.add(trim);
  const lens=new THREE.Mesh(new THREE.CircleGeometry(.135,32),new THREE.MeshBasicMaterial({color:0xffe8c9}));
  lens.rotation.x=-Math.PI/2;lens.position.set(x,5.765,z);scene.add(lens);
  const bounce=new THREE.PointLight(0xffd8a8,1.15,3.2);bounce.position.set(x,4.85,z);scene.add(bounce);
 }
 const floorMat=new THREE.MeshPhysicalMaterial({color:0xffffff,map:marbleFloorTexture(),roughness:.27,metalness:.035,clearcoat:.22,clearcoatRoughness:.32});
 const floor=addBox(scene,15,.16,13,floorMat,[0,-.13,-.2]);
 const floorInlay=mat(0xb49a6b,.28,.72);
 for(const z of [-6.35,5.95]){const line=new THREE.Mesh(new THREE.BoxGeometry(14.55,.012,.018),floorInlay);line.position.set(0,-.043,z);scene.add(line)}
 for(const x of [-7.22,7.22]){const line=new THREE.Mesh(new THREE.BoxGeometry(.018,.012,12.3),floorInlay);line.position.set(x,-.043,-.2);scene.add(line)}
 const jointMat=new THREE.MeshBasicMaterial({color:0xb9aa96,transparent:true,opacity:.2});
 for(const x of [-3.75,0,3.75]){const joint=new THREE.Mesh(new THREE.BoxGeometry(.008,.002,11.8),jointMat);joint.position.set(x,-.048,-.2);scene.add(joint)}
 for(const z of [-4.1,.2,4.5]){const joint=new THREE.Mesh(new THREE.BoxGeometry(14.2,.002,.008),jointMat);joint.position.set(0,-.048,z);scene.add(joint)}
 const back=addBox(scene,15,6,.22,mat(0xe7ddce,.82),[0,2.85,-6.45]);
 const left=addBox(scene,.22,6,13,mat(0xd8c9b4,.82),[-7.45,2.85,-.2]);
 const right=addBox(scene,.22,6,13,mat(0x292f29,.82),[7.45,2.85,-.2]);
 const ceiling=addBox(scene,15,.18,13,mat(0xf0e8dc,.9),[0,5.9,-.2]);
 // Warm architectural wall panels, mirror panels and ceiling beams.
 const panel=mat(0x8b765b,.72),mirror=mat(0xb5b2a9,.12,.82),brass=mat(0xb59a68,.35,.7);
 // Walnut feature bays with fine vertical fluting and restrained brass reveals.
 const walnut=mat(0x6c5039,.48,.12),walnutLight=mat(0x806247,.52,.08);
 for(const x of [-6.75,-4.75,-2.75,2.75,4.75,6.75]){
  addBox(scene,1.55,4.55,.075,walnut,[x,2.82,-6.30]);
  for(let k=-4;k<=4;k++){
   const slat=new THREE.Mesh(new THREE.BoxGeometry(.018,4.32,.025),k%2?walnutLight:panel);
   slat.position.set(x+k*.145,2.82,-6.245);scene.add(slat);
  }
  for(const edge of [-.79,.79])addBox(scene,.025,4.62,.035,brass,[x+edge,2.82,-6.22]);
 }
 addBox(scene,14.7,.16,.11,walnut,[0,.18,-6.28]);
 addBox(scene,14.7,.055,.12,brass,[0,.29,-6.22]);
 addBox(scene,14.7,.10,.12,walnut,[0,5.18,-6.28]);
 addBox(scene,14.7,.035,.13,brass,[0,5.12,-6.20]);
 for(let x of [-5.8,-3.9,-2,0,2,3.9,5.8]){addBox(scene,.035,4.8,.04,brass,[x,2.8,-6.18])}
 // Warm wall sconces add a soft vertical wash between display bays.
 for(const x of [-5.75,0,5.75]){
  addBox(scene,.16,.48,.07,walnut,[x,3.35,-6.12]);
  const lamp=new THREE.Mesh(new THREE.CapsuleGeometry(.045,.24,6,12),new THREE.MeshBasicMaterial({color:0xffe2b7}));
  lamp.position.set(x,3.35,-6.055);scene.add(lamp);
  const wash=new THREE.PointLight(0xffd6a4,1.25,2.8);wash.position.set(x,3.35,-5.85);scene.add(wash);
 }
 for(let x of [-6.9,6.9]){const m=addBox(scene,.08,3.8,2.1,mirror,[x,2.65,-1.2]);m.material=mirror}
 for(let z of [-4.8,-2.2,.4,3])addBox(scene,14,.08,.1,brass,[0,5.45,z]);
 // Mirror-like boutique panels: layered reflective glass, fine brass framing and soft vertical highlights.
 function mirrorPanel(x,side){
  // Real-time planar reflection makes the mirror respond to the showroom scene.
  const mirror=new Reflector(new THREE.PlaneGeometry(1.78,3.42),{
   clipBias:.003,textureWidth:512,textureHeight:768,color:0xaaa69c
  });
  mirror.position.set(x,2.65,-1.2);mirror.rotation.y=side*Math.PI/2;scene.add(mirror);
  // Slim champagne-brass frame and restrained warm edge lighting.
  for(const z of [-2.12,-.28])addBox(scene,.055,3.55,.06,brass,[x-side*.035,2.65,z]);
  for(const y of [.91,4.39])addBox(scene,.055,.06,1.9,brass,[x-side*.035,y,-1.2]);
  const glow=new THREE.PointLight(0xffe2b5,2.1,3.5);glow.position.set(x-side*.38,2.9,-1.2);scene.add(glow);
 }
 mirrorPanel(-7.30,1);mirrorPanel(7.30,-1);
 // Concealed warm cove strips add a soft architectural glow without a neon effect.
 const coveMat=new THREE.MeshBasicMaterial({color:0xffd9a3});
 for(const z of [-5.5,4.8]){
  const strip=new THREE.Mesh(new THREE.BoxGeometry(11.8,.025,.045),coveMat);strip.position.set(0,5.72,z);scene.add(strip);
  const cove=new THREE.PointLight(0xffd5a0,2.4,9);cove.position.set(0,5.35,z);scene.add(cove);
 }
 // Center presentation platform and mannequin.
 const plinth=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.32,.2,64),mat(0xe7ddce,.3,.18));plinth.position.set(0,.04,.25);plinth.receiveShadow=true;scene.add(plinth);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(1.18,.018,8,80),brass);rim.rotation.x=Math.PI/2;rim.position.set(0,.15,.25);scene.add(rim);
 const mannequin=new THREE.Group();boutiqueMannequin=mannequin;mannequin.position.set(0,.2,.25);scene.add(mannequin);
 const skin=mat(0xc9a98e,.65),dark=mat(0x8a765d,.82);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.31,32,28),skin);head.position.y=2.82;mannequin.add(head);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.3,20),skin);neck.position.y=2.54;mannequin.add(neck);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.82,10,24),dark);torso.position.y=1.78;torso.scale.set(1.12,1,.58);mannequin.add(torso);
 for(const s of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.9,8,16),skin);arm.position.set(s*.58,1.73,.02);arm.rotation.z=s*-.12;mannequin.add(arm);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.14,1.15,8,16),dark);leg.position.set(s*.2,.67,.02);mannequin.add(leg);const shoe=new THREE.Mesh(new THREE.BoxGeometry(.28,.14,.48),dark);shoe.position.set(s*.2,.08,.13);mannequin.add(shoe)}
 mannequinCloth=garmentShape(garmentColors[0],0,false);mannequinCloth.name='mannequin-outfit';mannequinCloth.position.set(0,1.78,.27);mannequinCloth.scale.set(1.22,1.35,1);mannequin.add(mannequinCloth);
 // Two secondary full-body display mannequins create a boutique-style presentation trio.
 for(const [side,look] of [[-1,1],[1,2]]){
  const display=mannequin.clone(true);
  const oldOutfit=display.getObjectByName('mannequin-outfit');if(oldOutfit)display.remove(oldOutfit);
  display.position.set(side*2.55,.12,-1.35);display.scale.setScalar(.68);display.rotation.y=side*.16;
  display.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  const outfit=garmentShape(garmentColors[look],look,false);outfit.position.set(0,1.78,.27);outfit.scale.set(1.22,1.35,1);display.add(outfit);scene.add(display);
  const stand=new THREE.Mesh(new THREE.CylinderGeometry(.48,.52,.12,40),mat(0x75634c,.35,.25));stand.position.set(side*2.55,.06,-1.35);stand.castShadow=true;scene.add(stand);
  const trim=new THREE.Mesh(new THREE.TorusGeometry(.46,.012,8,48),brass);trim.rotation.x=Math.PI/2;trim.position.set(side*2.55,.125,-1.35);scene.add(trim);
 }
 // Two boutique rails with individual hanging looks.
 makeRail(-4.65,-1);makeRail(4.65,1);
 const positions=[[-4.65,-1.62],[-4.65,-.54],[-4.65,.54],[-4.65,1.62],[4.65,-1.62],[4.65,-.54],[4.65,.54],[4.65,1.62]];
 let leftSlot=0,rightSlot=0;
 positions.forEach(([x,z])=>{
  const slot=x<0?leftSlot++:rightSlot++,idx=x<0?[0,1,1,3][slot]:[2,2,3,2][slot];
  const g=garmentShape(garmentColors[idx],idx);
  // Lift each garment so its brass hanger hook meets the rail bar; stagger the pieces subtly.
  const sideOffset=((slot%2===0)?-.055:.055)*(x<0?1:-1);
  g.position.set(x+(x<0?.1:-.1)+sideOffset,1.75+(slot%2===0?.012:-.012),z);
  g.scale.set(.78,.78,.78);g.userData.baseScale=.78;g.userData.product=idx;
  g.userData.baseRotation=(slot%2===0?-.018:.018);
  g.userData.baseY=g.position.y;g.userData.baseZ=g.position.z;
  g.userData.swayOffset=slot*.83+(x<0?0:2.4);
  g.userData.swayStrength=.012+(slot%3)*.002;
  g.traverse(o=>{if(o.isMesh)o.userData.product=idx});scene.add(g);railItems.push(g);
 });
 // Boutique display tables, folded pieces and a glowing brand wall.
 const tableMat=mat(0x604832,.38,.22);
 const foldedMats=[mat(0x8a7860,.94),mat(0x343c36,.92),mat(0xb6a28b,.96),mat(0x7b4548,.94)];
 function foldedStack(x,z,offset=0){
  for(let layer=0;layer<3;layer++){
   const shape=new THREE.Shape();shape.moveTo(-.34,-.22);shape.lineTo(.34,-.22);shape.quadraticCurveTo(.39,-.22,.39,-.17);shape.lineTo(.39,.17);shape.quadraticCurveTo(.39,.22,.34,.22);shape.lineTo(-.34,.22);shape.quadraticCurveTo(-.39,.22,-.39,.17);shape.lineTo(-.39,-.17);shape.quadraticCurveTo(-.39,-.22,-.34,-.22);
   const piece=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.018,bevelThickness:.012}),foldedMats[(layer+offset)%foldedMats.length]);
   piece.rotation.x=-Math.PI/2;piece.rotation.z=(layer-1)*.035;piece.position.set(x+(layer%2)*.035,.755+layer*.075,z+(layer%2)*.025);piece.castShadow=true;piece.receiveShadow=true;scene.add(piece);
   const fold=new THREE.Mesh(new THREE.BoxGeometry(.025,.008,.32),mat(0xe3d5c0,.96));fold.position.set(x-.18+(layer%2)*.035,.84+layer*.075,z+.015);fold.rotation.y=(layer-1)*.035;scene.add(fold);
   // Fine raised fabric ridges catch the warm display light like folded textile.
   for(let ridge=0;ridge<3;ridge++){
    const line=new THREE.Mesh(new THREE.BoxGeometry(.006,.004,.29),mat(0xe9dfcf,.98));
    line.position.set(x-.24+ridge*.045+(layer%2)*.035,.842+layer*.075,z-.005);line.rotation.y=(layer-1)*.035;scene.add(line);
   }
  }
  const tag=addBox(scene,.13,.018,.085,mat(0xe9ddc8,.85),[x+.27,.91,z+.18]);tag.rotation.y=-.18;
  const tagLine=addBox(scene,.006,.003,.045,brass,[x+.27,.922,z+.18]);tagLine.rotation.y=-.18;
 }
 for(const [i,x] of [-2.65,2.65].entries()){addBox(scene,1.05,.14,1.4,tableMat,[x,.65,-3.55]);for(const dx of [-.42,.42])addBox(scene,.07,.65,.07,brass,[x+dx,.31,-3.55]);foldedStack(x,-3.55,i);}
 const logo=addBox(scene,3.25,.92,.08,panel,[0,4.28,-6.22]);
 const signCanvas=document.createElement('canvas');signCanvas.width=1024;signCanvas.height=256;
 const signCtx=signCanvas.getContext('2d');signCtx.fillStyle='#514332';signCtx.fillRect(0,0,1024,256);
 signCtx.strokeStyle='#c7a875';signCtx.lineWidth=3;signCtx.strokeRect(20,20,984,216);
 signCtx.fillStyle='#f2e6d1';signCtx.textAlign='center';signCtx.font='56px Georgia';signCtx.fillText('ATELIER',512,118);
 signCtx.font='16px Arial';signCtx.letterSpacing='8px';signCtx.fillText('THE VIRTUAL FASHION HOUSE',512,166);
 const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;
 const signFace=new THREE.Mesh(new THREE.PlaneGeometry(3.08,.76),new THREE.MeshBasicMaterial({map:signTexture}));
 signFace.position.set(0,4.28,-6.165);scene.add(signFace);
 // Arrival sequence: a discreet concierge desk and a brass-framed boutique threshold.
 // The reception stays to the left so the central runway and first-person route remain open.
 const receptionX=-5.12,receptionZ=4.18;
 const reception=new THREE.Group();reception.position.set(receptionX,0,receptionZ);scene.add(reception);
 addBox(reception,2.62,.78,.82,walnut,[0,.48,0]);
 addBox(reception,2.66,.64,.12,tableMat,[0,.49,.43]);
 addBox(reception,2.72,.075,.9,mat(0xe4d9c8,.26,.16),[0,.91,0]);
 addBox(reception,2.72,.035,.92,brass,[0,.855,0]);
 addBox(reception,2.5,.035,.018,brass,[0,.22,.502]);
 addBox(reception,.035,.48,.018,brass,[-1.18,.49,.502]);
 addBox(reception,.035,.48,.018,brass,[1.18,.49,.502]);
 // A softly illuminated Atelier nameplate anchors the concierge frontage.
 const receptionCanvas=document.createElement('canvas');receptionCanvas.width=768;receptionCanvas.height=192;
 const receptionCtx=receptionCanvas.getContext('2d');
 receptionCtx.fillStyle='#4b3829';receptionCtx.fillRect(0,0,768,192);
 receptionCtx.strokeStyle='#c8aa78';receptionCtx.lineWidth=3;receptionCtx.strokeRect(12,12,744,168);
 receptionCtx.fillStyle='#f4e8d5';receptionCtx.textAlign='center';receptionCtx.font='54px Georgia';receptionCtx.fillText('ATELIER',384,91);
 receptionCtx.fillStyle='#d7c19d';receptionCtx.font='17px Arial';receptionCtx.fillText('WELCOME',384,132);
 const receptionTexture=new THREE.CanvasTexture(receptionCanvas);receptionTexture.colorSpace=THREE.SRGBColorSpace;
 const receptionSign=new THREE.Mesh(new THREE.PlaneGeometry(1.22,.305),new THREE.MeshBasicMaterial({map:receptionTexture}));
 receptionSign.position.set(0,.53,.502);reception.add(receptionSign);
 // Concierge details: a slim tablet and a sculptural ceramic vessel.
 const tablet=addBox(reception,.34,.22,.025,mat(0x252b29,.28,.35),[.78,1.045,-.08]);tablet.rotation.x=-.12;
 addBox(reception,.29,.17,.008,mat(0xc8b99e,.38,.12),[.78,1.16,-.064]);
 const vessel=new THREE.Mesh(new THREE.CylinderGeometry(.105,.16,.34,24),mat(0xd8cbb8,.32,.08));
 vessel.position.set(-.91,1.11,-.1);vessel.castShadow=true;reception.add(vessel);
 for(let i=0;i<5;i++){
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.009,.014,.48,8),mat(0x58634c,.9));
  stem.position.set(-.91+(i-2)*.055,1.48,-.1);stem.rotation.z=(i-2)*.12;reception.add(stem);
  const leaf=new THREE.Mesh(new THREE.SphereGeometry(.065,12,10),mat(0x697557,.88));
  leaf.scale.set(.55,1.35,.42);leaf.position.set(-.91+(i-2)*.075,1.66+(i%2)*.08,-.1);leaf.rotation.z=(i-2)*.32;reception.add(leaf);
 }
 const receptionGlow=new THREE.PointLight(0xffd9ad,1.1,3.2);receptionGlow.position.set(0,.82,.9);reception.add(receptionGlow);
 // Brass portal marks the entrance without closing off the open showroom frontage.
 for(const x of [-2.25,2.25]){
  addBox(scene,.075,3.72,.09,brass,[x,1.82,5.88]);
  addBox(scene,.19,.055,.16,walnut,[x,3.72,5.88]);
 }
 addBox(scene,4.58,.085,.11,walnut,[0,3.72,5.88]);
 addBox(scene,4.42,.025,.125,brass,[0,3.665,5.88]);
 // A restrained stone welcome strip sits just inside the threshold.
 const welcomeMat=new THREE.Mesh(new THREE.PlaneGeometry(3.55,.82),mat(0x9b876d,.92));
 welcomeMat.rotation.x=-Math.PI/2;welcomeMat.position.set(0,-.038,5.22);scene.add(welcomeMat);
 const welcomeInset=new THREE.Mesh(new THREE.PlaneGeometry(3.39,.66),mat(0xb8a58a,.94));
 welcomeInset.rotation.x=-Math.PI/2;welcomeInset.position.set(0,-.029,5.22);scene.add(welcomeInset);
  // Private fitting suite: an open-front architectural booth on the right side of the entrance.
 // Its doorway faces the central aisle; the opposite side of the showroom stays unobstructed.
 const fitting=new THREE.Group();fitting.position.set(5.18,0,3.82);scene.add(fitting);
 const suiteWalnut=mat(0x72563e,.5,.1),suiteStone=mat(0xe4d8c7,.3,.12);
 addBox(fitting,.09,2.92,2.42,suiteWalnut,[.98,1.46,0]);
 addBox(fitting,1.98,2.92,.09,suiteWalnut,[0,1.46,-1.19]);
 addBox(fitting,1.98,2.92,.09,suiteWalnut,[0,1.46,1.19]);
 // Champagne metal reveals trace the open entrance and upper canopy.
 for(const z of [-1.13,1.13])addBox(fitting,.045,2.98,.045,brass,[-.96,1.49,z]);
 addBox(fitting,.055,.055,2.36,brass,[-.96,2.96,0]);
 addBox(fitting,2.04,.07,2.48,suiteStone,[0,2.98,0]);
 // Soft pleated curtain wings give privacy while leaving a generous walk-in opening.
 const curtainMat=mat(0xc9b9a4,.96);
 for(const side of [-1,1]){
  const curtain=new THREE.Group();curtain.position.set(-.89,0,side*.83);fitting.add(curtain);
  for(let fold=0;fold<7;fold++){
   const pleat=addBox(curtain,.035,2.58,.105,fold%2?mat(0xd4c5b2,.98):curtainMat,[0,1.31,side*fold*.055]);
   pleat.position.z=side*fold*.055;
  }
  addBox(fitting,.045,.06,.58,brass,[-.88,2.7,side*.83]);
 }
 // Full-height fitting mirror, brass perimeter and warm vertical light.
 const fittingMirror=new THREE.Mesh(new THREE.PlaneGeometry(1.28,2.22),new THREE.MeshPhysicalMaterial({color:0xc5c5c0,metalness:.72,roughness:.12,clearcoat:.7}));
 fittingMirror.position.set(.925,1.62,0);fittingMirror.rotation.y=-Math.PI/2;fitting.add(fittingMirror);
 for(const z of [-.67,.67])addBox(fitting,.035,2.3,.035,brass,[.91,1.62,z]);
 for(const y of [.48,2.76])addBox(fitting,.035,.035,1.38,brass,[.91,y,0]);
 for(const z of [-.78,.78]){
  const lightBar=new THREE.Mesh(new THREE.BoxGeometry(.055,2.15,.055),new THREE.MeshBasicMaterial({color:0xffe2bd}));
  lightBar.position.set(.78,1.65,z);fitting.add(lightBar);
  const glow=new THREE.PointLight(0xffd9ad,1.25,2.4);glow.position.set(.48,1.8,z);fitting.add(glow);
 }
 // Upholstered fitting bench and a small stone pedestal for accessories.
 addBox(fitting,.82,.36,1.26,suiteWalnut,[.22,.36,0]);
 addBox(fitting,.86,.16,1.3,mat(0xb9a58c,.92),[.22,.62,0]);
 for(const z of [-.48,.48])addBox(fitting,.07,.32,.07,brass,[.22,.16,z]);
 addBox(fitting,.38,.88,.38,suiteStone,[.18,.44,.88]);
 const fittingTop=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.045,32),brass);
 fittingTop.position.set(.18,.9,.88);fitting.add(fittingTop);
 // Suite label faces the main showroom aisle.
 const suiteCanvas=document.createElement('canvas');suiteCanvas.width=640;suiteCanvas.height=192;
 const suiteCtx=suiteCanvas.getContext('2d');suiteCtx.fillStyle='#594431';suiteCtx.fillRect(0,0,640,192);
 suiteCtx.strokeStyle='#c9ad7e';suiteCtx.lineWidth=3;suiteCtx.strokeRect(12,12,616,168);
 suiteCtx.fillStyle='#f3e7d5';suiteCtx.textAlign='center';suiteCtx.font='43px Georgia';suiteCtx.fillText('PRIVATE FITTING',320,91);
 suiteCtx.fillStyle='#d7c19d';suiteCtx.font='17px Arial';suiteCtx.fillText('YOUR PERSONAL STYLE SUITE',320,133);
 const suiteTexture=new THREE.CanvasTexture(suiteCanvas);suiteTexture.colorSpace=THREE.SRGBColorSpace;
 const suiteSign=new THREE.Mesh(new THREE.PlaneGeometry(1.75,.52),new THREE.MeshBasicMaterial({map:suiteTexture}));
 suiteSign.position.set(-1.035,2.55,0);suiteSign.rotation.y=-Math.PI/2;fitting.add(suiteSign);
 const suiteRug=new THREE.Mesh(new THREE.PlaneGeometry(1.65,1.95),mat(0x9c886f,.98));
 suiteRug.rotation.x=-Math.PI/2;suiteRug.position.set(-.02,-.035,0);fitting.add(suiteRug);
 const suiteRugInset=new THREE.Mesh(new THREE.PlaneGeometry(1.49,1.79),mat(0xb9a78e,.98));
 suiteRugInset.rotation.x=-Math.PI/2;suiteRugInset.position.set(-.02,-.026,0);fitting.add(suiteRugInset);
// Layered stone-look floor insets and a soft central rug define the presentation zone.
 const rug=new THREE.Mesh(new THREE.PlaneGeometry(5.6,4.1),mat(0xb6a487,.92));
 rug.rotation.x=-Math.PI/2;rug.position.set(0,-.035,.1);scene.add(rug);
 const rugBorder=new THREE.Mesh(new THREE.PlaneGeometry(5.42,3.92),mat(0x8d7658,.9));
 rugBorder.rotation.x=-Math.PI/2;rugBorder.position.set(0,-.025,.1);scene.add(rugBorder);
 const rugInset=new THREE.Mesh(new THREE.PlaneGeometry(5.22,3.72),mat(0xbeb096,.95));
 rugInset.rotation.x=-Math.PI/2;rugInset.position.set(0,-.014,.1);scene.add(rugInset);
 const glow=new THREE.PointLight(0xd7bd8a,12,6);glow.position.set(0,4.2,-5.5);scene.add(glow);
 raycaster=new THREE.Raycaster();mouse=new THREE.Vector2();
 const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',e=>{dragging=true;draggingMannequin=false;downX=lastX=e.clientX;downY=lastY=e.clientY;const rect=canvas.getBoundingClientRect();mouse.x=((e.clientX-rect.left)/rect.width)*2-1;mouse.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(mouse,camera);const display=realMannequin||boutiqueMannequin;if(display)draggingMannequin=raycaster.intersectObject(display,true).length>0;canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;if(draggingMannequin){const display=realMannequin||boutiqueMannequin;if(display){display.rotation.y+=dx*.012;display.rotation.x=THREE.MathUtils.clamp(display.rotation.x+dy*.003,-.18,.18)}if(productSpin){productSpin=false;const b=$('inspect360');if(b){b.textContent='360° VIEW';b.classList.remove('active');b.setAttribute('aria-pressed','false')}}}else if(walkMode){walkYaw-=dx*.0045;walkPitch=THREE.MathUtils.clamp(walkPitch-dy*.003,-.72,.72)}else{theta-=dx*.006;phi=THREE.MathUtils.clamp(phi+dy*.004,.12,3.02)}lastX=e.clientX;lastY=e.clientY;updateCamera()});
 const stop=e=>{if(!dragging)return;dragging=false;if(draggingMannequin){draggingMannequin=false;return}if(Math.hypot(e.clientX-downX,e.clientY-downY)<7){const r=canvas.getBoundingClientRect();mouse.x=((e.clientX-r.left)/r.width)*2-1;mouse.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(mouse,camera);const hit=raycaster.intersectObjects(railItems,true).find(h=>h.object.userData.product!==undefined);if(hit){active=hit.object.userData.product;renderProduct();highlightRail()}}};
 canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',()=>dragging=false);
 canvas.addEventListener('wheel',e=>{radius=THREE.MathUtils.clamp(radius+e.deltaY*.012,3.2,13);updateCamera();e.preventDefault()},{passive:false});
 $('cameraReset')?.addEventListener('click',()=>{walkMode=false;walkPosition.set(0,1.65,5.1);walkYaw=0;walkPitch=0;theta=0;phi=1.24;radius=7.8;setWalkButton();updateCamera()});
 setupWalkControls();
 updateCamera();resize();window.addEventListener('resize',resize);animate();

// Real CC0 fashion assets: load asynchronously; retain procedural fallbacks if unavailable.
gltfLoader.load('https://files.innerscene.com/library/standing-mannequin-original-retail-fixture-84ea17f0/726be5dfdcddbbd754d4/standing-mannequin-original-retail-fixture.glb',gltf=>{
 const model=gltf.scene;realMannequin=model;const bounds=new THREE.Box3().setFromObject(model);const dims=bounds.getSize(new THREE.Vector3());model.scale.setScalar(2/Math.max(dims.y,.01));const scaled=new THREE.Box3().setFromObject(model);model.position.set(0,.16-scaled.min.y,.25);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(model);if(mannequinCloth){boutiqueMannequin.remove(mannequinCloth);mannequinCloth.position.set(0,1.02,.23);mannequinCloth.scale.set(1.08,1.12,1);model.add(mannequinCloth)}boutiqueMannequin.visible=false;
},undefined,err=>console.warn('CC0 mannequin model unavailable; using fallback.',err));
gltfLoader.load('https://cdn.3dassets.dev/assets/35454/v1/model.glb',gltf=>{
 const jacket=gltf.scene;jacket.position.set(-4.55,2.58,-1.55);jacket.scale.setScalar(.92);jacket.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.product=0}});jacket.userData.product=0;jacket.userData.baseScale=.92;scene.add(jacket);railItems.push(jacket);
},undefined,err=>console.warn('CC0 jacket model unavailable; using fallback.',err));

}
function updateCamera(){
 if(!camera)return;
 if(walkMode){
  camera.position.lerp(walkPosition,.32);
  const dir=new THREE.Vector3(Math.sin(walkYaw)*Math.cos(walkPitch),Math.sin(walkPitch),-Math.cos(walkYaw)*Math.cos(walkPitch));
  camera.lookAt(camera.position.clone().add(dir));return;
 }
 const target=new THREE.Vector3(0,1.65,-.2);
 const desired=new THREE.Vector3(target.x+radius*Math.sin(phi)*Math.sin(theta),target.y+radius*Math.cos(phi),target.z+radius*Math.sin(phi)*Math.cos(theta));
 camera.position.lerp(desired,.16);
 camera.lookAt(target);
}
function setWalkButton(){const b=$('walkToggle');if(b){b.textContent=walkMode?'EXIT WALK':'ENTER WALK';b.classList.toggle('active',walkMode)}}
function setupWalkControls(){
 const wrap=host?.parentElement;if(!wrap)return;
 const tools=wrap.querySelector('.camera-tools');if(!tools)return;
 const toggle=document.createElement('button');toggle.id='walkToggle';toggle.type='button';toggle.textContent='ENTER WALK';tools.insertBefore(toggle,tools.firstChild);
 toggle.addEventListener('click',()=>{walkMode=!walkMode;if(walkMode){walkYaw=0;walkPitch=0;walkPosition.set(0,1.65,5.1)}setWalkButton();updateCamera()});
 const pad=document.createElement('div');pad.className='walk-pad';pad.innerHTML='<button type="button" data-step="forward" aria-label="Walk forward">↑</button><div><button type="button" data-step="left" aria-label="Walk left">←</button><button type="button" data-step="back" aria-label="Walk backward">↓</button><button type="button" data-step="right" aria-label="Walk right">→</button></div>';
 wrap.appendChild(pad);
 pad.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{if(!walkMode){walkMode=true;setWalkButton()}moveWalk(b.dataset.step);updateCamera()}));
 window.addEventListener('keydown',e=>{if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){walkKeys[e.key.toLowerCase()]=true;if(walkMode)e.preventDefault()}});
 window.addEventListener('keyup',e=>{walkKeys[e.key.toLowerCase()]=false});
}
function moveWalk(direction){const forward=new THREE.Vector3(Math.sin(walkYaw),0,-Math.cos(walkYaw));const right=new THREE.Vector3(Math.cos(walkYaw),0,Math.sin(walkYaw));const v=direction==='forward'?forward:direction==='back'?forward.clone().negate():direction==='left'?right.clone().negate():right;walkPosition.addScaledVector(v,.7);walkPosition.x=THREE.MathUtils.clamp(walkPosition.x,-6.35,6.35);walkPosition.z=THREE.MathUtils.clamp(walkPosition.z,-5.45,5.35)}
function tickWalk(){if(!walkMode)return;const f=new THREE.Vector3(Math.sin(walkYaw),0,-Math.cos(walkYaw));const r=new THREE.Vector3(Math.cos(walkYaw),0,Math.sin(walkYaw));let moved=false;const step=.075;for(const [key,v] of [['w',f],['arrowup',f],['s',f.clone().negate()],['arrowdown',f.clone().negate()],['d',r],['arrowright',r],['a',r.clone().negate()],['arrowleft',r.clone().negate()]])if(walkKeys[key]){walkPosition.addScaledVector(v,step);moved=true}if(moved){walkPosition.x=THREE.MathUtils.clamp(walkPosition.x,-6.35,6.35);walkPosition.z=THREE.MathUtils.clamp(walkPosition.z,-5.45,5.35);updateCamera()}}
function resize(){if(!renderer||!host.clientWidth)return;camera.aspect=host.clientWidth/Math.max(1,host.clientHeight);camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight)}
function dressMannequin(index){if(!mannequinCloth||!boutiqueMannequin)return;if(mannequinCloth.parent)mannequinCloth.parent.remove(mannequinCloth);mannequinCloth=garmentShape(garmentColors[index],index,false);if(realMannequin){mannequinCloth.position.set(0,1.02,.23);mannequinCloth.scale.set(1.08,1.12,1);realMannequin.add(mannequinCloth)}else{mannequinCloth.position.set(0,1.78,.27);mannequinCloth.scale.set(1.22,1.35,1);boutiqueMannequin.add(mannequinCloth)}}
function highlightRail(){railItems.forEach((g,i)=>{const base=g.userData.baseScale||.78;const selected=(g.userData.product===active);const scale=selected?base*1.08:base;g.scale.set(scale,scale,scale)})}
function animate(){
 requestAnimationFrame(animate);tickWalk();updateCamera();
 const t=performance.now()*.001,refreshNormals=Math.floor(t*12)!==Math.floor((t-.016)*12);
 railItems.forEach((g,i)=>{
  if(g.userData.swayOffset===undefined)return;
  const phase=t*.82+g.userData.swayOffset,strength=g.userData.swayStrength||.014;
  g.rotation.x=g.userData.baseRotation+Math.sin(phase)*strength;
  g.rotation.z=Math.sin(phase*.72+.6)*strength*.62;
  g.rotation.y=Math.sin(phase*.54+1.1)*strength*.42;
  g.position.y=g.userData.baseY+Math.sin(phase*1.08)*.004;
  g.position.z=g.userData.baseZ+Math.sin(phase*.68+.4)*.006;
  g.traverse(o=>{
   if(!o.isMesh)return;
   const p=o.geometry.attributes.position;
   if(o.userData.hangingCloth){
    const base=o.userData.basePositions,rows=o.userData.rows,cols=o.userData.cols;
    for(let row=0;row<=rows;row++){
     const v=row/rows,weight=v*v;
     for(let col=0;col<=cols;col++){
      const k=(row*(cols+1)+col)*3,u=col/cols,edge=Math.sin(u*Math.PI);
      const flutter=Math.sin(t*1.65+g.userData.swayOffset+u*3.4+v*2.1)*.006*weight*edge;
      const billow=Math.sin(t*.92+g.userData.swayOffset+u*2.2)*.004*weight*edge;
      const hemT=THREE.MathUtils.clamp((v-.68)/.32,0,1),hemWeight=hemT*hemT*(3-2*hemT);
      const hemWave=Math.sin(t*1.12+g.userData.swayOffset+u*2.5-v*1.8)*.007*hemWeight*edge;
      p.setXYZ(k/3,base[k]+(u-.5)*flutter,base[k+1]+hemWave,base[k+2]+flutter+billow+hemWave*.18);
     }
    }
    p.needsUpdate=true;if(refreshNormals)o.geometry.computeVertexNormals();
   }else if(o.userData.hangingRear){
    const base=o.userData.basePositions,rows=o.userData.rows,cols=o.userData.cols;
    for(let row=0;row<=rows;row++){
     const v=row/rows,weight=v*v;
     for(let col=0;col<=cols;col++){
      const k=(row*(cols+1)+col)*3,u=col/cols,edge=Math.sin(u*Math.PI);
      const ripple=Math.sin(t*1.22+g.userData.swayOffset+u*4+v*2)*.004*weight*edge;
      const hemT=THREE.MathUtils.clamp((v-.7)/.3,0,1),hemWeight=hemT*hemT*(3-2*hemT);
      const rearHemWave=Math.sin(t*1.02+g.userData.swayOffset+.55+u*2.25-v*1.5)*.0055*hemWeight*edge;
      p.setXYZ(k/3,base[k]+ripple*.35,base[k+1]+rearHemWave*.5,base[k+2]-ripple+rearHemWave);
     }
    }
    p.needsUpdate=true;if(refreshNormals)o.geometry.computeVertexNormals();
   }else if(o.userData.hangingSleeve){
    const base=o.userData.basePositions,rings=o.userData.rings,segments=o.userData.segments;
    for(let ring=0;ring<=rings;ring++){
     const v=ring/rings,weight=v*v;
     for(let seg=0;seg<=segments;seg++){
      const k=(ring*(segments+1)+seg)*3,a=seg/segments*Math.PI*2;
      const sway=Math.sin(t*1.3+g.userData.swayOffset+g.userData.baseRotation*12+a*.7)*.0035*weight;
      p.setXYZ(k/3,base[k]+sway,base[k+1],base[k+2]+Math.cos(a)*sway);
     }
    }
    p.needsUpdate=true;if(refreshNormals)o.geometry.computeVertexNormals();
   }
  });
 });
 if(productSpin){const display=realMannequin||boutiqueMannequin;if(display)display.rotation.y+=.008}
 if(renderer&&scene&&camera)renderer.render(scene,camera);
}
$('prev').addEventListener('click',()=>{active=(active+products.length-1)%products.length;renderProduct();highlightRail()});
$('next').addEventListener('click',()=>{active=(active+1)%products.length;renderProduct();highlightRail()});
renderProduct();
const zoomTools=document.createElement('div');zoomTools.className='inspection-zoom';zoomTools.innerHTML='<span>DETAIL VIEW</span><div><button type="button" id="inspectionZoomOut" aria-label="Zoom out">−</button><button type="button" id="inspectionZoomReset" aria-label="Reset zoom">100%</button><button type="button" id="inspectionZoomIn" aria-label="Zoom in">+</button></div>';
$('prev').parentElement.parentElement.insertBefore(zoomTools,$('prev').parentElement);
$('inspectionZoomIn').addEventListener('click',()=>{radius=THREE.MathUtils.clamp(radius-.65,4.1,12.5);updateCamera()});
$('inspectionZoomOut').addEventListener('click',()=>{radius=THREE.MathUtils.clamp(radius+.65,4.1,12.5);updateCamera()});
$('inspectionZoomReset').addEventListener('click',()=>{radius=7.8;updateCamera()});
const inspectButton=document.createElement('button');inspectButton.type='button';inspectButton.id='inspect360';inspectButton.className='outline-btn';inspectButton.textContent='360° VIEW';inspectButton.setAttribute('aria-pressed','false');inspectButton.title='Rotate the selected outfit on the center mannequin';
$('prev').parentElement.insertBefore(inspectButton,$('enquire'));
inspectButton.addEventListener('click',()=>{productSpin=!productSpin;inspectButton.classList.toggle('active',productSpin);inspectButton.textContent=productSpin?'PAUSE 360°':'360° VIEW';inspectButton.setAttribute('aria-pressed',String(productSpin))});
try{buildBoutique()}catch(error){console.error('3D boutique could not start:',error);if(host)host.innerHTML='<div style="padding:2rem;color:#e9e5d9">The 3D showroom needs WebGL and an internet connection. Please try a modern browser.</div>'}

// Fashion studio prototype interactions. Face photo stays local to this browser preview.
const fashionItems=[
 {name:'Sculpted Everyday Shirt',category:'tops',price:'PKR 4,500',icon:'✧'},
 {name:'Relaxed Tailored Trousers',category:'bottoms',price:'PKR 6,200',icon:'▥'},
 {name:'Modern Occasion Dress',category:'dresses',price:'PKR 8,900',icon:'◇'},
 {name:'Soft Structure Jacket',category:'outerwear',price:'PKR 11,500',icon:'⌑'},
 {name:'Essential Cotton Tee',category:'tops',price:'PKR 2,400',icon:'✦'},
 {name:'Wide-Leg Denim',category:'bottoms',price:'PKR 5,800',icon:'▤'},
 {name:'Kids Everyday Set',category:'tops',price:'PKR 3,200',icon:'✦',audience:['kids']},
 {name:'Mini Occasion Dress',category:'dresses',price:'PKR 4,800',icon:'◇',audience:['kids','women']},
 {name:'Junior Denim Jacket',category:'outerwear',price:'PKR 5,400',icon:'⌑',audience:['kids','men']}
];
let chosenGarment=0,chosenCategory='all',chosenAvatar='women',chosenColor='#d7d0c2',chosenSize='M';
function renderGarments(){const term=($('fashionSearch')?.value||'').toLowerCase();const list=$('garmentList');if(!list)return;list.innerHTML='';fashionItems.forEach((item,i)=>{if((chosenCategory==='all'||item.category===chosenCategory)&&(!item.audience||item.audience.includes(chosenAvatar))&&item.name.toLowerCase().includes(term)){const b=document.createElement('button');b.className='garment-card'+(i===chosenGarment?' active':'');const photoSet=['photo-1483985988355-763728e1935b','photo-1490481651871-ab68de25d43d','photo-1529139574466-a303027c1d8b','photo-1539109136881-3be0616acf4b','photo-1503342217505-b0a15ec3261c','photo-1525509811527-7f4f4c7d8f5a'];const photo=photoSet[i%photoSet.length];b.innerHTML='<div class="garment-thumb" style="background-image:linear-gradient(180deg,#10150b00,#10150b55),url(https://images.unsplash.com/'+photo+'?auto=format&fit=crop&w=480&q=80)"></div><strong>'+item.name+'</strong><small>'+item.price+'</small>';b.addEventListener('click',()=>{chosenGarment=i;renderGarments();renderSelected()});list.appendChild(b)}});if(!list.children.length)list.innerHTML='<p class="fit-note">No matching garments. Try another search.</p>'}
function renderSelected(){const p=fashionItems[chosenGarment];if(!$('selectedName'))return;$('selectedName').textContent=p.name;$('studioPrice').textContent=p.price;$('avatarShirt').style.background='linear-gradient(100deg,'+chosenColor+','+chosenColor+'cc 48%,'+chosenColor+'99)';$('studioEnquire').onclick=()=>{const msg='Hello, I am interested in '+p.name+'. Avatar: '+chosenAvatar+'. Color: '+chosenColor+'. Size: '+chosenSize+'. Please share details.';window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank','noopener')};}
if($('avatarChoices')){document.querySelectorAll('[data-avatar]').forEach(b=>b.addEventListener('click',()=>{chosenAvatar=b.dataset.avatar;document.querySelectorAll('[data-avatar]').forEach(x=>x.classList.toggle('active',x===b));$('avatarCaption').textContent=chosenAvatar.toUpperCase()+"'S AVATAR · FRONT VIEW";$('avatarFigure').classList.remove('turn');$('avatarFigure').style.setProperty('--avatar-scale',chosenAvatar==='men'?'1.05':chosenAvatar==='kids'?'.78':'1');renderGarments()}));
 document.querySelectorAll('[data-category]').forEach(b=>b.addEventListener('click',()=>{chosenCategory=b.dataset.category;document.querySelectorAll('[data-category]').forEach(x=>x.classList.toggle('active',x===b));renderGarments()}));
 $('fashionSearch').addEventListener('input',renderGarments);
 document.querySelectorAll('[data-color]').forEach(b=>b.addEventListener('click',()=>{chosenColor=b.dataset.color;document.querySelectorAll('[data-color]').forEach(x=>x.classList.toggle('active',x===b));renderSelected()}));
 document.querySelectorAll('.size').forEach(b=>b.addEventListener('click',()=>{chosenSize=b.textContent;document.querySelectorAll('.size').forEach(x=>x.classList.toggle('active',x===b));}));
 $('rotateAvatar')?.addEventListener('click',()=>$('avatarFigure').classList.toggle('turn'));
 $('faceUpload').addEventListener('change',e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith('image/'))return alert('Please choose an image file.');if(file.size>8*1024*1024)return alert('Please choose a photo under 8 MB.');const reader=new FileReader();reader.onload=()=>{$('facePreview').src=reader.result;$('facePreview').hidden=false;$('faceInitial').hidden=true};reader.readAsDataURL(file)});
 renderGarments();renderSelected();}


// Phase 2: real Three.js mannequin scene (geometry-based 3D prototype).
let fittingScene,fittingCamera,fittingRenderer,fittingModel,fittingShirt,fitSkin,fittingFaceMesh,fittingGarmentGroup,fitScale=1,fitTurn=0;
let fittingFabricMaps=null;
function buildFittingMannequin(){
 const mount=$('avatar3d'); if(!mount||!THREE.WebGLRenderer)return;
 fittingScene=new THREE.Scene();
 fittingScene.background=null;
 fittingCamera=new THREE.PerspectiveCamera(32,1,.1,50);
 fittingCamera.position.set(0,1.45,7.6);
 fittingRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
 fittingRenderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
 fittingRenderer.outputColorSpace=THREE.SRGBColorSpace;
 fittingRenderer.toneMapping=THREE.ACESFilmicToneMapping;
 fittingRenderer.toneMappingExposure=1.2;
 mount.appendChild(fittingRenderer.domElement);
 mount.closest('.avatar-stage')?.classList.add('has-live-avatar');
 fittingScene.add(new THREE.HemisphereLight(0xf4ead7,0x41483d,2.1));
 const key=new THREE.DirectionalLight(0xffe6ca,3.3);key.position.set(-3,5,5);fittingScene.add(key);
 const rim=new THREE.DirectionalLight(0xc4d0a3,2.1);rim.position.set(4,3,-3);fittingScene.add(rim);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(1.55,64),new THREE.MeshStandardMaterial({color:0x9d9a7c,roughness:.75,transparent:true,opacity:.18}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-1.68;fittingScene.add(floor);
 fittingModel=new THREE.Group();fittingScene.add(fittingModel);fittingGarmentGroup=new THREE.Group();fittingModel.add(fittingGarmentGroup);
 const skinMat=new THREE.MeshStandardMaterial({color:0xc99d7e,roughness:.78});
 fitSkin=skinMat;
 const clothMat=new THREE.MeshStandardMaterial({color:0xd7d0c2,roughness:.88});
 fittingShirt=clothMat;
 const darkMat=new THREE.MeshStandardMaterial({color:0x343c34,roughness:.9});
 const add=(geo,mat,pos,scale,rot,region=null)=>{const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(scale)m.scale.set(...scale);if(rot)m.rotation.set(...rot);m.castShadow=true;if(region){m.userData.fitRegion=region;m.userData.fitBasePosition=m.position.clone();m.userData.fitBaseScale=m.scale.clone()}fittingModel.add(m);return m};
 // Head, neck and softly shaped torso.
 add(new THREE.SphereGeometry(.34,40,32),skinMat,[0,1.35,0],[.82,1.12,.82],null,'head');
 // Curved front-hemisphere patch lets the uploaded portrait follow the mannequin head instead of floating as a flat card.
 const faceMat=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide});
 const faceGeo=new THREE.SphereGeometry(.344,48,32,0,Math.PI,.34,1.35);
 fittingFaceMesh=new THREE.Mesh(faceGeo,faceMat);
 fittingFaceMesh.position.set(0,1.35,0); fittingModel.add(fittingFaceMesh); fittingFaceMesh.visible=false;
 add(new THREE.CylinderGeometry(.13,.15,.28,24),skinMat,[0,.99,0]);
 const torsoProfile=[new THREE.Vector2(.19,0),new THREE.Vector2(.29,.10),new THREE.Vector2(.34,.34),new THREE.Vector2(.39,.58),new THREE.Vector2(.47,.82),new THREE.Vector2(.43,.98),new THREE.Vector2(.24,1.08)];
 const torsoGeo=new THREE.LatheGeometry(torsoProfile,48);
 // Keep the lathed body upright: the shoulder line now meets the neck and arm joints,
 // while the narrower lower profile falls naturally toward the waist.
 add(torsoGeo,clothMat,[0,-.12,0],null,null,'torso');
 // Shoulders, articulated upper arms, elbows, forearms and hands.
 add(new THREE.SphereGeometry(.22,32,24),clothMat,[-.43,.72,0],[1.08,.78,.92],null,'shoulder');
 add(new THREE.SphereGeometry(.22,32,24),clothMat,[.43,.72,0],[1.08,.78,.92],null,'shoulder');
 for(const side of [-1,1]){
   // The gentle outward angle keeps the arms clear of the waist and gives garments room at the sides.
   add(new THREE.CapsuleGeometry(.105,.34,10,20),clothMat,[side*.53,.43,.005],[1,1,1],[0,0,side*-.17],'arm');
   add(new THREE.SphereGeometry(.105,24,20),clothMat,[side*.60,.20,.012],[1,1,1],null,'arm');
   add(new THREE.CapsuleGeometry(.092,.34,10,20),clothMat,[side*.65,-.045,.025],[1,1,1],[0,0,side*-.045],'arm');
   add(new THREE.SphereGeometry(.105,24,20),skinMat,[side*.67,-.32,.035],[.82,1.12,.78],null,'hand');
   add(new THREE.CapsuleGeometry(.135,.88,8,18),darkMat,[side*.2,-1.12,0],[1,1,1],null,'leg');
   add(new THREE.SphereGeometry(.16,20,16),darkMat,[side*.2,-1.62,.08],[1,.48,1.45],null,'foot');
 }
 // A subtle plinth shadow and neck detail.
 const collar=add(new THREE.TorusGeometry(.17,.035,12,32),clothMat,[0,.88,0]);collar.rotation.x=Math.PI/2;
 fitResize();
 if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(fitResize);ro.observe(mount)}else{window.addEventListener('resize',fitResize)}
 function draw(){requestAnimationFrame(draw);if(fittingModel)fittingModel.rotation.y+=(fitTurn-fittingModel.rotation.y)*.08;fittingRenderer.render(fittingScene,fittingCamera)}
 draw();
}
function fitResize(){if(!fittingRenderer)return;const el=$('avatar3d');const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);fittingCamera.aspect=w/h;fittingCamera.updateProjectionMatrix();fittingRenderer.setSize(w,h,false)}
function renderFittingGarment(){
 if(!fittingGarmentGroup||!fittingModel)return;
 while(fittingGarmentGroup.children.length){
  const child=fittingGarmentGroup.children[0];
  fittingGarmentGroup.remove(child);
  child.traverse?.(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()});
 }
 const item=fashionItems[chosenGarment]||fashionItems[0];
 if(!fittingFabricMaps){
  // Reuse one subtle woven texture pair across outfit changes; materials can be
  // disposed on re-render without repeatedly allocating canvas textures.
  fittingFabricMaps={color:wovenFabricTexture(23),bump:wovenBumpTexture(23)};
  fittingFabricMaps.color.repeat.set(2.1,2.1);
  fittingFabricMaps.bump.repeat.set(2.1,2.1);
  fittingFabricMaps.color.anisotropy=8;
  fittingFabricMaps.bump.anisotropy=8;
 }
 const fabric=new THREE.MeshPhysicalMaterial({
  color:chosenColor,map:fittingFabricMaps.color,bumpMap:fittingFabricMaps.bump,bumpScale:.009,
  roughness:.9,metalness:0,clearcoat:.035,clearcoatRoughness:.92,
  sheen:.12,sheenRoughness:.95,sheenColor:new THREE.Color(chosenColor),
  side:THREE.DoubleSide
 });
 const trim=new THREE.MeshStandardMaterial({color:0xe8ddca,roughness:.7});
 const add=(geometry,material,position,scale,rotation)=>{
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(...position);
  if(scale)mesh.scale.set(...scale);if(rotation)mesh.rotation.set(...rotation);
  mesh.castShadow=true;mesh.receiveShadow=true;fittingGarmentGroup.add(mesh);return mesh;
 };
 const seam=(points,radius=.009,material=trim)=>{
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(curve,28,radius,8,false),material,[0,0,0]);
 };
 // Raised, bevelled fabric gives the selected piece visible thickness and catches the studio lights.
 if(item.category==='dresses'){
  // Fitted bodice: shaped shoulders, a defined waist and a softly curved neckline.
  const bodice=new THREE.Shape();
  bodice.moveTo(-.27,.78);
  bodice.quadraticCurveTo(-.18,.86,-.105,.82);
  bodice.quadraticCurveTo(0,.77,.105,.82);
  bodice.quadraticCurveTo(.18,.86,.27,.78);
  bodice.bezierCurveTo(.25,.52,.205,.23,.17,-.12);
  bodice.quadraticCurveTo(0,-.19,-.17,-.12);
  bodice.bezierCurveTo(-.205,.23,-.25,.52,-.27,.78);
  add(new THREE.ExtrudeGeometry(bodice,{depth:.065,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.018,bevelThickness:.012}),fabric,[0,0,.225]);
  // A radial skirt profile creates a real waist-to-hem flare instead of a straight cone.
  const skirtProfile=[
   new THREE.Vector2(.49,-.62),new THREE.Vector2(.475,-.54),
   new THREE.Vector2(.425,-.39),new THREE.Vector2(.345,-.23),
   new THREE.Vector2(.275,-.08),new THREE.Vector2(.245,.08)
  ];
  add(new THREE.LatheGeometry(skirtProfile,64),fabric,[0,-.57,0],[1,1,.78]);
  add(new THREE.TorusGeometry(.252,.018,10,56),trim,[0,-.67,.01]);
  // Narrow shoulder straps and a curved neckline finish the upper edge.
  seam([[-.205,.78,.255],[-.19,.88,.25],[-.12,.91,.25]],.018,fabric);
  seam([[.205,.78,.255],[.19,.88,.25],[.12,.91,.25]],.018,fabric);
  seam([[-.12,.82,.292],[0,.77,.30],[.12,.82,.292]],.009,trim);
  // Vertical princess seams taper into the waist before following the skirt flare.
  for(const side of [-1,1]){
   seam([[side*.105,.68,.294],[side*.13,.35,.296],[side*.15,.02,.29],[side*.19,-.28,.27],[side*.31,-.7,.24],[side*.43,-1.12,.20]],.006,trim);
   seam([[side*.18,-.17,.285],[side*.27,-.42,.27],[side*.37,-.72,.24],[side*.47,-1.12,.18]],.005,fabric);
  }
  seam([[-.48,-1.13,.08],[0,-1.16,.20],[.48,-1.13,.08]],.009,trim);
 }else if(item.category==='bottoms'){
  // Tailored trouser legs with a gentle taper, separate leg volumes and a clean central rise.
  for(const side of [-1,1]){
   const leg=new THREE.Shape();
   leg.moveTo(side*.055,-.52);leg.lineTo(side*.255,-.52);
   leg.quadraticCurveTo(side*.27,-.9,side*.255,-1.22);
   leg.quadraticCurveTo(side*.24,-1.49,side*.225,-1.56);
   leg.lineTo(side*.075,-1.56);
   leg.quadraticCurveTo(side*.09,-1.18,side*.105,-.88);
   leg.closePath();
   add(new THREE.ExtrudeGeometry(leg,{depth:.11,bevelEnabled:true,bevelSegments:3,bevelSize:.018,bevelThickness:.012}),fabric,[0,0,.13]);
   seam([[side*.11,-.64,.255],[side*.12,-.98,.255],[side*.15,-1.28,.245],[side*.15,-1.52,.24]],.006,trim);
   seam([[side*.225,-1.55,.22],[side*.15,-1.57,.24],[side*.075,-1.55,.22]],.008,trim);
   // Pressed front crease and discreet side pocket.
   seam([[side*.19,-.72,.255],[side*.2,-1.04,.255],[side*.2,-1.38,.25]],.004,trim);
   seam([[side*.09,-.61,.25],[side*.16,-.68,.26],[side*.23,-.62,.25]],.006,trim);
  }
  add(new THREE.BoxGeometry(.47,.12,.23),fabric,[0,-.49,.12]);
  add(new THREE.BoxGeometry(.49,.075,.035),trim,[0,-.55,.26]);
  seam([[-.04,-.56,.285],[0,-.69,.285],[.04,-.56,.285]],.006,trim);
  for(const side of [-1,1])add(new THREE.BoxGeometry(.035,.105,.035),trim,[side*.205,-.49,.265]);
 }else{
  const shirtShape=new THREE.Shape();
  // Curved shoulder slope, shaped side seams and a gently rounded hem follow the torso silhouette.
  shirtShape.moveTo(-.43,.75);
  shirtShape.bezierCurveTo(-.36,.82,-.29,.88,-.22,.88);
  shirtShape.quadraticCurveTo(-.11,.79,0,.79);
  shirtShape.quadraticCurveTo(.11,.79,.22,.88);
  shirtShape.bezierCurveTo(.29,.88,.36,.82,.43,.75);
  shirtShape.bezierCurveTo(.39,.57,.35,.35,.30,.16);
  shirtShape.quadraticCurveTo(.28,-.06,.25,-.27);
  shirtShape.quadraticCurveTo(0,-.31,-.25,-.27);
  shirtShape.quadraticCurveTo(-.28,-.06,-.30,.16);
  shirtShape.bezierCurveTo(-.35,.35,-.39,.57,-.43,.75);
  add(new THREE.ExtrudeGeometry(shirtShape,{depth:.055,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.018,bevelThickness:.012}),fabric,[0,0,.235]);
  // Soft sleeve volumes and shoulder seams make the silhouette read as a garment, not a flat decal.
  for(const side of [-1,1]){
   add(new THREE.CapsuleGeometry(.105,.36,6,12),fabric,[side*.47,.48,.19],[1.05,.72,.82],[0,0,side*.2]);
   seam([[side*.22,.83,.29],[side*.34,.69,.3],[side*.43,.53,.29]],.008,trim);
   seam([[side*.29,.13,.29],[side*.26,-.06,.29],[side*.25,-.25,.29]],.006,trim);
  }
  seam([[0,.73,.302],[0,.4,.306],[0,.12,.306],[0,-.24,.3]],.006,trim);
  seam([[-.25,-.245,.286],[0,-.265,.30],[.25,-.245,.286]],.007,trim);
  seam([[-.30,.16,.292],[-.27,-.03,.30],[-.25,-.25,.286]],.005,trim);
  seam([[.30,.16,.292],[.27,-.03,.30],[.25,-.25,.286]],.005,trim);
  // Subtle drape lines run from the chest toward the waist.
  for(const side of [-1,1]){
   seam([[side*.12,.3,.305],[side*.18,.08,.306],[side*.2,-.17,.3]],.005,fabric);
  }
  if(chosenAvatar==='men'&&item.category!=='outerwear'){
    // A crisp shirt collar, button stand and chest pocket create a recognisable menswear finish.
    const collar=new THREE.Shape();
    collar.moveTo(-.17,.77);collar.lineTo(-.045,.68);collar.lineTo(-.015,.79);collar.lineTo(-.105,.87);collar.closePath();
    add(new THREE.ExtrudeGeometry(collar,{depth:.025,bevelEnabled:true,bevelSegments:2,bevelSize:.004,bevelThickness:.003}),trim,[-.015,0,.305]);
    add(new THREE.ExtrudeGeometry(collar,{depth:.025,bevelEnabled:true,bevelSegments:2,bevelSize:.004,bevelThickness:.003}),trim,[.015,0,.305],[-1,1,1]);
    seam([[0,.66,.326],[0,.4,.326],[0,.12,.326],[0,-.22,.32]],.008,trim);
    for(const y of [.52,.34,.16,-.02,-.20])add(new THREE.SphereGeometry(.012,12,10),trim,[.018,y,.337]);
    seam([[.19,.48,.31],[.29,.46,.31],[.29,.30,.31],[.19,.30,.31],[.19,.48,.31]],.006,trim);
   }else if(chosenAvatar==='women'){
    // Softer neckline and shaped waist darts give women's tops a separate tailored silhouette.
    seam([[-.18,.78,.31],[-.12,.70,.315],[0,.67,.32],[.12,.70,.315],[.18,.78,.31]],.012,trim);
    for(const side of [-1,1]){
     seam([[side*.13,.22,.31],[side*.16,.02,.315],[side*.19,-.20,.30]],.006,trim);
     seam([[side*.31,.39,.30],[side*.28,.14,.31],[side*.25,-.12,.30]],.005,fabric);
    }
    seam([[-.22,-.23,.30],[0,-.26,.315],[.22,-.23,.30]],.009,trim);
   }
   if(item.category==='outerwear'){
   // A recessed centre opening and two shaped front facings give the jacket a layered open-front read.
   const facingMat=new THREE.MeshStandardMaterial({color:0x4a4035,roughness:.9,side:THREE.DoubleSide});
   const opening=new THREE.Shape();
   opening.moveTo(-.075,.66);opening.quadraticCurveTo(0,.58,.075,.66);
   opening.lineTo(.065,-.2);opening.quadraticCurveTo(0,-.24,-.065,-.2);opening.closePath();
   add(new THREE.ExtrudeGeometry(opening,{depth:.012,bevelEnabled:true,bevelSegments:2,bevelSize:.004,bevelThickness:.004}),facingMat,[0,0,.297]);
   const lapel=new THREE.Shape();
   lapel.moveTo(0,.79);lapel.quadraticCurveTo(.13,.74,.235,.66);
   lapel.lineTo(.105,.27);lapel.lineTo(.018,.43);lapel.closePath();
   add(new THREE.ExtrudeGeometry(lapel,{depth:.026,bevelEnabled:true,bevelSegments:3,bevelSize:.009,bevelThickness:.007}),trim,[-.145,0,.307]);
   add(new THREE.ExtrudeGeometry(lapel,{depth:.026,bevelEnabled:true,bevelSegments:3,bevelSize:.009,bevelThickness:.007}),trim,[.145,0,.307],[ -1,1,1]);
   // Men's formal option: a fitted waistcoat sits visibly beneath the open jacket.
   if(chosenAvatar==='men'){
    const vestMat=new THREE.MeshStandardMaterial({color:0x554a3d,roughness:.88,side:THREE.DoubleSide});
    const vest=new THREE.Shape();
    vest.moveTo(-.115,.58);vest.lineTo(-.055,.49);vest.lineTo(0,.42);vest.lineTo(.055,.49);vest.lineTo(.115,.58);
    vest.lineTo(.12,.02);vest.quadraticCurveTo(0,-.09,-.12,.02);vest.closePath();
    add(new THREE.ExtrudeGeometry(vest,{depth:.014,bevelEnabled:true,bevelSegments:2,bevelSize:.006,bevelThickness:.004}),vestMat,[0,0,.315]);
    seam([[-.11,.55,-.0],[0,.42,0],[.11,.55,0]],.006,trim);
    for(const y of [.31,.17,.03])add(new THREE.SphereGeometry(.014,12,10),trim,[.025,y,.345]);
    seam([[-.12,.02,.34],[0,-.015,.35],[.12,.02,.34]],.006,trim);
   }
   // Lapel roll and front-edge stitching define the jacket opening.
   seam([[-.12,.67,.342],[-.09,.46,.344],[-.07,.22,.34],[-.08,-.2,.33]],.007,trim);
   seam([[.12,.67,.342],[.09,.46,.344],[.07,.22,.34],[.08,-.2,.33]],.007,trim);
   for(let y of [.45,.22,-.01])add(new THREE.SphereGeometry(.025,16,12),trim,[.14,y,.34]);
  }else{
   for(let y of [.42,.18,-.06])add(new THREE.SphereGeometry(.018,12,10),trim,[.025,y,.33]);
  }
 }
 // Kid-specific finishing details keep the collection distinct from scaled adult garments.
 if(chosenAvatar==='kids'){
  if(item.category==='tops'||item.category==='outerwear'){
   add(new THREE.BoxGeometry(.15,.12,.025),trim,[-.16,.39,.315]);
   seam([[-.25,-.18,.30],[0,-.20,.31],[.25,-.18,.30]],.009,trim);
  }else if(item.category==='dresses'){
   add(new THREE.TorusGeometry(.245,.012,8,48),trim,[0,-.58,.012]);
   add(new THREE.SphereGeometry(.035,16,12),trim,[0,.46,.31]);
  }else if(item.category==='bottoms'){
   for(const side of [-1,1])add(new THREE.BoxGeometry(.10,.075,.025),trim,[side*.17,-.78,.27]);
  }
 }
}
function updateFittingAvatar(){
 if(!fittingModel)return;
 const profiles={
  women:{height:1,torso:[1.025,1,1],shoulder:[.94,1,1],armX:.96,armY:1,head:[1,1,1],legY:1,footY:1,hand:[1,1,1],garmentX:1.0,garmentY:1},
  men:{height:1.05,torso:[1.08,1.015,1],shoulder:[1.12,1,1],armX:1.07,armY:1,head:[1,1,1],legY:1,footY:1,hand:[1,1,1],garmentX:1.08,garmentY:1},
  kids:{height:.78,torso:[.91,.96,.92],shoulder:[.9,.94,.92],armX:.88,armY:.9,head:[1.12,1.12,1.12],legY:.82,footY:.9,hand:[1.02,1.02,1.02],garmentX:.91,garmentY:.91}
 };
 const profile=profiles[chosenAvatar]||profiles.women;
 fittingModel.scale.setScalar(profile.height);
 fittingModel.traverse(object=>{
  const region=object.userData?.fitRegion,base=object.userData?.fitBasePosition,baseScale=object.userData?.fitBaseScale;
  if(!region||!base||!baseScale)return;
  object.position.copy(base);object.scale.copy(baseScale);
  if(region==='head')object.scale.set(baseScale.x*profile.head[0],baseScale.y*profile.head[1],baseScale.z*profile.head[2]);
   if(region==='hand')object.scale.set(baseScale.x*profile.hand[0],baseScale.y*profile.hand[1],baseScale.z*profile.hand[2]);
   if(region==='leg')object.scale.y=baseScale.y*profile.legY;
   if(region==='foot')object.scale.y=baseScale.y*profile.footY;
   if(region==='torso')object.scale.set(baseScale.x*profile.torso[0],baseScale.y*profile.torso[1],baseScale.z*profile.torso[2]);
  if(region==='shoulder')object.scale.set(baseScale.x*profile.shoulder[0],baseScale.y*profile.shoulder[1],baseScale.z*profile.shoulder[2]);
  if(region==='arm'){object.position.x=base.x*profile.armX;object.scale.y=baseScale.y*profile.armY;}
   if(region==='leg')object.position.y=base.y+(profile.legY-1)*.22;
   if(region==='foot')object.position.y=base.y+(profile.footY-1)*.12;
 });
 fittingGarmentGroup.scale.set(profile.garmentX,profile.garmentY,1);
 fittingShirt.color.set(chosenColor);
 fittingModel.rotation.y=0;fitTurn=0;
 renderFittingGarment();
}
const originalRenderSelected=renderSelected;
renderSelected=function(){originalRenderSelected();if(fittingShirt)fittingShirt.color.set(chosenColor);renderFittingGarment()};
const originalAvatarSetup=document.querySelectorAll('[data-avatar]');
document.querySelectorAll('[data-avatar]').forEach(b=>b.addEventListener('click',()=>updateFittingAvatar()));
const viewAngles={front:0,side:Math.PI/2,back:Math.PI};
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{
 fitTurn=viewAngles[b.dataset.view]??0;
 document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x===b));
 $('avatarCaption').textContent=chosenAvatar.toUpperCase()+"'S AVATAR · "+b.dataset.view.toUpperCase()+" VIEW";
}));
let uploadedFaceImage=null,faceZoom=1,faceVertical=0;
function renderFaceTexture(){
 if(!uploadedFaceImage||!fittingFaceMesh)return;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,512,512);
 ctx.save();ctx.beginPath();ctx.ellipse(256,256,226,250,0,0,Math.PI*2);ctx.clip();
 const scale=Math.max(450/uploadedFaceImage.width,510/uploadedFaceImage.height)*faceZoom,w=uploadedFaceImage.width*scale,h=uploadedFaceImage.height*scale;
 ctx.drawImage(uploadedFaceImage,(512-w)/2,(512-h)/2+faceVertical,w,h);ctx.restore();
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 if(fittingFaceMesh.material.map)fittingFaceMesh.material.map.dispose();
 fittingFaceMesh.material.map=texture;fittingFaceMesh.material.needsUpdate=true;fittingFaceMesh.visible=true;
}
$('faceUpload')?.addEventListener('change',e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(!file.type.startsWith('image/')){alert('Please choose an image file.');e.target.value='';return}
 if(file.size>8*1024*1024){alert('Please choose a photo under 8 MB.');e.target.value='';return}
 const image=new Image();
 image.onload=()=>{
  uploadedFaceImage=image;faceZoom=1;faceVertical=0;
  $('faceZoom').value='1';$('faceVertical').value='0';
  renderFaceTexture();$('removeFace').hidden=false;$('faceAdjust').hidden=false;
  $('avatarCaption').textContent=chosenAvatar.toUpperCase()+"'S AVATAR · PHOTO PREVIEW";
  URL.revokeObjectURL(image.src);
 };
 image.onerror=()=>{alert('Could not read this photo. Please try another image.');URL.revokeObjectURL(image.src)};
 image.src=URL.createObjectURL(file);
});
$('faceZoom')?.addEventListener('input',e=>{faceZoom=Number(e.target.value);renderFaceTexture()});
$('faceVertical')?.addEventListener('input',e=>{faceVertical=Number(e.target.value);renderFaceTexture()});
$('removeFace')?.addEventListener('click',()=>{
 uploadedFaceImage=null;
 if(fittingFaceMesh){if(fittingFaceMesh.material.map)fittingFaceMesh.material.map.dispose();fittingFaceMesh.material.map=null;fittingFaceMesh.material.needsUpdate=true;fittingFaceMesh.visible=false}
 $('faceUpload').value='';$('removeFace').hidden=true;$('faceAdjust').hidden=true;$('facePreview').hidden=true;$('faceInitial').hidden=false;
 $('avatarCaption').textContent=chosenAvatar.toUpperCase()+"'S AVATAR · FRONT VIEW";
});
const avatarMount=$('avatar3d');let avatarDrag=false,avatarLastX=0;
avatarMount?.addEventListener('pointerdown',e=>{avatarDrag=true;avatarLastX=e.clientX;avatarMount.setPointerCapture?.(e.pointerId)});
avatarMount?.addEventListener('pointermove',e=>{if(!avatarDrag)return;fitTurn+=(e.clientX-avatarLastX)*.012;avatarLastX=e.clientX});
['pointerup','pointercancel','lostpointercapture'].forEach(type=>avatarMount?.addEventListener(type,()=>{avatarDrag=false}));
try{buildFittingMannequin();updateFittingAvatar()}catch(err){console.warn('3D fitting mannequin unavailable',err);const m=$('avatar3d');if(m)m.innerHTML='<p class="fit-note">3D preview is unavailable in this browser. Please enable WebGL.</p>'}
