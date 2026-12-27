'use strict';
function createMarshView(canvas){
 const T=MaysanThree,G=marshGL;
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
 if(!gl||(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')))return null;
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false});
 renderer.autoClear=false;renderer.shadowMap.enabled=false;
 let bad=false,missing=false;
 renderer.debug.onShaderError=(g,p,v,f)=>{
  console.warn('Marsh shader',g.getProgramInfoLog(p),g.getShaderInfoLog(v),g.getShaderInfoLog(f));bad=true
 };
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();missing=true;mustPaint=true});
 canvas.addEventListener('webglcontextrestored',()=>{missing=false;mustPaint=true});
 const cam=new T.PerspectiveCamera(55,1,.18,142),mirrorCam=cam.clone();
 const flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const village=new T.Scene(),boats=new T.Scene(),water=new T.Scene(),weather=new T.Scene();
 const rt=(depthBuffer=false)=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer});
 const mirror=rt(true),frame=rt(true),bright=rt(),scratch=rt();
 frame.depthTexture=new T.DepthTexture(4,4);
 function noiseMap(){
  const n=256,tile=new Float32Array(n*n);
  let seed=4549;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let f=4;f<=128;f*=2){
   const values=Float32Array.from({length:f*f},rng),amp=.52*Math.pow(4/f,.88);
   const sample=(i,j)=>values[(i%f)+(j%f)*f];
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i*f/n,v=j*f/n,x=Math.floor(u),y=Math.floor(v),a=smooth(0,1,u-x),b=smooth(0,1,v-y);
    tile[i+j*n]+=amp*lerp(lerp(sample(x,y),sample(x+1,y),a),lerp(sample(x,y+1),sample(x+1,y+1),a),b)
   }
  }
  const bytes=new Uint8Array(n*n*4),val=(x,y)=>tile[(x&255)+(y&255)*256];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const p=(i+j*n)*4;
   bytes[p]=255*clamp(.5+10*(val(i-1,j)-val(i+1,j)));
   bytes[p+1]=255*clamp(.5+10*(val(i,j-1)-val(i,j+1)));
   bytes[p+2]=255*clamp(val(i,j));bytes[p+3]=255*rng()
  }
  const tex=new T.DataTexture(bytes,n,n);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex
 }
 function pixels(el,wrap=false){
  const raw=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
  const t=new T.DataTexture(new Uint8Array(raw.buffer),el.width,el.height);
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  if(wrap)t.wrapS=T.RepeatWrapping;
  t.needsUpdate=true;return t
 }
 const env=sheet(1024,512,(g,p,l,e,b)=>{
  g.drawImage(art.sky,0,0,1024,258);
  g.fillStyle=b(0,255,0,512,'#91a99a','#3c6a70','#253e39');g.fillRect(0,256,1024,256);
  g.drawImage(art.sun,546,83,236,236)
 });
 const vecs=()=>Array.from({length:4},()=>new T.Vector3());
 const params={
  oxen:vecs().map(()=>new T.Vector4()),lamp:vecs(),powerRGB:vecs(),craft:new T.Vector3(),lacquer:new T.Color(),dims:new T.Vector2(),framing:new T.Vector4(),wake:new T.Vector4(),
  clothes:pixels(art.originalRower||art.farmer),environment:pixels(env,true),cloudy:pixels(art.sky),disc:pixels(art.sun),moonTex:pixels(art.moon),
  celestial:new T.Vector4(),skyMix:new T.Vector4(),weatherTone:new T.Vector3(),foliage:pixels(art.grass),
  duskSky:pixels(art.skies[1]),darkSky:pixels(art.skies[2]),dawnSky:pixels(art.skies[3]),
  detailMap:noiseMap(),reedMat:pixels(art.sedge),fronds:pixels(art.palm),
  lakeMirror:mirror.texture,depth:frame.depthTexture,frame:frame.texture,hot:bright.texture,stepUV:new T.Vector2(),
  invVP:new T.Matrix4(),previous:new T.Matrix4(),boatLayer:0,airborne:0,flash:0,time:0,day:1,travel:0,wind:1,
  haunt:0,storminess:0,rain:0,boostPower:0,shutter:0,deltaZ:0
 };
 const U=Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}]));
 const shader=(vertexShader,fragmentShader,opts={})=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:U,side:T.DoubleSide,...opts});
 const translucent={transparent:true,depthWrite:false,forceSinglePass:true};
 const luminous={...translucent,blending:T.AdditiveBlending};
 const full=new T.PlaneGeometry(2,2);
 function panel(frag){
  const scene=new T.Scene();const m=new T.Mesh(full,shader(G.flat,frag,{depthWrite:false,depthTest:false}));
  m.frustumCulled=false;scene.add(m);return scene
 }
 const sky=panel(G.sky),extract=panel(G.threshold),blur=panel(G.blur),apply=panel(G.output);
 const surface=shader(G.vertex,G.lighting+G.surface);
 const coat=shader(G.vertex,G.lighting+G.surface,{uniforms:{...U,boatLayer:{value:1}}});
 const glow=shader(G.vertex,G.aura,luminous);
 const human=shader(figureVS,G.lighting+figureFS,{uniforms:{...U,character:{value:1}}});
 const hide=shader(figureVS,G.lighting+figureFS,{uniforms:{...U,character:{value:0}}});
 const moveHerd=herdModels(T,hide,boats,params.oxen);
 const skiff=buildSkiff(T,coat,human);boats.add(skiff.root);
 // A single mudhif and jetty at the goal, never recycled along the banks.
 const dock=makeMudhif(T,surface,glow);village.add(dock.root);
 const bed=new T.BufferGeometry(),cap=22*2*7;
 const plantPos=new T.Float32BufferAttribute(new Float32Array(cap*12),3);
 const plantUV=new T.Float32BufferAttribute(new Float32Array(cap*8),2);
 const plantIndices=[];
 for(let j=0;j<cap*4;j+=4)plantIndices.push(j,j+2,j+1,j,j+3,j+2);
 bed.setAttribute('position',plantPos);bed.setAttribute('uv',plantUV);bed.setIndex(plantIndices);
 const meadow=new T.Mesh(bed,shader(G.plantVS,G.lighting+G.plantFS));
 meadow.frustumCulled=false;village.add(meadow);
 // One indexed, displaced mesh per bank variant. No height queries during
 // shading. Geometry objects are shared between all visible islands.
 const soil=shader(G.vertex,G.lighting+G.surface);
 const bars=art.shore.map(({verts,colors,tri})=>{
  let geom=new T.BufferGeometry();
  const attr=(key,a,n)=>geom.setAttribute(key,new T.Float32BufferAttribute(a,n));
  attr('position',verts.flat(),3);
  attr('uv',verts.flatMap(([x,y,z])=>[x+.5,z+.5]),2);
  attr('part',verts.flatMap(()=>[15,0]),2);
  attr('dye',colors.flatMap(rgb=>rgb.map(c=>(c/255)**2.2)),3);
  geom.setIndex(tri);geom.computeBoundingSphere();return geom
 });
 const shoals=[];
 function plants(){
  let bank=0,tufts=0;
  // Z is camera-relative. Bend only the free tips, keeping every root fixed.
  for(let i=0;i<patches.length;i++){
   const {x,z,h,w,n,sway,face}=patches[i],half=w*face*.5;
   if(n>=8){
    if(!shoals[bank]){
     const o=new T.Mesh(bars[n-8],soil);village.add(o);shoals.push(o)
    }
    const bar=shoals[bank++];bar.visible=true;bar.geometry=bars[n-8];
    bar.position.set(x,0,-z);bar.scale.set(w*face,h*(1-smooth(52,76,z)),w*.61);
    continue
   }
   const u=(n%4)*.25,v=(n>>2)*.5,j=tufts++*4;
   for(let k=0;k<4;k++){
    const right=k===1||k===2,top=k<2;
    plantPos.setXYZ(j+k,x+(right?half:-half)-(top?h*sway:0),top?.974*h:-.026*h,-z);
    plantUV.setXY(j+k,u+(right?.248:.002),v+(top?.005:.495))
   }
  }
  for(let j=bank;j<shoals.length;j++)shoals[j].visible=false;
  plantPos.needsUpdate=plantUV.needsUpdate=true;bed.setDrawRange(0,tufts*6)
 }
 const pool=modeller(T,shader(G.vertex,G.lighting+G.water));
 pool.quad([-142,0,-130],[142,0,-130],[142,0,-.21],[-142,0,-.21],'#01253d');
 water.add(pool.mesh());
 const shadowVS=G.flat.replace('vec4(position.xy,0.,1.)','projectionMatrix*modelViewMatrix*vec4(position,1.)');
 const contact=new T.Mesh(new T.PlaneGeometry(2.87,6.39),shader(shadowVS,G.shadow,translucent));
 contact.rotation.order='YXZ';contact.rotation.x=-PI*.5;weather.add(contact);
 function particles(n,vert,opts){
  const g=new T.BufferGeometry(),pos=[],seed=[],uv=[],indices=[];
  for(let i=0;i<n;i++){
   const q=[rand(i),rand(31+i),rand(7552+i)],j=i*4;
   for(let [u,v] of [[0,0],[1,0],[1,1],[0,1]]){pos.push(u-.5,v-.5,0);uv.push(u,v);seed.push(...q)}
   indices.push(j,j+1,j+2,j,j+2,j+3)
  }
  for(let [name,arr,s] of [['position',pos,3],['uv',uv,2],['seed',seed,3]])g.setAttribute(name,new T.Float32BufferAttribute(arr,s));
  g.setIndex(indices);
  const m=new T.Mesh(g,shader(vert,G.rainFrag,opts));m.frustumCulled=false;return m
 }
 const rain=particles(2600,G.drops,translucent),foam=particles(356,G.foam,luminous);
 weather.add(rain,foam);
 const fire=shader(shadowVS,G.plume,luminous);
 for(let s of [-1,1]){
  const plume=new T.Mesh(new T.PlaneGeometry(.39,1.62),fire);plume.position.set(s*.14,.26,3.02);
  plume.rotation.x=PI*.5;plume.rotation.z=-s*.076;skiff.root.add(plume)
 }
 let lastTime=-1,lastTravel=0,costCap=1150000,lastW=0,lastH=0;
 const vp=new T.Matrix4();
 function resize(){
  const r=min(ratio,Math.sqrt(costCap/(W*H))),w=2*round(W*r/2),h=2*round(H*r/2);
  if(w===lastW&&h===lastH)return;
  lastW=w;lastH=h;renderer.setSize(w,h,false);params.dims.set(w,h);
  frame.setSize(w,h);mirror.setSize(w/2,h/2);
  bright.setSize(Math.ceil(w/4),Math.ceil(h/4));scratch.setSize(bright.width,bright.height);
  lastTime=-1
 }
 function place(){
  const h=horiz/H;
  for(let [eye,sign] of [[cam,1],[mirrorCam,-1]]){
   eye.position.y=waterline*sign;
   eye.fov=2*Math.atan(H/(2*field))*180/PI;
   eye.setViewOffset(W,H,0,sign*(H/2-horiz),W,H);
   eye.updateProjectionMatrix();eye.updateMatrixWorld(true)
  }
  const {root}=skiff;
  let size=min(1.07,4.78*pitch/(H*.91));
  const z=-9/(1-.28*hero),hover=0,bob=.014*sin(clock*3.3);
  root.position.set(player*pitch*9/field,hover+bob-.088*size+lift*boatSize*3.48/field,z);
  root.rotation.set(.014*cos(clock*2.2)+.085*lift,-tilt*.31-(1-cinema)*.37,.019*sin(clock*1.55)-.11*tilt);
  root.scale.setScalar(size);skiff.stroke();
  params.wake.set(cos(root.rotation.y),sin(root.rotation.y),size,row);
  params.craft.copy(root.position);params.lacquer.set(fleet[kit.equipped].base);
  for(let m of [foam,contact]){
   m.position.set(root.position.x,.008,z);m.rotation.y=root.rotation.y;m.scale.copy(root.scale)
  }
  plants();
  const {dock:depth,energy,evening,night,dawn,day}=light;
  dock.root.visible=depth<104;
  dock.root.position.set(0,0,-depth);
  dock.root.scale.setScalar(1.14);
  const near=1-smooth(36,84,depth);
  for(let i=0;i<4;i++){
   params.lamp[i].set([-2.69,-1.18,1.18,2.69][i]*1.14,1.21,3.42-depth);
   params.powerRGB[i].set(1,.51,.14).multiplyScalar(near*3.9)
  }
  params.skyMix.set(day,evening,night,dawn);
  params.celestial.set(light.sun,light.moon,W/horiz,horiz/H);
  U.day.value=energy;
  params.weatherTone.set(.54*day+.76*evening+.043*night+.37*dawn,
                          .67*day+.223*evening+.099*night+.273*dawn,
                          .63*day+.075*evening+.176*night+.31*dawn);
  const dt=clock-lastTime,ds=journey-lastTravel;
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);params.invVP.copy(vp).invert();
  const shutter=!easeLess&&lastTime>=0&&dt>.0001&&dt<.18&&abs(ds)<5&&state==='run'?
    (.010+.007*glide)*smooth(3,15,abs(ds)/dt)/dt:0;
  for(let [key,value] of Object.entries({time:clock,travel:journey,wind:easeLess?0:1,airborne:lift,
   flash:loss*.48,haunt:mound,storminess:storm,rain:rainAmount,
   boostPower:glide,shutter,deltaZ:ds}))U[key].value=value;
  params.framing.set(h,min(1/1.05,W/(3*horiz)),sunX/W,sunY/horiz)
 }
 function pass(target,scene,eye=flatCam,clear=true){
  renderer.setRenderTarget(target);if(clear)renderer.clear();
  renderer.render(scene,eye)
 }
 function render(){
  if(missing||bad||gl.isContextLost?.())return false;
  resize();place();moveHerd();
  params.framing.x=1-horiz/H;
  pass(mirror,sky);pass(mirror,village,mirrorCam,false);pass(mirror,boats,mirrorCam,false);
  params.framing.x=horiz/H;
  pass(frame,sky);pass(frame,water,cam,false);pass(frame,village,cam,false);
  pass(frame,boats,cam,false);pass(frame,weather,cam,false);
  pass(bright,extract);
  U.hot.value=bright.texture;params.stepUV.set(1.24/bright.width,0);pass(scratch,blur);
  U.hot.value=scratch.texture;params.stepUV.set(0,1.24/bright.height);pass(bright,blur);
  U.hot.value=bright.texture;pass(null,apply);
  params.previous.copy(vp);lastTime=clock;lastTravel=journey;return !bad
 }
 function dispose(){
  for(let s of [village,water,boats,weather,sky,extract,apply,blur])s.traverse(x=>{x.geometry?.dispose();x.material?.dispose()});
  bars.forEach(g=>g.dispose());
  for(let x of Object.values(params))if(x?.isTexture)x.dispose();
  for(let rt of [frame,mirror,bright,scratch])rt.dispose();renderer.dispose()
 }
 return {render,dispose,get available(){return !bad&&!missing},reduce(){costCap=max(312000,round(costCap*.75))}}
}
