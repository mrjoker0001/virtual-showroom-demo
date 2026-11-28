import * as THREE from 'three';

const products=[
 {name:'The Form Overcoat',category:'SIGNATURE / OUTERWEAR',ref:'AT-001',price:'PKR 24,500',desc:'A considered silhouette with a soft structure and timeless finish.',color:0x89836f,swatch:'linear-gradient(120deg,#827c68,#b3a58d 48%,#4c5042)'},
 {name:'Sculpted Day Bag',category:'OBJECTS / LEATHER',ref:'AT-002',price:'PKR 18,900',desc:'A minimal everyday object, shaped around thoughtful details.',color:0x6e5745,swatch:'linear-gradient(120deg,#49382e,#a17b5c 55%,#342820)'},
 {name:'Contour Knit',category:'ESSENTIALS / KNITWEAR',ref:'AT-003',price:'PKR 9,800',desc:'Soft texture and clean lines create an easy, elevated essential.',color:0x9a9b83,swatch:'linear-gradient(120deg,#a9aa91,#d1cbb5 55%,#777a63)'},
 {name:'Forma Lounge Chair',category:'STUDIO / LIVING',ref:'AT-004',price:'PKR 42,000',desc:'An architectural accent that brings calm character to a room.',color:0x756d59,swatch:'linear-gradient(120deg,#5c5749,#aaa087 55%,#36372e)'}
];
let active=0;
const $=id=>document.getElementById(id);
function renderProduct(){
 const p=products[active];
 $('category').textContent=p.category;$('product-name').innerHTML=p.name.replace(' ','<br>');
 $('product-description').textContent=p.desc;$('product-ref').textContent=p.ref;$('product-price').textContent=p.price;
 $('swatch').style.background=p.swatch;
 $('enquire').href='https://wa.me/?text='+encodeURIComponent('Hello, I am interested in '+p.name+' ('+p.ref+'). Please share more details.');
 document.querySelector('.product-count').innerHTML='0<span>'+(active+1)+'</span> — 04';
}
$('prev').addEventListener('click',()=>{active=(active+3)%4;renderProduct();highlightProduct()});
$('next').addEventListener('click',()=>{active=(active+1)%4;renderProduct();highlightProduct()});
renderProduct();

const host=$('scene');
let scene,camera,renderer,raycaster,mouse,items=[],targetRotation=-.35,dragging=false,lastX=0;
function init(){
 if(!host)return;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x20271f);scene.fog=new THREE.Fog(0x20271f,9,19);
 camera=new THREE.PerspectiveCamera(38,host.clientWidth/host.clientHeight,.1,100);camera.position.set(0,3.3,9.5);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xd9d4bd,0x333b30,2));
 const key=new THREE.DirectionalLight(0xffe6bd,3.2);key.position.set(-4,8,5);key.castShadow=true;scene.add(key);
 const fill=new THREE.PointLight(0xb4bd91,35,12);fill.position.set(4,3,1);scene.add(fill);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.MeshStandardMaterial({color:0x55594a,roughness:.8}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;scene.add(floor);
 const back=new THREE.Mesh(new THREE.BoxGeometry(12,6,.25),new THREE.MeshStandardMaterial({color:0x343c30,roughness:.9}));back.position.set(0,2.9,-3);scene.add(back);
 const platformMat=new THREE.MeshStandardMaterial({color:0x8a866f,roughness:.5,metalness:.08});
 const platform=new THREE.Mesh(new THREE.CylinderGeometry(2.7,2.9,.18,64),platformMat);platform.position.y=.08;platform.receiveShadow=true;platform.castShadow=true;scene.add(platform);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(2.35,.012,8,100),new THREE.MeshStandardMaterial({color:0xc0b58e,metalness:.5,roughness:.4}));ring.rotation.x=Math.PI/2;ring.position.y=.18;scene.add(ring);
 // Four stylized display pieces around the gallery plinth.
 const mats=products.map(p=>new THREE.MeshStandardMaterial({color:p.color,roughness:.48,metalness:.04}));
 const coat=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(.78,1.35,.24),mats[0]);body.position.y=1.25;coat.add(body);
 const shoulders=new THREE.Mesh(new THREE.BoxGeometry(1.15,.22,.28),mats[0]);shoulders.position.y=1.83;coat.add(shoulders);
 const sleeveGeo=new THREE.CylinderGeometry(.12,.16,.95,16);
 for(const x of [-.48,.48]){const s=new THREE.Mesh(sleeveGeo,mats[0]);s.position.set(x,1.25,0);s.rotation.z=x*.5;coat.add(s)}
 const collar=new THREE.Mesh(new THREE.ConeGeometry(.2,.35,4),new THREE.MeshStandardMaterial({color:0xccc2a7}));collar.position.set(0,1.95,.08);coat.add(collar);
 coat.position.set(-1.45,.2,0);coat.rotation.y=.35;coat.traverse(o=>{if(o.isMesh){o.castShadow=true;o.userData.product=0}});scene.add(coat);items.push(coat);
 const bag=new THREE.Group();const bagBody=new THREE.Mesh(new THREE.BoxGeometry(.85,.72,.32),mats[1]);bagBody.position.y=.65;bag.add(bagBody);const handle=new THREE.Mesh(new THREE.TorusGeometry(.25,.055,12,32,Math.PI),mats[1]);handle.position.set(0,1.12,0);handle.rotation.z=Math.PI;bag.add(handle);bag.position.set(1.45,.2,.1);bag.traverse(o=>{if(o.isMesh){o.castShadow=true;o.userData.product=1}});scene.add(bag);items.push(bag);
 const knit=new THREE.Group();const torso=new THREE.Mesh(new THREE.CylinderGeometry(.42,.5,1.1,24),mats[2]);torso.position.y=.75;knit.add(torso);const neck=new THREE.Mesh(new THREE.TorusGeometry(.2,.07,12,32),mats[2]);neck.position.y=1.33;knit.add(neck);knit.position.set(0,.2,-1.65);knit.scale.set(.82,.9,.82);knit.traverse(o=>{if(o.isMesh){o.castShadow=true;o.userData.product=2}});scene.add(knit);items.push(knit);
 const chair=new THREE.Group();const seat=new THREE.Mesh(new THREE.BoxGeometry(1.1,.22,.9),mats[3]);seat.position.y=.62;chair.add(seat);const backrest=new THREE.Mesh(new THREE.BoxGeometry(1.1,1,.2),mats[3]);backrest.position.set(0,1.12,-.34);chair.add(backrest);for(const x of [-.42,.42])for(const z of [-.32,.32]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.62,10),new THREE.MeshStandardMaterial({color:0x34372d}));leg.position.set(x,.31,z);chair.add(leg)}chair.position.set(0,.2,1.65);chair.rotation.y=-.25;chair.traverse(o=>{if(o.isMesh){o.castShadow=true;o.userData.product=3}});scene.add(chair);items.push(chair);
 const archMat=new THREE.MeshStandardMaterial({color:0x777b64,roughness:.8});
 for(let i=0;i<3;i++){const pillar=new THREE.Mesh(new THREE.BoxGeometry(.16,3.8,.18),archMat);pillar.position.set(-3.3+i*3.3,1.9,-2.65);scene.add(pillar)}
 raycaster=new THREE.Raycaster();mouse=new THREE.Vector2();
 renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)});
 renderer.domElement.addEventListener('pointermove',e=>{if(dragging){targetRotation+=(e.clientX-lastX)*.006;lastX=e.clientX}});
 renderer.domElement.addEventListener('pointerup',e=>{dragging=false;const rect=renderer.domElement.getBoundingClientRect();mouse.x=((e.clientX-rect.left)/rect.width)*2-1;mouse.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(mouse,camera);const hit=raycaster.intersectObjects(scene.children,true).find(h=>h.object.userData.product!==undefined);if(hit){active=hit.object.userData.product;renderProduct();highlightProduct()}});
 renderer.domElement.addEventListener('wheel',e=>{camera.position.z=THREE.MathUtils.clamp(camera.position.z+e.deltaY*.008,6.5,13);e.preventDefault()},{passive:false});
 window.addEventListener('resize',resize);animate();
}
function highlightProduct(){items.forEach((item,i)=>{item.scale.setScalar(i===active?1.08:1)})}
function resize(){if(!renderer||!host.clientWidth)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight)}
function animate(){requestAnimationFrame(animate);scene.rotation.y+=(targetRotation-scene.rotation.y)*.035;items.forEach((item,i)=>{item.position.y=.2+Math.sin(Date.now()*.0008+i)*.025});renderer.render(scene,camera)}
try{init()}catch(error){console.error('3D showroom could not start:',error);host.innerHTML='<div style="padding:2rem;color:#e9e5d9">The 3D preview needs WebGL and an internet connection. Please try a modern browser.</div>'}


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
let fittingScene,fittingCamera,fittingRenderer,fittingModel,fittingShirt,fitSkin,fittingFaceMesh,fitScale=1,fitTurn=0;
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
 fittingScene.add(new THREE.HemisphereLight(0xf4ead7,0x41483d,2.1));
 const key=new THREE.DirectionalLight(0xffe6ca,3.3);key.position.set(-3,5,5);fittingScene.add(key);
 const rim=new THREE.DirectionalLight(0xc4d0a3,2.1);rim.position.set(4,3,-3);fittingScene.add(rim);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(1.55,64),new THREE.MeshStandardMaterial({color:0x9d9a7c,roughness:.75,transparent:true,opacity:.18}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-1.68;fittingScene.add(floor);
 fittingModel=new THREE.Group();fittingScene.add(fittingModel);
 const skinMat=new THREE.MeshStandardMaterial({color:0xc99d7e,roughness:.78});
 fitSkin=skinMat;
 const clothMat=new THREE.MeshStandardMaterial({color:0xd7d0c2,roughness:.88});
 fittingShirt=clothMat;
 const darkMat=new THREE.MeshStandardMaterial({color:0x343c34,roughness:.9});
 const add=(geo,mat,pos,scale,rot)=>{const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(scale)m.scale.set(...scale);if(rot)m.rotation.set(...rot);m.castShadow=true;fittingModel.add(m);return m};
 // Head, neck and softly shaped torso.
 add(new THREE.SphereGeometry(.34,40,32),skinMat,[0,1.35,0],[.82,1.12,.82]);
 const faceMat=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide});
 fittingFaceMesh=new THREE.Mesh(new THREE.PlaneGeometry(.39,.49),faceMat);
 fittingFaceMesh.position.set(0,1.36,.276); fittingModel.add(fittingFaceMesh); fittingFaceMesh.visible=false;
 add(new THREE.CylinderGeometry(.13,.15,.28,24),skinMat,[0,.99,0]);
 const torsoProfile=[new THREE.Vector2(.18,0),new THREE.Vector2(.31,.12),new THREE.Vector2(.39,.48),new THREE.Vector2(.48,.88),new THREE.Vector2(.43,1.05),new THREE.Vector2(.2,1.12)];
 const torsoGeo=new THREE.LatheGeometry(torsoProfile,40);
 const torso=add(torsoGeo,clothMat,[0,-.12,0]);torso.rotation.z=Math.PI;
 // Shoulders, arms and hands.
 add(new THREE.SphereGeometry(.22,24,20),clothMat,[-.43,.72,0],[1.05,.75,.9]);
 add(new THREE.SphereGeometry(.22,24,20),clothMat,[.43,.72,0],[1.05,.75,.9]);
 for(const side of [-1,1]){
   add(new THREE.CapsuleGeometry(.105,.72,8,16),clothMat,[side*.59,.18,0],[1,1,1],[0,0,side*-.09]);
   add(new THREE.SphereGeometry(.115,20,16),skinMat,[side*.65,-.34,0],[.82,1.15,.75]);
   add(new THREE.CapsuleGeometry(.135,.88,8,18),darkMat,[side*.2,-1.12,0],[1,1,1]);
   add(new THREE.SphereGeometry(.16,20,16),darkMat,[side*.2,-1.62,.08],[1,.48,1.45]);
 }
 // A subtle plinth shadow and neck detail.
 const collar=add(new THREE.TorusGeometry(.17,.035,12,32),clothMat,[0,.88,0]);collar.rotation.x=Math.PI/2;
 fitResize();
 if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(fitResize);ro.observe(mount)}else{window.addEventListener('resize',fitResize)}
 function draw(){requestAnimationFrame(draw);if(fittingModel)fittingModel.rotation.y+=(fitTurn-fittingModel.rotation.y)*.08;fittingRenderer.render(fittingScene,fittingCamera)}
 draw();
}
function fitResize(){if(!fittingRenderer)return;const el=$('avatar3d');const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);fittingCamera.aspect=w/h;fittingCamera.updateProjectionMatrix();fittingRenderer.setSize(w,h,false)}
function updateFittingAvatar(){
 if(!fittingModel)return;
 fittingModel.scale.setScalar(chosenAvatar==='kids'?.78:chosenAvatar==='men'?1.05:1);
 fittingShirt.color.set(chosenColor);
 fittingModel.rotation.y=0;fitTurn=0;
}
const originalRenderSelected=renderSelected;
renderSelected=function(){originalRenderSelected();if(fittingShirt)fittingShirt.color.set(chosenColor)};
const originalAvatarSetup=document.querySelectorAll('[data-avatar]');
document.querySelectorAll('[data-avatar]').forEach(b=>b.addEventListener('click',()=>updateFittingAvatar()));
const viewAngles={front:0,side:Math.PI/2,back:Math.PI};
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{
 fitTurn=viewAngles[b.dataset.view]??0;
 document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x===b));
 $('avatarCaption').textContent=chosenAvatar.toUpperCase()+"'S AVATAR · "+b.dataset.view.toUpperCase()+" VIEW";
}));
$('faceUpload')?.addEventListener('change',e=>{
 const file=e.target.files?.[0]; if(!file||!file.type.startsWith('image/'))return;
 if(file.size>8*1024*1024){alert('Please choose a photo under 8 MB.');e.target.value='';return}
 const image=new Image();
 image.onload=()=>{
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,512,512);
  ctx.save();ctx.beginPath();ctx.ellipse(256,256,218,250,0,0,Math.PI*2);ctx.clip();
  const scale=Math.max(440/image.width,500/image.height),w=image.width*scale,h=image.height*scale;
  ctx.drawImage(image,(512-w)/2,(512-h)/2,w,h);ctx.restore();
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  if(fittingFaceMesh.material.map)fittingFaceMesh.material.map.dispose();
  fittingFaceMesh.material.map=texture;fittingFaceMesh.material.needsUpdate=true;fittingFaceMesh.visible=true;
  $('removeFace').hidden=false;
  $('avatarCaption').textContent=chosenAvatar.toUpperCase()+"'S AVATAR · PHOTO PREVIEW";
  URL.revokeObjectURL(image.src);
 };
 image.onerror=()=>alert('Could not read this photo. Please try another image.');
 image.src=URL.createObjectURL(file);
});
$('removeFace')?.addEventListener('click',()=>{
 if(fittingFaceMesh){if(fittingFaceMesh.material.map)fittingFaceMesh.material.map.dispose();fittingFaceMesh.material.map=null;fittingFaceMesh.material.needsUpdate=true;fittingFaceMesh.visible=false}
 $('faceUpload').value='';$('removeFace').hidden=true;$('facePreview').hidden=true;$('faceInitial').hidden=false;
});
const avatarMount=$('avatar3d');let avatarDrag=false,avatarLastX=0;
avatarMount?.addEventListener('pointerdown',e=>{avatarDrag=true;avatarLastX=e.clientX;avatarMount.setPointerCapture?.(e.pointerId)});
avatarMount?.addEventListener('pointermove',e=>{if(!avatarDrag)return;fitTurn+=(e.clientX-avatarLastX)*.012;avatarLastX=e.clientX});
['pointerup','pointercancel','lostpointercapture'].forEach(type=>avatarMount?.addEventListener(type,()=>{avatarDrag=false}));
try{buildFittingMannequin();updateFittingAvatar()}catch(err){console.warn('3D fitting mannequin unavailable',err);const m=$('avatar3d');if(m)m.innerHTML='<p class="fit-note">3D preview is unavailable in this browser. Please enable WebGL.</p>'}
