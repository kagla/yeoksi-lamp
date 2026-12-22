// 조명 3D 장면. 모양은 SH, 크기는 이 파일의 숫자로 정한다. 빌드: npm install && npm run build
import * as T from 'three';
const V=(a)=>a.map(p=>new T.Vector2(...p));
const SH={
 moon:[...Array(41)].map((_,i)=>{const a=(1-i/40)*1.51+.02;return new T.Vector2(Math.cos(a),Math.sin(a)*.86)}).concat([...Array(41)].map((_,i)=>{const a=i/40*1.51+.02;return new T.Vector2(Math.cos(a)*.972,Math.sin(a)*.832)})),
 cone:V([[.12,1],[.17,.99],[.98,.02],[.955,.02],[.15,.955],[.12,.96]]),
 drum:V([[.1,.93],[.62,.93],[.66,.89],[.72,.03],[.695,.03],[.635,.875],[.1,.9]])};
export function start(cv,{still=false,onLost}={}){
 const r=new T.WebGLRenderer({canvas:cv,antialias:true});r.shadowMap.enabled=true;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
 const s=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,60);
 const wall=new T.Mesh(new T.PlaneGeometry(60,30),new T.MeshStandardMaterial({color:0xd9c9b4,roughness:.95}));wall.position.z=-1.9;wall.receiveShadow=true;s.add(wall);
 const table=new T.Mesh(new T.BoxGeometry(60,8,5),new T.MeshStandardMaterial({color:0x8a5a38,roughness:.55}));table.position.set(0,-4,.6);table.receiveShadow=true;s.add(table);
 const hemi=new T.HemisphereLight(0xffffff,0x9a8068,1.5),sun=new T.DirectionalLight(0xfff1dc,2.2);sun.position.set(-5,6,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=6;Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-4});s.add(hemi,sun);
 const g=new T.Group();s.add(g);
 const paint=new T.MeshStandardMaterial({color:0xc4482f,roughness:.38,metalness:.08,side:T.DoubleSide}),brass=new T.MeshStandardMaterial({color:0xb98a45,roughness:.3,metalness:.75});
 const bulbM=new T.MeshStandardMaterial({color:0xfff4df,emissive:0xffc169,emissiveIntensity:0});
 const add=(geo,m,y,x=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,0);o.castShadow=true;o.receiveShadow=true;g.add(o);return o};
 add(new T.LatheGeometry(V([[0,.13],[.5,.13],[.6,.1],[.64,.04],[.64,0],[0,0]]),72),paint,0);add(new T.CylinderGeometry(.045,.045,1.72,24),brass,.95);add(new T.SphereGeometry(.085,24,16),brass,2.72);
 const shade=add(new T.LatheGeometry(SH.moon,96),paint,1.78);const bulb=add(new T.SphereGeometry(.17,32,20),bulbM,1.95);bulb.castShadow=false;
 add(new T.CylinderGeometry(.012,.012,.42,8),brass,1.62,.42);add(new T.SphereGeometry(.04,16,12),brass,1.4,.42);
 const lamp=new T.PointLight(0xffb865,0,16,1.7);lamp.position.y=1.86;lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);lamp.shadow.bias=-.003;lamp.shadow.camera.near=.24;lamp.shadow.radius=5;g.add(lamp);
 // 책 두 권과 찻잔: 조명의 크기를 가늠하게 한다
 const prop=(geo,color,x,y,z,ry=0)=>{const o=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.75,side:T.DoubleSide}));o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;s.add(o);return o};
 prop(new T.BoxGeometry(1.15,.13,.8),0x2f5d50,1.36,.065,.05,-.22);prop(new T.BoxGeometry(1.09,.1,.74),0xf2e8d5,1.375,.068,.06,-.22);prop(new T.BoxGeometry(1,.15,.72),0xb9503a,1.33,.207,.05,.1);prop(new T.BoxGeometry(.94,.115,.68),0xf2e8d5,1.355,.209,.06,.1);
 prop(new T.LatheGeometry(V([[0,.02],[.13,.02],[.2,.12],[.225,.34],[.205,.34],[.18,.13],[0,.06]]),48),0xf4efe6,1.33,.283,.05);prop(new T.CircleGeometry(.2,40),0x5a3420,1.33,.555,.05).rotation.x=-Math.PI/2;
 let on=false,k=0,rot=.5,want=.5,drag=null,vis=true,frame=0,dead=false,shape='moon';
 const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(w,h,false);cam.aspect=w/h;const m=w<760;cam.position.set(m?0:-1.55,m?2.5:1.8,m?11.6:8.1);cam.lookAt(m?0:-1.55,m?2.15:1.33,0);cam.updateProjectionMatrix()};
 new ResizeObserver(()=>{size();wake()}).observe(cv);
 new IntersectionObserver(e=>{vis=e[0].isIntersecting;wake()}).observe(cv);document.addEventListener('visibilitychange',()=>wake());
 cv.addEventListener('webglcontextlost',()=>{dead=true;onLost&&onLost()});
 cv.onpointerdown=e=>{drag=[e.clientX,rot];cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(drag){want=rot=drag[1]+(e.clientX-drag[0])*.01;wake()}};cv.onpointerup=cv.onpointercancel=()=>drag=null;
 const draw=()=>{hemi.intensity=1.5-.88*k;sun.intensity=2.2-1.75*k;lamp.intensity=13*k;bulbM.emissiveIntensity=5*k;g.rotation.y=rot;r.render(s,cam);api.frames++;api.calls=r.info.render.calls};
 // 움직일 것이 있을 때만 그린다. 다 움직이면 멈춰서 휴대폰 배터리를 아낀다.
 const loop=()=>{frame=0;if(dead)return;const t=on?1:0;if(still){k=t;rot=want}else{k+=(t-k)*.09;rot+=(want-rot)*.12}const rest=Math.abs(t-k)<.002&&Math.abs(want-rot)<.001;if(rest){k=t;rot=want}draw();if(!rest)wake()};
 const wake=()=>{if(!frame&&vis&&!dead&&!document.hidden&&cv.clientWidth)frame=requestAnimationFrame(loop)};
 const api={frames:0,calls:0,light:(v,now)=>{on=v??!on;if(now)k=on?1:0;wake();return on},color:c=>{paint.color.set(c);wake()},turn:d=>{want+=d;wake()},shape:n=>{shape=n;shade.geometry.dispose();shade.geometry=new T.LatheGeometry(SH[n],96);wake()},
  // 목록 사진을 찍을 때만 쓴다. 조명만 가운데 놓고 640x640으로 그린다.
  shot:(n,c)=>{vis=false;api.shape(n);paint.color.set(c);k=0;on=false;r.setPixelRatio(1);r.setSize(640,640,false);cam.aspect=1;cam.position.set(0,1.75,7.2);cam.lookAt(0,1.3,0);cam.updateProjectionMatrix();s.traverse(o=>{if(o.isMesh&&o.parent===s&&o!==wall&&o!==table)o.visible=false});rot=.5;draw();return cv.toDataURL('image/jpeg',.88)}};
 size();draw();return api}
