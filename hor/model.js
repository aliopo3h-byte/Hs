'use strict';
// A single indexed submission per moving assembly. +Y is up and the bow faces -Z.
function modeller(T,material){
 const pos=[],color=[],uv=[],group=[],idx=[],tones=new Map();
 function vertex(p,u,v,t,m,a){
  if(!tones.has(t))tones.set(t,new T.Color(t).toArray());
  pos.push(...p);color.push(...tones.get(t));uv.push(u,v);group.push(m,a)
 }
 function quad(p,q,r,s,t,m=0,a=0){
  const i=pos.length/3;
  vertex(p,0,0,t,m,a);vertex(q,1,0,t,m,a);vertex(r,1,1,t,m,a);vertex(s,0,1,t,m,a);
  idx.push(i,i+2,i+1,i,i+3,i+2)
 }
 function box(x,y,z,w,h,d,t,m=0,a=0){
  const pt=k=>[x+(k&1?.5:-.5)*w,y+(k&2?-.5:.5)*h,z+(k&4?-.5:.5)*d];
  for(let f of [[0,1,3,2],[5,4,6,7],[4,0,2,6],[1,5,7,3],[4,5,1,0],[2,3,7,6]])quad(...f.map(pt),t,m,a)
 }
 function rod(p,q,r,R,t,m=0,n=6){
  const A=new T.Vector3(...p),B=new T.Vector3(...q),D=B.clone().sub(A).normalize();
  const u=new T.Vector3(abs(D.x)<.88?1:0,abs(D.x)<.88?0:1,0).cross(D).normalize(),v=D.clone().cross(u);
  function pt(base,i,w){let x=TAU*i/n;return base.clone().addScaledVector(u,w*cos(x)).addScaledVector(v,w*sin(x)).toArray()}
  for(let i=0;i<n;i++)quad(pt(B,i,R),pt(B,i+1,R),pt(A,i+1,r),pt(A,i,r),t,m)
 }
 function egg(x,y,z,w,h,d,t,m=0,n=10,r=7){
  const pt=(i,j)=>{let a=TAU*i/n,b=PI*j/r;return [x+w*cos(a)*sin(b),y+h*cos(b),z+d*sin(a)*sin(b)]};
  for(let j=0;j<r;j++)for(let i=0;i<n;i++)quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),t,m)
 }
 function mesh(){
  const g=new T.BufferGeometry();
  for(let [name,arr,n] of [['position',pos,3],['dye',color,3],['uv',uv,2],['part',group,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
  g.setIndex(idx);g.computeBoundingSphere();return new T.Mesh(g,material)
 }
 function triangles(vertices,indices,t,m){
  const start=pos.length/3;
  for(let p of vertices)vertex(p,p[0],p[2],t,m,0);
  for(let i of indices)idx.push(start+i)
 }
 return {quad,box,rod,egg,mesh,triangles}
}
function buildSkiff(T,mat,figureMat){
 const root=new T.Group(),h=modeller(T,mat),ember='#ffae47',brass='#f5ac50';
 // Original indexed hull, keel, gunwales, ribs and benches are retained
 // from the remeshed canoe. The whole assembly moves with the paddler.
 const wood=['#b87642','#2e211b','#f6d49c','#d09052','#63391d'];
 for(const {vert,faces,kind} of canoeMesh){
  h.triangles(vert,faces,wood[kind],10+kind)
 }
 // Individual bent floor planks, bevels and dark seams inside the hull.
 for(let i=-3;i<=3;i++){
  const x=.105*i,len=2.28-.071*i*i;
  for(let k=0;k<16;k++){
   const pt=(j,s)=>{let z=(j/8-1)*len;return [x+s*.049,.08+.33*abs(x*x)+.14*(z/2.4)**4,z]};
   h.quad(pt(k,-1),pt(k,1),pt(k+1,1),pt(k+1,-1),i%2?'#93562e':'#794527',13)
  }
 }
 // Lashing at the stems. A single oil lamp lights the bow.
 for(const side of [-1,1]){
  for(let i=0;i<6;i++){
   const z=2.56+i*.028,w=.174-.012*i,y=.685+i*.018;
   h.rod([-w,y,side*z],[w,y,side*z],.016,.017,i%2?'#874f28':'#c39963',0,5)
  }
 }
 for(let k=0;k<19;k++)h.box(0,.399,.52+.035*k,.66,.028,.034,['#a64b2d','#803528','#482522','#aa6942','#253839','#74291d'][k%6]);
 for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){
  let x=i*.202,z=.665+j*.285;
  for(let [r,t,y] of [[.098,'#d99d5b',.416],[.072,'#812e1c',.418],[.033,'#23262c',.42]])h.quad([x-r,y,z],[x,y,z-r],[x+r,y,z],[x,y,z+r],t)
 }
 // Coiled painter rope rather than a solid cylinder.
 for(let i=0;i<68;i++){
  const knot=t=>{let r=.072+t*.002;return [.93*r*cos(t*.39),.299+.009*cos(t*3),-1.63+r*sin(t*.39)]};
  h.rod(knot(i),knot(i+1),.014,.014,i%2?'#b7844d':'#cea36a',0,5)
 }
 h.rod([0,.28,-1.5],[0,.59,-2.49],.017,.017,'#bb874f');
 // Open wicker catch basket with crossing strands and a reinforced lip.
 for(let j=0;j<10;j++)for(let i=0;i<22;i++){
  function reed(k){
   let a=k*TAU/22,r=.202+.007*j+.004*cos((k+j)*PI);
   return [r*cos(a),.234+.031*j,1.58+r*.88*sin(a)]
  }
  h.rod(reed(i),reed(i+1),.017,.017,j%2?'#ab7036':'#d39854',0,4);
  if(j===0){
   let q=reed(i);
   h.rod(q,[q[0]*1.31,.534,1.58+(q[2]-1.58)*1.31],.009,.01,'#6d3717',0,4)
  }
 }
 h.egg(0,.477,1.58,.258,.026,.224,'#312119',0,14,4);
 for(let z of [-2.04]){
  const y=.491;
  h.rod([0,.26,z],[0,y,z],.036,.043,'#53321e',0);
  for(let k of [-1,1])h.egg(0,y+.13+k*.137,z,.115,.043,.106,'#715031',2);
  h.egg(0,y+.13,z,.081,.115,.081,ember,3);
  for(let s of [-1,1])h.rod([s*.084,y,z],[s*.084,y+.26,z],.011,.011,'#472a17',2)
 }
 root.add(h.mesh());
 const haul=[];
 for(let n=0;n<5;n++){
  const fish=modeller(T,mat);
  fish.egg(0,0,0,.064,.051,.139,'#ffb23c',2,8,5);
  fish.rod([0,0,.103],[0,0,.194],.013,.057,'#ec7230',0,5);
  fish.egg(.038,.032,-.079,.013,.013,.013,'#211525',4,5,3);
  const f=fish.mesh();haul.push(f);root.add(f);
  f.position.set(n%2?.084:-.084,.525+.038*Math.floor(n/2),1.58);
  f.rotation.y=.61*n-.95
 }
 const moveArms=fitRower(T,root,figureMat,mat);
 function stroke(){
  haul.forEach((f,n)=>{f.visible=n<catchCount;f.rotation.z=.16*sin(clock*3.7+n)});
  moveArms()
 }
 return {root,stroke}
}
function makeMudhif(T,mat,glowMat){
 const s=1,k=0;
 const batch=modeller(T,mat),lights=modeller(T,glowMat),{quad,box,rod,egg}=batch;
 const id=(k*2+(s+1)/2)%6,tone=beacon[id],wood='#593821',straw='#b28d57';
 const face=(x,y,z,w,h,t,m,a)=>quad([x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],[x-w/2,y-h/2,z],t,m,a);
 const bulb=(x,y,z,r,t)=>{egg(x,y,z,r,r*1.32,r,t,3,6,4);lights.quad([x-r*7,y+r*7,z+r],[x+r*7,y+r*7,z+r],[x+r*7,y-r*7,z+r],[x-r*7,y-r*7,z+r],t,0)};
 for(let side of [-1,1]){
  face(side*3.64,3.18,-3,4.51,6.44,'#ffffff',7);
  face(side*3.41,.81,-.32,3.4,1.8,'#ffffff',6)
 }
 // A barrel-vaulted reed guesthouse with bound structural ribs.
 const arch=(i,z,r=1)=>{let a=i/16*PI;return [cos(a)*2.68*r,.28+sin(a)*r*3.51,z]};
 for(let j=0;j<16;j++){
  quad(arch(j,-3.9),arch(j+1,-3.9),arch(j+1,1.7),arch(j,1.7),j%2?'#ce9c55':straw,8);
  quad(arch(j,1.69),arch(j+1,1.69),[arch(j+1,0)[0],.26,1.69],[arch(j,0)[0],.26,1.69],straw,8);
  for(let z of [-3.83,-2,-.18,1.77])rod(arch(j,z),arch(j+1,z),.09,.09,'#9d692e',0,5);
  for(let r of [.91,.85])rod(arch(j,1.75,r),arch(j+1,1.75,r),.049,.049,'#c99a5e',0,4)
 }
 box(0,.18,.11,5.83,.26,5.96,wood);
 for(let j=0;j<23;j++)box((j-11)*.247,.315,2.33,.238,.055,1.54,j%2?'#ad763d':'#805333');
 for(let x of [-2.69,-1.18,1.18,2.69]){
  box(x,.49,3,.139,1.06,.16,wood);bulb(x,1.06,3,.063,'#ffb03c')
 }
 for(let i of [-1,0,1]){
  let x=i*1.47,y=i?1.34:1.17,w=i?.99:1.45,h=i?1.03:1.64;
  box(x,y,1.719,w+.15,h+.18,.13,'#48291e');face(x,y,1.8,w,h,'#ffba65',9,i?1:2);
  for(let j of [-1,1])box(x+j*w*.52,y,1.833,.052,h+.21,.096,straw);
  if(i)box(x,y,1.84,.05,h,.064,wood)
 }
 // Woven ventilation slats sit under the apex of the reed arch.
 for(let i=-5;i<=5;i++){
  const y=2.38+.096*i;
  const half=.76-.068*abs(i);
  rod([-half,y,1.74],[half,y,1.74],.034,.034,i%2?'#885d30':'#d4aa6b',0,5)
 }
 for(let j=0;j<3;j++){
  const z=-3+j*1.68,x=-s*2.68;
  quad([x,1.65,z-.64],[x,1.65,z+.64],[x,.59,z+.64],[x,.59,z-.64],'#ffb565',9,1+(j+id)%5);
  box(x,1.69,z,.16,.074,1.38,wood)
 }
 // Tied bundles and a short landing for the approaching canoe.
 for(let side of [-1,1])for(let j=0;j<6;j++){
  const x=side*(1.03+j*.235);
  const y=3.51*Math.sqrt(1-(x/2.68)**2)+.23;
  rod([x,.33,1.71],[x,y,1.71],.037,.036,'#8d5b2b',8,5)
 }
 for(let j=0;j<7;j++)box(0,.26,3.18+j*.164,2.15,.098,.153,j%2?'#b6864b':'#926239');
 for(let x of [-1.03,1.03])box(x,.28,4.13,.126,1.01,.11,wood);
 const root=new T.Group();root.add(batch.mesh(),lights.mesh());return {root}
}
