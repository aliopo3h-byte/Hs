'use strict';
// Organic surfaces are sampled along profile curves. The portable renderer
// shades the same source meshes as WebGL, including the woven headdress.
function sculpture(){
 const points=[],normals=[],colors=[],finish=[],idx=[];
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const norm=a=>{let d=Math.hypot(...a)||1;return a.map(x=>x/d)};
 const fixed=new Map();
 function patch(n,m,fn,tone,wet=0,wrap=true){
  const start=points.length/3;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/m,p=fn(u,v);
   points.push(...p);
   const hex=typeof tone==='function'?tone(u,v,p):tone;
   if(!fixed.has(hex))fixed.set(hex,[hex>>16&255,hex>>8&255,hex&255].map(x=>x/255));
   colors.push(...fixed.get(hex));finish.push(wet);
   if(i<n&&j<m){
    const k=start+j*(n+1)+i;
    idx.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
   }
  }
  const pt=(i,j)=>{let k=(start+clamp(j,0,m)*(n+1)+(wrap?(i+n)%n:clamp(i,0,n)))*3;return [points[k],points[k+1],points[k+2]]};
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const row=clamp(j,1,m-1);
   let tangent=sub(pt(i+1,j),pt(i-1,j));
   if(Math.hypot(...tangent)<1e-6)tangent=sub(pt(i+1,row),pt(i-1,row));
   normals.push(...norm(cross(sub(pt(i,j+1),pt(i,j-1)),tangent)))
  }
 }
 function oval(x,y,z,w,h,d,col,wet=0,rot=0,n=20){
  patch(n,Math.max(6,n>>1),(u,v)=>{
   const a=TAU*u,b=PI*v,dx=w*cos(a)*sin(b),dy=-h*cos(b);
   return [x+dx*cos(rot)-dy*sin(rot),y+dy*cos(rot)+dx*sin(rot),z+d*sin(a)*sin(b)]
  },col,wet)
 }
 function tube(at,radius,col,wet=0,n=10,m=18,axis=[0,0,1]){
  const rows=[];
  for(let i=0;i<=m;i++){
   let t=i/m,dir=norm(sub(at(min(1,t+.001)),at(max(0,t-.001))));
   let a=norm(cross(dir,axis)),b=cross(dir,a);
   rows.push([at(t),a,b,radius(t)])
  }
  patch(n,m,(u,v)=>{
   let [c,a,b,r]=rows[round(v*m)];
   return c.map((k,i)=>k+r*(a[i]*cos(u*TAU)+b[i]*sin(u*TAU)))
  },col,wet)
 }
 function profile(levels,color,wet=0,wrinkle=null,n=42){
  patch(n,levels.length-1,(u,v)=>{
   const [y,w,d,z=0,x=0]=levels[round(v*(levels.length-1))],a=u*TAU;
   const h=wrinkle?wrinkle(a,v):0;
   return [x+(w+h)*cos(a),y,z+(d+h)*sin(a)]
  },color,wet)
 }
 return {patch,oval,tube,profile,points,normals,colors,finish,idx}
}
function bodyParts(){
 const man=sculpture(),blue=0x374e54,cloth=0xe7dfc7,skin=0x965334;
 // Gathered dishdasha, shoulder yoke and a small collar.
 man.profile([[-.044,.055,.061],[0,.222,.143],[.084,.219,.14],[.15,.188,.123],[.195,.204,.129],[.25,.188,.126],[.36,.221,.142,-.014],[.432,.248,.151,-.016],[.493,.251,.14,-.022],[.54,.206,.12,-.038],[.594,.113,.085,-.058],[.61,.08,.07,-.056]],
  (u,v)=>v<.12?0x23353b:blue,0,(a,v)=>.009*sin(13*a+v*2)+.007*cos(23*a-v*3)+.008*cos(6*a+v*4));
 man.oval(0,.6,-.05,.09,.118,.083,skin);
 man.oval(0,.736,-.072,.119,.151,.137,skin);
 man.oval(0,.67,-.136,.118,.114,.11,0x33251d,.04);
 man.oval(0,.728,-.216,.026,.045,.031,skin);
 for(let s of [-1,1]){
  man.oval(s*.116,.739,-.069,.022,.047,.033,skin);
  man.oval(s*.047,.768,-.2,.019,.007,.006,0x231916);
  man.oval(s*.136,.016,-.2,.131,.127,.323,blue);
  man.oval(s*.155,.095,-.415,.109,.098,.134,0x425a5c);
 }
 // The cloth falls over the upper back, with a folded hem and dark woven border.
 const drape=(u,t)=>{
  const a=PI*(u*1.09-.045),fold=sin(a*13+1.43*t)+.57*cos(a*26-t*4);
  let w=.132+.097*t+.014*t*fold-.033*t*t;
  return [w*cos(a)+.025*t*t,.83-t*(.32+.203*sin(a)**4+.041*sin(5*a+t)-.019*cos(a*13)),(.141+.015*fold+.068*t)*sin(a)-.062+.094*t+.019*t*sin(a*5)]
 };
 man.patch(70,58,drape,(u,v)=>{
  if(v>.966||u<.019||u>.981)return 0xb9aa8e;
  if(v>.9&&v<.944||v>.78&&v<.806||u<.043||u>.956)return 0x292a26;
  if(v>.8&&v<.9)return (round(u*56)+round(v*58))%2?0x5e594e:cloth;
  return round(u*70+v*58)%6===0?0xbcb4a2:cloth
 },0,false);
 man.profile([[.78,.126,.134,-.065],[.849,.149,.158,-.07],[.889,.133,.146,-.07],[.925,.096,.107,-.07],[.946,.036,.045,-.075],[.948,.001,.001,-.075]],cloth,0,(a,v)=>.005*cos(a*13+v*3));
 for(let j of [0,1]){
  man.patch(64,9,(u,v)=>{
   const a=u*TAU,b=v*TAU,r=.016+.0018*cos(a*43-b*3);
   return [(.145+r*cos(b))*cos(a),.812+j*.032+.02*cos(a+.72)+r*sin(b),-.068+(.156+r*cos(b))*sin(a)]
  },0x161819,.12)
 }
 return man
}
function toMesh(T,sculpt,material){
 const geo=new T.BufferGeometry();
 for(const [name,arr,n] of [['position',sculpt.points,3],['normal',sculpt.normals,3],['pigment',sculpt.colors,3],['gloss',sculpt.finish,1]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,n));
 geo.setIndex(sculpt.idx);geo.computeBoundingSphere();
 return new T.Mesh(geo,material)
}
// Orthographic Z-buffer for browsers without floating point render targets.
// Only evaluated when building the parts. The poses animate at runtime.
function silhouette(parts,w,h,zoom,cx,cy,angle,azimuth=0){
 return sheet(w,h,g=>{
  const im=g.createImageData(w,h),bytes=im.data,depth=new Float32Array(w*h).fill(-1e4);
  function rot(x,y,z){
   let X=x*cos(azimuth)+z*sin(azimuth),Z=z*cos(azimuth)-x*sin(azimuth);
   return [X,y*cos(angle)-Z*sin(angle),Z*cos(angle)+y*sin(angle)]
  }
  for(let o of parts){
   let v=[];
   for(let i=0;i<o.points.length;i+=3){
    const [x,y,z]=rot(...o.points.slice(i,i+3));let [nx,ny,nz]=rot(...o.normals.slice(i,i+3));
    if(nz<0){nx=-nx;ny=-ny;nz=-nz}
    const d=clamp(.58*nx+.74*ny+.338*nz),rim=(1-nz)**3,shine=o.finish[i/3];
    const spec=(.22+1.1*shine)*(.74*pow(max(0,.343*nx+.47*ny+.811*nz),22)+.42*rim);
    const gain=.51+.55*d+.176*ny;
    v.push([cx+x*zoom,cy-y*zoom,z,o.colors[i]*gain+spec,o.colors[i+1]*(gain+.013)+spec*1.07,o.colors[i+2]*(gain+.038)+spec*1.16,shine])
   }
   for(let i=0;i<o.idx.length;i+=3){
    const a=v[o.idx[i]],b=v[o.idx[i+1]],c=v[o.idx[i+2]];
    const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
    if(abs(det)<.0001)continue;
    const x0=max(0,Math.floor(min(a[0],b[0],c[0]))),x1=min(w-1,Math.ceil(max(a[0],b[0],c[0]))),y0=max(0,Math.floor(min(a[1],b[1],c[1]))),y1=min(h-1,Math.ceil(max(a[1],b[1],c[1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const px=x+.5-a[0],py=y+.5-a[1],u=(px*ey-py*ex)/det,v=(py*dx-px*dy)/det,t=1-u-v;
     if(u<0||v<0||t<0)continue;
     const j=x+y*w,z=a[2]*t+b[2]*u+c[2]*v;
     if(z<depth[j])continue;
     depth[j]=z;
     let noise=(rand(j)-.5)*(a[6]>.1?19:10);
     for(let n=0;n<3;n++)bytes[4*j+n]=(a[3+n]*t+b[3+n]*u+c[3+n]*v)*255+noise;
     bytes[4*j+3]=255
    }
   }
  }
  g.putImageData(im,0,0)
 })
}
// Rowing cycle in the boat's local metres. Both hands are fixed on the
// shaft. The torso turns about the sash, with weight held on the seat.
function rowingPose(){
 const pull=sin(row),drive=cos(row),lean=sin(row-.30),side=sin(row+.52);
 const pitch=-.137+.235*lean-.055*glide+.078*lift;
 const twist=.21*side-.17-.10*tilt;
 const roll=-.037-.067*drive-.097*tilt;
 const shift=.033*drive-.021*tilt;

 // At the catch the oar is ahead of the knee. Recover above the water.
 const top=[.048+.132*drive-.035*tilt,1.117+.064*drive-.026*pull,-.21-.063*pull];
 const reach=.79+.08*pull;
 const dip=.098-.185*drive+.043*pull+.25*lift;
 const dir=[1,dip-top[1],.135+reach*pull];
 const plan=Math.sqrt((1.587**2-dir[1]**2)/(1+dir[2]**2));
 dir[0]*=plan;dir[2]*=plan;
 const len=Math.hypot(...dir),axis=dir.map(d=>d/len);
 const at=u=>axis.map((d,j)=>d*u+top[j]);
 const tip=at(1.587),low=at(.618);
 // Position a shoulder in the same local YXZ frame the mesh uses.
 function joint(sign){
  const X=.218*sign*cos(roll)-.348*sin(roll),Y=.218*sign*sin(roll)+.348*cos(roll);
  const Z=Y*sin(pitch)-.021*cos(pitch);
  const shoulder=[shift+X*cos(twist)+Z*sin(twist),.574+Y*cos(pitch)+.021*sin(pitch),.24-X*sin(twist)+Z*cos(twist)];
  const palm=sign===1?low:top;
  const delta=palm.map((v,i)=>v-shoulder[i]),d=Math.hypot(...delta)||.001;
  const n=delta.map(v=>v/d),reach=.363+.016*sign;
  const upper=.332;
  const along=clamp((d*d+upper*upper-reach*reach)/d*.5,.05,d);
  const bend=[sign*(sign<0?2.35:.46),-1.52,sign<0?-.7:.62+.16*pull];
  const dot=bend.reduce((k,v,i)=>k+v*n[i],0);
  const b=bend.map((v,i)=>v-dot*n[i]);
  const radius=Math.sqrt(max(.002,upper*upper-along*along))/Math.hypot(...b);
  const elbow=b.map((v,i)=>shoulder[i]+along*n[i]+v*radius);
  return {shoulder,elbow,palm}
 }
 return {pull,drive,pitch,twist,roll,shift,top,low,tip,axis,arms:[joint(-1),joint(1)]}
}
// Measured edges of the original farmer artwork, projected around separate
// closed profiles. The agal, folds, headscarf, sash and vest keep their print.
function fitRower(T,root,figureMat,coat){
 if(!art.originalRower)return fitSimpleRower(T,root,figureMat,coat);
 function garment(levels,n=46){
  let pos=[],uv=[],tri=[];
  for(let j=0;j<levels.length;j++){
   let [h,w,depth,z,pixel,left,right,fold=.004]=levels[j];
   for(let k=0;k<=n;k++){
    let u=k/n,a=TAU*u,r=cos(a),front=sin(a);
    let ridge=(sin(11*a+h*7)+.38*sin(29*a-h*3))*fold;
    pos.push(r*(w+ridge),h,z+front*(depth+ridge));
    uv.push(lerp(left,right,.5+.5*r)/384,pixel/420,1-.19*max(0,-front));
    let m=j*(n+1)+k;
    if(j>0&&k>0)tri.push(m-n-2,m-n-1,m-1,m-1,m-n-1,m)
   }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(tri);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('pigment',new T.Float32BufferAttribute(uv,3));
  geo.setAttribute('gloss',new T.Float32BufferAttribute(new Float32Array(pos.length/3).fill(-1),1));
  geo.computeVertexNormals();
  return new T.Mesh(geo,figureMat)
 }
 const waist=new T.Group();root.add(waist);
 let skirt=garment([
  [-.047,.002,.002,-.057,404,172,201,0],[-.03,.235,.18,-.084,394,119,261],
  [.014,.314,.294,-.105,369,77,300],[.08,.311,.288,-.085,349,67,305],
  [.139,.282,.229,-.037,312,80,290],[.173,.192,.147,0,293,117,253],
  [.202,.175,.141,0,275,121,251],[.218,.003,.003,0,272,158,212,0]]);
 root.add(skirt);skirt.position.set(0,.38,.236);
 const torso=garment([
  [-.054,.1,.1,0,304,129,240],[-.041,.207,.152,0,296,119,254],
  [-.017,.218,.157,0,289,118,255],[.011,.209,.149,0,278,119,256],
  [.031,.213,.146,0,270,119,258],[.062,.214,.151,0,260,116,260],
  [.17,.226,.151,0,216,117,256],[.304,.261,.158,-.014,165,112,263],
  [.378,.256,.143,-.019,142,109,267],[.418,.23,.12,-.026,134,124,254],
  [.46,.151,.099,-.03,116,143,230],[.47,.009,.01,-.031,107,172,208]
 ]);
 waist.add(torso);
 const head=garment([
  [-.026,.081,.064,0,129,151,229],[.016,.145,.114,-.002,116,138,238],
  [.063,.14,.134,-.012,96,139,227],[.097,.147,.15,-.017,82,137,230],
  [.136,.13,.142,-.021,69,148,229],[.143,.137,.153,-.021,65,148,227,0],
  [.159,.143,.16,-.021,60,147,228,0],[.175,.135,.147,-.021,54,149,229,0],
  [.19,.141,.153,-.021,48,149,228,0],[.204,.126,.145,-.021,42,154,225,0],
  [.23,.101,.107,-.021,32,165,215],[.253,.064,.065,-.021,24,178,203,0],
  [.262,.001,.001,-.021,21,187,191,0]
 ],56);
 head.position.set(0,.457,-.028);waist.add(head);
 const cuff=[
  [-.04,.01,.01,0,148,95,101,0],[.043,.072,.064,0,158,94,107],
  [.168,.089,.088,0,170,89,111],[.35,.098,.102,0,190,82,108],
  [.58,.094,.112,0,220,73,108],[.745,.092,.099,0,243,62,102],
  [.874,.091,.095,0,253,66,99],[.984,.078,.087,0,266,73,98],
  [1.05,.034,.044,0,272,82,97],[1.064,.002,.002,0,272,83,94,0]];
 const bare=sculpture(),fist=sculpture();
 bare.profile([[-.03,.03,.03],[.046,.057,.059],[.24,.053,.056],[.48,.045,.047],[.82,.033,.035],[.97,.031,.029],[1,.015,.015]],0xad6843,.07,null,16);
 fist.oval(0,.002,.023,.052,.057,.033,0xb16b43,.047);
 for(let i=0;i<4;i++){
  fist.oval(.021,i*.021-.031,-.005,.033,.0116,.032,0xbd794b,.03,-.05,12);
  fist.oval(.038,i*.021-.032,.013,.014,.009,.012,0xd99460,.022,0,8)
 }
 fist.oval(-.027,-.016,-.004,.023,.038,.031,0xd18c5b,.04,.42,12);
 const arms=[-1,1].map(sign=>{
  const sleeve=garment(cuff.map(([h,w,d,z,v,l,r,f])=>[h,w,d,z,v,sign===1?377-r:l,sign===1?377-l:r,f]),22);
  const fore=toMesh(T,bare,figureMat),hand=toMesh(T,fist,figureMat);
  root.add(sleeve,fore,hand);return {sleeve,fore,hand}
 });
 const shaft=modeller(T,coat);
 shaft.rod([0,-.065,0],[0,1.02,0],.021,.024,'#ae6229',0,12);
 shaft.egg(0,.967,0,.119,.174,.026,'#9d5228',0,12,8);
 shaft.rod([0,.804,.02],[0,1.076,.02],.016,.01,'#f0ba73',0,7);
 const blade=shaft.mesh();root.add(blade);
 const up=new T.Vector3(0,1,0),axis=new T.Vector3();
 function link(part,a,b){
  part.position.fromArray(a);axis.fromArray(b).sub(part.position);
  part.scale.y=axis.length();part.quaternion.setFromUnitVectors(up,axis.normalize())
 }
 return ()=>{
  let pose=rowingPose();
  const {pull,drive,pitch,twist,roll,shift,top,tip}=pose;
  waist.position.set(shift,.574,.24);
  waist.rotation.set(pitch,twist,roll,'YXZ');
  skirt.rotation.y=.043*pull;
  head.rotation.set(-pitch*.42+.027*sin(2*row),-.55*twist-.078*tilt,-roll*.39,'YXZ');
  link(blade,top,tip);
  for(let i=0;i<2;i++){
   const {shoulder,elbow,palm}=pose.arms[i],{sleeve,fore,hand}=arms[i];
   link(sleeve,shoulder,elbow);link(fore,elbow,palm);
   hand.position.fromArray(palm);hand.quaternion.copy(blade.quaternion);
   hand.rotateY(i?.43:-.91)
  }
 }
}

function fitSimpleRower(T,root,figureMat,coat){
 const torso=toMesh(T,art.rower,figureMat);root.add(torso);
 torso.position.set(0,.372,.23);
 const sleeves=sculpture(),forearm=sculpture(),hand=sculpture();
 sleeves.profile([[0,.054,.06],[.18,.083,.082],[.46,.075,.08],[.73,.071,.079],[.82,.085,.084],[.9,.084,.08],[.95,.06,.058],[1,.046,.049]],
  (u,v)=>v>.62?0x576d6b:0x374e54,0,(a,t)=>.005*sin(7*a+3*t),20);
 forearm.profile([[0,.041,.044],[.19,.052,.049],[.31,.051,.047],[.66,.038,.036],[.93,.03,.031],[1,.025,.023]],0xab643e,.06,null,16);
 hand.oval(0,0,0,.043,.049,.034,0x995432,.04);
 for(let i=0;i<4;i++)hand.oval(.034,.014*i-.026,.008,.022,.009,.018,0xad6946,.04,0,8);
 const parts=[];
 for(let i=0;i<2;i++){
  const arm=[sleeves,forearm,hand].map(m=>toMesh(T,m,figureMat));
  root.add(...arm);parts.push(arm)
 }
 const shaft=modeller(T,coat);
 shaft.rod([0,-.065,0],[0,1.02,0],.021,.024,'#ae6229',0,12);
 shaft.egg(0,.967,0,.119,.174,.026,'#9d5228',0,12,8);
 shaft.rod([0,.804,.02],[0,1.076,.02],.016,.01,'#f0ba73',0,7);
 const blade=shaft.mesh();root.add(blade);
 const up=new T.Vector3(0,1,0),v=(...xyz)=>new T.Vector3(...xyz);
 function link(o,a,b){
  let d=b.clone().sub(a);o.position.copy(a);o.scale.y=d.length();
  o.quaternion.setFromUnitVectors(up,d.normalize())
 }
 function arm(i,side,grip){
  const shoulder=v(side*.203,.483,-.024).applyQuaternion(torso.quaternion).add(torso.position);
  let d=grip.clone().sub(shoulder);
  const half=d.length()*.5,axis=d.normalize();
  const bend=v(side*.87,-.75,.57);
  bend.addScaledVector(axis,-axis.dot(bend)).normalize();
  const elbow=grip.clone().lerp(shoulder,.5).addScaledVector(bend,Math.sqrt(max(.002,.337*.337-half*half)));
  let [sleeve,bare,palm]=parts[i];link(sleeve,shoulder,elbow);link(bare,elbow,grip);palm.position.copy(grip)
 }
 return ()=>{
  let a=sin(row),b=cos(row);
  torso.rotation.set(-.125+.138*a,-.215*b-.092,-tilt*.116-.04*b);
  const grip=v(.037+.12*b,1.114+.09*b,-.275+.159*a);
  const tip=v(.914+.066*b,.063+.201*b,-.18+.86*a);
  link(blade,grip,tip);
  arm(0,-1,grip);arm(1,1,grip.clone().lerp(tip,.422))
 }
}
const figureVS=`
 attribute vec3 pigment;attribute float gloss;varying vec3 P,N,base,modelPos;varying float wet;
 void main(){
  vec4 world=modelMatrix*vec4(position,1.);P=world.xyz;modelPos=position;
  N=normalMatrix*normal;base=pigment;wet=gloss;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`;
const figureFS=`
 varying vec3 P,N,base,modelPos;varying float wet;uniform float character,flash;uniform sampler2D clothes;
 void main(){
  vec3 V=normalize(cameraPosition-P),n=normalize(N);
  if(dot(n,V)<0.)n=-n;
  vec4 noise=texture2D(detailMap,modelPos.xy*vec2(3.,1.1)+modelPos.z*.8);
  n=normalize(n+vec3(noise.rg-.5,0.)*(.044+.16*wet));
  vec3 L=normalize(vec3(.65,.93,.42));
  float sky=.31+.31*n.y;
  float direct=max(dot(n,L),0.);
  float spec=pow(max(0.,dot(n,normalize(L+V))),27.);
  if(wet<-.5){
   vec3 original=texture2D(clothes,base.xy).rgb;
   vec3 cloth=pow(original,vec3(2.12))*(.78+.25*direct+.20*sky)*base.z;
   cloth*=skyMix.x+skyMix.y*vec3(1.09,.77,.57)+skyMix.z*vec3(.47,.51,.68)+skyMix.w*vec3(.90,.77,.74);
   cloth+=vec3(.015,.023,.032)*pow(1.-sat(dot(n,V)),2.5)+vec3(flash,0.,0.);
   gl_FragColor=vec4(fog(cloth,length(cameraPosition-P)),0.);return;
  }
  vec3 pigment=pow(base,vec3(2.24));
  vec3 col=pigment*(vec3(.23,.275,.34)*(.6+sky)+vec3(.76,.69,.58)*direct);
  col+=vec3(.78,.9,1.)*((.017+.29*wet)*spec+(.012+.073*wet)*pow(1.-sat(dot(n,V)),3.));
  col*=.9+.16*noise.a;
  col*=skyMix.x+skyMix.y*vec3(1.12,.68,.41)+skyMix.z*vec3(.22,.35,.53)+skyMix.w*vec3(.72,.57,.61);
  if(character>.5)col+=pigment*vec3(.34,.135,.03)*(1.-day);
  if(character>.5)col+=vec3(flash,0.,0.);
  else col*=mix(.33,1.,smoothstep(0.,.13,P.y));
  gl_FragColor=vec4(fog(col,length(cameraPosition-P)),0.);
 }`;
function buildBuffalo(){
 const body=sculpture(),head=sculpture(),horn=0x453d34,hide=0x302e2b;
 // Shoulder ridge, rounded rump, and folds at the base of the neck.
 body.patch(56,52,(u,v)=>{
  const a=u*TAU,x=-1.56+2.22*v;
  const breadth=pow(max(0,sin(PI*v)),.41)*(.91+.105*cos(4.44*v*PI));
  return [x,-.136+.21*v+.63*breadth*cos(a)+.093*Math.exp(-((v-.78)**2)*110),v*.62-.53+.615*breadth*sin(a)]
 },(u,v)=>v>.79?0x272624:0x322e2b,.28);
 body.oval(.16,.315,.23,.455,.398,.52,0x2b2926,.29,.61,30);
 body.oval(-.567,.064,-.235,.685,.43,.54,hide,.32,0,30);
 for(let i=0;i<5;i++){
  body.tube(t=>[-.192+.092*i+.16*t,.495+.022*i-.47*t,.289+.061*i+.177*sin(PI*t)],t=>.01+.016*sin(PI*t),0x26211f,.19,7,12)
 }
 // Long convex forehead, narrow cheeks, separate nasal pad and lower jaw.
 head.profile([[.038,.118,.125,.27],[.104,.225,.196,.314],[.196,.24,.217,.322],[.269,.215,.229,.28],[.355,.2,.246,.223],[.433,.224,.26,.161],[.524,.25,.262,.106],[.605,.307,.274,.04],[.681,.341,.282,0],[.756,.343,.273,-.035],[.829,.311,.247,-.062],[.891,.262,.196,-.073],[.926,.166,.133,-.076],[.949,.012,.025,-.076]],
 (u,v)=>v>.82?0x373127:v<.31?0x38332f:0x2b2926,.26);
 head.oval(0,.137,.383,.224,.096,.163,0x413937,.22);
 head.oval(0,.183,.427,.246,.068,.151,0x151411,.1);
 head.oval(0,.244,.441,.244,.116,.156,0x4d4541,.47,0,32);
 head.oval(0,.286,.481,.196,.077,.109,0x514b48,.4);
 head.oval(0,.681,.178,.173,.215,.062,0x3d3931,.18);
 for(let s of [-1,1]){
  // Eyes sit below overhanging orbital ridges and are visible from each side.
  head.oval(.224*s,.623,.218,.108,.083,.075,0x211e1b,.25,s*.26);
  head.oval(.235*s,.63,.275,.068,.048,.042,0x0c0a09,.25,s*.13);
  head.oval(.233*s,.633,.309,.033,.029,.012,0x8a4c20,.38);
  head.oval(.229*s,.632,.32,.026,.016,.01,0x0a0907,.19);
  head.oval(.241*s,.649,.33,.009,.008,.006,0xedefda,.62,0,8);
  head.oval(s*.224,.696,.218,.133,.05,.071,0x41392e,.32,s*.37);
  head.oval(s*.128,.264,.573,.064,.041,.018,0x141210,.13,.47*s,22);
  head.oval(s*.127,.265,.586,.049,.027,.014,0x090808,.03,.42*s,18);
  head.tube(t=>[s*(.082+.11*t),.25+.045*t+.03*sin(t*PI),.59-.018*t],t=>.008+.003*sin(PI*t),0x6a5f54,.25,7,14);
  // Hanging leaf-shaped ears, with a warmer folded interior.
  head.patch(18,23,(u,v)=>{
   const a=u*TAU,r=pow(max(0,sin(PI*v)),.66);
   return [s*(.23+.386*v),.72-.19*v+.094*r*cos(a)+.044*sin(1.4*PI*v),.016-.196*v+.043*r*sin(a)+.086*v*v]
  },(u,v)=>u>.07&&u<.4&&v>.27&&v<.9?0x715348:0x282521,.13);
  // Long lateral sweeps and rising tips distinguish a marsh buffalo from cattle.
  const curve=t=>[s*(.248+.72*sin(t*2.02)),.785+.094*t+.636*t**3-.105*sin(PI*t),-.133-.39*t+.093*sin(t*PI)];
  head.tube(curve,t=>.144*pow(1.0003-t,.74)*(1+.043*sin(t*168)),
    (u,t)=>t>.82?0x292526:t>.56?0x595249:t<.13?0x4c4841:sin(t*168)>.2?0x696257:horn,.28,19,82);
  for(let i=0;i<4;i++){
   const r=i*.027+.076;
   head.tube(t=>[s*(.071+.082*t),.272+r+.11*t,.445+.086*t-r*.51-.108*t*t],()=>.005,0x584c45,.05,4,6)
  }
 }
 // Short, irregular tufts at the poll and under the jaw.
 for(let j=0;j<96;j++){
  let x=(rand(115+j)-.5)*.285,y=.92-.021*abs(x)/.15,z=rand(37+j)*.15-.105;
  head.tube(t=>[x+t*.037,y+t*(.018+.052*rand(j*4)),z+t*.087],t=>.006*(1.003-t),j%3?0x28231d:0x423d36,.09,3,2)
 }
 return {body,head}
}
function buffaloPose(e,d){
 const side=e.lane===0?(Math.floor(e.at)%2?1:-1):-Math.sign(e.lane);
 const beat=clock*2.61+e.at;
 return {side,wave:sin(beat),sway:sin(beat*.47),drift:side*.046*sin(d*.206+e.at)*smooth(0,17,d)}
}
function herdModels(T,mat,scene3,slots){
 const b=toMesh(T,art.bovine.body,mat),h=toMesh(T,art.bovine.head,mat);
 const herd=slots.map(()=>{
  const group=new T.Group(),body=b.clone(),head=h.clone();group.add(body,head);
  scene3.add(group);return {group,body,head}
 });
 return ()=>{
  for(let j=0;j<herd.length;j++){herd[j].group.visible=false;slots[j].set(0,0,0,0)}
  if(state==='menu'||state==='help'||state==='shop')return;
  let n=0;
  for(let i=max(firstUnresolved-6,0);i<course.length&&n<herd.length;i++){
   const e=course[i],d=e.at-meters;
   if(d>sight)break;
   if(e.type!=='buffalo'||e.taken||d< -13||(e.done&&d<0&&abs(player-e.lane)<.55))continue;
   let {depth,x,y,s,alpha}=projectWater(e,d);
   if(alpha<=.002||s<.045)continue;
   const {side,wave,sway,drift}=buffaloPose(e,d);
   const width=min(pitch*.96,boatSize*.87)*s*depth/field;
   const size=width/3.04;
   const {body,head,group}=herd[n];
   group.visible=true;group.position.set((x-W*.5)*depth/field+drift*width,-(1-alpha)*size*1.6,-depth);
   group.scale.set(side*size,size,size);
   group.rotation.y=-.046*side*sway;
   body.position.y=.024*wave;body.rotation.x=.047*sway;
   head.position.set(.562,.04+wave*.047,.205);
   head.rotation.set(.053*wave,.275+.186*sway,.026*sin(clock*2.58+e.at));
   slots[n++].set(group.position.x,-depth,1/size,side*alpha)
  }
 }
}
