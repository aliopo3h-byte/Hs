// The stairway is built in a camera-relative frame to avoid precision drift near the summit.
window.lanternScene = function(canvas, gapAt, reduced) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});
  const soft=gl?null:softwareView(canvas);
  if(!gl&&!soft)return null;
  let U={},array=new Float32Array(78000*12);
  let lost=false;
  canvas.addEventListener('webglcontextlost',()=>{lost=true});
  const vert=`
    attribute vec3 p,n,color;
    attribute vec2 uv;
    attribute float kind;
    uniform vec3 eye,right,up,forward;
    uniform vec2 lens;
    varying vec3 pos,N,C;
    varying vec2 coord;
    varying float m;
    void main(){
      vec3 r=p-eye;
      float z=dot(r,forward);
      gl_Position=vec4(dot(right,r)*lens.x,dot(up,r)*lens.y,z*1.005-1.4,z);
      pos=p;N=n;C=color;coord=uv;m=kind;
    }`;
  const frag=`
    precision highp float;
    varying vec3 pos,N,C;
    varying vec2 coord;
    varying float m;
    uniform sampler2D rock;
    uniform vec3 torch,eye;
    uniform vec4 light;
    uniform vec3 climate;
    uniform float lamp;
    void main(){
      if(m>4.5){
        float d=length(coord);
        float a=max(0.,1.-d);
        gl_FragColor=vec4(C*a*a,0.);
        return;
      }
      if(m>3.5){gl_FragColor=vec4(C,1.);return;}
      vec3 normal=normalize(N);
      vec3 view=normalize(eye-pos);
      if(dot(view,normal)<0.) normal=-normal;
      vec3 col=C;
      float gloss=0.095;
      if(m<1.5){
        vec3 tx=texture2D(rock,coord).rgb;
        float l=dot(tx,vec3(.3,.5,.2));
        float relief=texture2D(rock,coord+vec2(.0018,.0016)).g-l;
        normal=normalize(normal+vec3(-.64,.87,.3)*clamp(relief*2.7,-.42,.42));
        col*=mix(tx*1.85,vec3(.68),.08);
        gloss+=max(0.,l-.22)*.44;
        if(m<.5){
          float veg=smoothstep(.28,.62,l+sin(pos.y*.14)*.13+cos(coord.x*22.)*.17);
          col*=mix(vec3(1),vec3(.46,.85,.36),climate.x*veg);
        }else{
          col=mix(col,vec3(.84,.91,.99),climate.y*max(0.,normal.y)*.75);
        }
      }else{
        col*=.62+1.01*texture2D(rock,coord).r;
        gloss=m>2.5?.72:.065;
      }
      vec3 sun=normalize(vec3(.42,.68,-.58));
      vec3 sky=mix(vec3(.52,.73,.86),vec3(1.,.77,.55),climate.z);
      vec3 ray=torch-pos;
      float dist=length(ray);
      vec3 dir=normalize(ray);
      float fire=light.x/(1.+dist*dist*.0042);
      float hemi=.48+.28*normal.y+.44*max(0.,dot(normal,sun));
      float glint=pow(max(0.,dot(normal,normalize(sun+view))),23.);
      float rim=pow(1.-max(0.,dot(normal,view)),3.);
      vec3 warm=vec3(1.,.435,.13);
      vec3 rgb=col*sky*(hemi+light.y*.42)+sky*gloss*(glint+.2*rim);
      rgb+=warm*fire*(col*(.52+1.4*max(0.,dot(normal,dir)))+gloss*pow(max(0.,dot(normal,normalize(dir+view))),16.));
      rgb+=vec3(1.,.58,.18)*lamp/(1.+dot(pos-vec3(0,30,0),pos-vec3(0,30,0))*.0015);
      if(m<1.5){
        vec2 foot=(pos.xz-vec2(-1.,53.))/vec2(8.,5.);
        rgb*=1.-.66*exp(-dot(foot,foot))*max(0.,normal.y)*light.w;
        rgb*=.84+.16*smoothstep(44.,50.,length(pos.xz));
      }
      float fog=smoothstep(65.,205.,length(pos-eye))*.86;
      rgb=mix(rgb,sky*vec3(.24,.32,.36),fog);
      gl_FragColor=vec4(rgb,1.);
    }`;
  if(gl){
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  for(const name of ['eye','right','up','forward','lens','torch','light','climate','lamp'])U[name]=gl.getUniformLocation(program,name);

  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,array.byteLength,gl.DYNAMIC_DRAW);
  for(const [name,count,offset] of [['p',3,0],['n',3,3],['color',3,6],['uv',2,9],['kind',1,11]]){
    const i=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,count,gl.FLOAT,false,48,offset*4);
  }
  const stone=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,stone);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([96,96,96,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const photo=new Image();photo.onload=()=>{
    if(lost)return;
    gl.bindTexture(gl.TEXTURE_2D,stone);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo);
    gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  };photo.src='basalt.webp';
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  }
  const {sin,cos,min,max,sqrt,PI,floor,abs}=Math, step=PI/12, tau=PI*2;
  const add=(a,b,s=1)=>[a[0]+s*b[0],a[1]+s*b[1],a[2]+s*b[2]];
  const sub=(a,b)=>add(a,b,-1);
  const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
  const mix=(a,b,s)=>add(mul(a,1-s),b,s);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>mul(a,1/(sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])||1));
  const Y=[0,1,0],X=[1,0,0],Z=[0,0,1],white=[1,1,1];
  const ring=(a,y,r)=>[r*sin(a),y,r*cos(a)];
  const rand=i=>{const n=sin(i*84.125+9)*43758.545;return n-floor(n)};
  let idx=0,clock=0;
  const halos=[];
  function vtx(p,n,col,m,u,v){
    array[idx++]=p[0];array[idx++]=p[1];array[idx++]=p[2];
    array[idx++]=n[0];array[idx++]=n[1];array[idx++]=n[2];
    array[idx++]=col[0];array[idx++]=col[1];array[idx++]=col[2];
    array[idx++]=u;array[idx++]=v;array[idx++]=m;
  }
  function face(a,b,c,d,color,m=2,u=0,v=0,w=.1,h=.1,n1,n2){
    const n=n1||unit(cross(sub(b,a),sub(c,a))), r=n2||n;
    vtx(a,n,color,m,u,v);vtx(b,r,color,m,u+w,v);vtx(c,r,color,m,u+w,v+h);
    if(d){vtx(a,n,color,m,u,v);vtx(c,r,color,m,u+w,v+h);vtx(d,n,color,m,u,v+h)}
  }
  // Lathed parts in an arbitrary local basis: limbs, bronze bands, spires and beams.
  function rod(a,b,r,s,col,m=2,segments=8,cap=false){
    const D=unit(sub(b,a)),A=unit(cross(D,abs(D[1])<.94?Y:Z)),B=cross(D,A);
    let n=A,base=add(a,A,r),tip=add(b,A,s);
    for(let i=1;i<=segments;i++){
      const f=i/segments*tau, nn=add(mul(A,cos(f)),B,sin(f)),bb=add(a,nn,r),tt=add(b,nn,s);
      face(base,bb,tt,tip,col,m,i*.04,.17,.04,.17,n,nn);
      if(cap){face(base,bb,a,null,col,m);face(tip,tt,b,null,col,m)}
      n=nn;base=bb;tip=tt;
    }
  }
  function ball(p,w,h,d,col,m=2,sides=9,layers=6){
    let prev=[];
    for(let j=0;j<=layers;j++){
      let cur=[],y=j/layers*PI-PI/2;
      for(let i=0;i<=sides;i++){
        const a=i/sides*tau, n=[cos(a)*cos(y),sin(y),sin(a)*cos(y)];
        const b=add(p,[n[0]*w,n[1]*h,n[2]*d]);cur.push(b);
        if(i&&j)face(prev[i-1],prev[i],b,cur[i-1],col,m,i*.05,j*.03,.05,.03,unit(sub(prev[i-1],p)),unit(sub(b,p)));
      }
      prev=cur;
    }
  }
  const metal=[.66,.395,.16], iron=[.165,.175,.17],coal=[.052,.044,.039],boot=[.185,.103,.068];
  const cloak=[.445,.061,.054],red=[.321,.037,.033],linen=[.27,.21,.14],skin=[.5,.286,.17];
  const glow=[1,.45,.094],core=[1,.88,.53],marble=[.76,.75,.73];
  function flame(o,size){
    for(let i=0;i<5;i++){
      const h=size*(.62+.35*cos(i*2.7+clock*12)),x=size*.14*sin(i*4+clock*7);
      const a=add(o,[size*.12*sin(i*2),0,size*.08*cos(i*2)]);
      const b=add(a,[x,h*.8,-x*.45]);
      rod(a,b,size*(i?.098:.18),.03,i<2?core:glow,4,5);
    }
    halos.push([add(o,Y,size*.33),size*1.5,[.85,.26,.044]]);
  }


  function architecture(p,finish,grow,st){
    const top=(finish-p)*4, base=-p*4, angle=p*step;
    // The masonry, cornice and deep stair treads use one repeating texture.
    for(let i=0;i<48;i++){
      const a=i*tau/48-angle,b=a+tau/48;
      const lo=max(-127,base-3),hi=min(135,top);
      const na=ring(a,0,1),nb=ring(b,0,1);
      if(hi>lo)for(let low=lo;low<hi;low+=gl?300:21){
        const high=min(hi,low+(gl?300:21));
        face(ring(a,low,44),ring(b,low,44),ring(b,high,44),ring(a,high,44),white,0,i/16,-(low-base)/96,1/16,(low-high)/96,na,nb);
      }
      if(base>-105){
        face(ring(a,base,44),ring(b,base,44),ring(b,base,82),ring(a,base,82),marble,1,i/16,0,1/16,.45);
        face(ring(a,base,82),ring(b,base,82),ring(b,base-100,82),ring(a,base-100,82),marble,0,i/10,0,.1,1.3,na,nb);
      }
      if(top<112){
        face(ring(a,top,65),ring(b,top,65),[0,top,0],null,marble,1,0,0,.08,.74);
        face(ring(a,top-4,65),ring(b,top-4,65),ring(b,top,65),ring(a,top,65),white,1,.05,.04,.12,.06);
      }
    }
    for(let j=max(0,floor(p)-30);j<=min(finish-1,floor(p)+31);j++){
      if(gapAt(j))continue;
      const a=(j-p-.5)*step,b=a+step,y=(j-p)*4;
      if(cos(a)<-.66)continue;
      const r=64-.7*rand(j),shade=.84+.2*rand(j*112);
      const tread=[shade,shade*.98,shade*.93],u=rand(j*11),v=rand(j*13);
      const A=ring(a,y,43.2),B=ring(b,y,43.2),D=ring(a,y,r),C=ring(b,y,r);
      const rimA=ring(a,y-.52,r+.48),rimB=ring(b,y-.52,r+.48);
      const qA=ring(a,y-5,r-1),qB=ring(b,y-5,r-1);
      face(A,B,C,D,tread,1,u,v,.116,.205);
      face(D,C,rimB,rimA,[1,.94,.82],1,u,v,.16,.008);
      face(rimA,rimB,qB,qA,marble,1,u,v,.16,.046);
      face(A,D,rimA,add(A,Y,-.52),tread,1,u,v,.19,.008);
      face(add(A,Y,-.52),rimA,qA,add(A,Y,-5),marble,1,u,v,.19,.05);
      face(qA,qB,add(B,Y,-5),add(A,Y,-5),iron,1);
      face(B,C,qB,add(B,Y,-5),marble,1);
      if(j%3===0){
        rod(ring(a,y-3,59),ring(a,y-18,43),1.3,2.2,iron,3,6);
        rod(ring(a,y,62),ring(a,y+4,62),1,1.2,iron,3,6,true);
        rod(ring(a,y+3.6,62),ring(a,y+4.05,62),1.3,1.3,metal,3,6,true);
      }
      if(gapAt(j+1)||gapAt(j-1)){
        rod(ring(a,y+.13,r-1),ring(b,y+.13,r-1),.15,.15,glow,4,4);
        for(let i=0;i<4;i++)ball(ring(a+step*rand(i),y+.18,46+i*4),1,.6,.9,iron,1,4,3);
      }
    }
    // Narrow lantern niches cast shafts of amber light onto the wall.
    for(let j=max(2,floor(p/8)*8-22);j<min(finish-10,p+22);j+=8){
      const a=(j-p)*step,y=(j-p)*4+10;
      if(cos(a)<-.6)continue;
      const center=ring(a,y,44.1), side=ring(a+PI/2,0,1),f=ring(a,0,1);
      const point=(x,h,d)=>add(add(add(center,side,x),Y,h),f,d);
      face(point(-3,0,0),point(3,0,0),point(3,12,0),point(-3,12,0),[1,.54,.15],4);
      for(let k=0;k<9;k++){
        let x=k*PI/9,b=x+PI/9;
        const arch=(a,r)=>point(r*cos(a),12+r*sin(a),.1);
        face(arch(x,3),arch(b,3),point(0,12,0),null,glow,4);
        face(arch(x,3),arch(b,3),arch(b,4.8),arch(x,4.8),marble,1);
      }
      for(let k=-1;k<=1;k++)rod(point(k*2,0,.22),point(k*2,14,.22),.19,.19,iron,2,4);
      for(let k=0;k<4;k++)rod(point(-3,k*3,.4),point(3,k*3,.4),.13,.13,iron,2,4);
      for(let k of [-1,1])rod(point(k*3.6,0,.1),point(k*3.6,12,.1),.75,.85,marble,1,6);
      rod(point(-4.8,0,.1),point(4.8,0,.1),1.15,1.15,marble,1,6,true);
      halos.push([point(0,7,2),13,[.56,.19,.035]]);
      if(st===1){
        for(let i=0;i<4;i++)for(let k=0;k<13;k++){
          const q=point((i%2?1:-1)*(5.3+i*.7)+sin(k)*.5,14-k*1.8-i,.32);
          ball(q,.72,1.5,.65,[.12,.32,.09],2,4,3);
        }
      }
    }
    if(top<105){
      const pillar=(y,r,h,s,c)=>rod([0,top+y,0],[0,top+y+h,0],r,s,c,3,20,true);
      pillar(0,14,4,13,iron);pillar(4,11,16,7,metal);pillar(20,9,5,14,iron);
      pillar(25,15,1,15,metal);pillar(45,15,1,15,metal);pillar(46,15,11,1,iron);
      for(let i=0;i<8;i++){
        const a=i*PI/4;
        rod(ring(a,top+25,13),ring(a,top+45,13),.63,.63,metal,3);
      }
      if(grow>0)flame([0,top+26,0],grow*20);
    }
  }

  function traveler(p,speed,jump,duck,raise,moving,lit){
    const cy=p*PI,walk=min(1,speed/3.6),air=min(1,jump/4),sway=sin(cy)*walk;
    const fraction=p%1;
    const floorY=(fraction<.36?-fraction:fraction>.64?1-fraction:(fraction-.36)/.28-fraction)*4;
    const base=jump+floorY*(1-air)*(.8-.5*walk),body=base-duck*8+.52*abs(sway)+.2*sin(clock*2);
    const hip=[-1.1*duck,body+14,53],chest=[1+2.6*duck,body+23-1.8*duck,53+.38*sway];
    // Solve both knees from the boot contact point and thigh length.
    for(let s of [-1,1]){
      const thigh=add(hip,Z,1.65*s);
      const stride=s*4.9*sway*(1-air),lift=max(0,s*cos(cy))*walk*3.3;
      const foot=[stride+(s===1?2.1:-2.1)+air*s*3,base+1.4+(lift+stride*.26)*(1-air)+air*(s===1?4:1),53+s*2.3];
      const mid=mix(thigh,foot,.52),dir=sub(foot,thigh);
      const knee=add(mid,unit(cross(Z,dir)),sqrt(max(.3,48-(dir[0]*dir[0]+dir[1]*dir[1])*.25)));
      rod(thigh,knee,2.13,1.54,coal,2,9);
      rod(knee,foot,1.65,1.16,boot,2,10);
      for(let k=0;k<3;k++){
        const q=mix(knee,foot,.18+k*.3);
        rod(q,mix(knee,foot,.26+k*.3),1.78-k*.16,1.78-k*.16,k?iron:metal,3,8);
      }
      ball(knee,1.72,1.53,1.6,iron,3);
      ball(add(foot,[.94,-.37,0]),2.66,1.15,1.34,boot);
      ball(add(foot,[1,-1.08,0]),2.7,.46,1.34,coal);
    }
    rod(add(hip,Y,-2),chest,4.6,4.4,boot,2,12,true);
    for(let j=0;j<7;j++){
      const q=mix(hip,chest,j/7),d=mix(hip,chest,(j+1)/7),r=3.87+.48*j/7;
      rod(q,d,r+.29,r,j<2?boot:j%2?metal:[.42,.215,.09],3,14);
    }
    rod(hip,add(hip,Y,1.8),4.44,4.44,coal,2,13);
    // Torch arm, leather vambraces and layered bronze pauldrons.
    let fire;
    for(let s of [-1,1]){
      const shoulder=add(chest,[s*sway*.78,0,s*4.48]);
      const elbow=add(shoulder,s===1?[3.8,.1+raise*3,1.85]:[-1.7+sway*3,-5,-1.7]);
      const hand=add(elbow,s===1?[3.5-raise*2,4.4+raise,-.6]:[4.4,-2.4+sway,-.6]);
      rod(shoulder,elbow,2.14,1.42,coal,2,9);
      rod(elbow,hand,1.63,1.05,boot,2,9);
      for(let j=0;j<3;j++){
        let q=add(shoulder,[.3,-j*.68,s*j*.34]);
        ball(q,2.85-j*.2,1.5,2.3-j*.13,j%2?iron:metal,3);
        rod(mix(elbow,hand,j*.33),mix(elbow,hand,j*.33+.08),1.72-j*.18,1.72-j*.18,metal,3,8);
      }
      ball(hand,1.18,1.38,1.19,skin);
      if(s===1){
        const shaft=[.19+.06*cos(clock*3),1,.04];
        fire=add(hand,shaft,7.45);
        rod(add(hand,shaft,-4.6),fire,.48,.62,boot,2,7);
        rod(add(fire,shaft,-3),fire,.72,1.31,iron,3,8,true);
        for(let j=0;j<3;j++)rod(add(fire,shaft,-j),add(fire,shaft,.3-j),1.36-j*.16,1.36-j*.16,metal,3);
        if(lit)flame(fire,6);
      }
    }
    const head=add(chest,[.85+duck,4.4,.1]);
    ball(add(head,[1.26,.02,0]),2.56,3.59,2.66,skin);
    ball(add(head,[1.95,-1.41,0]),2.05,2.27,2.59,coal);
    ball(add(head,[3.43,-.38,0]),.96,.82,.62,skin);
    // The hem flares over the collar. Pull the crown back from the brow.
    const profile=[
      [-4.7,-.5,5.6,5.05],[-4.3,-.55,5.8,5.3],[-3.65,-.79,5.34,4.83],
      [-3.25,-.94,5.6,4.9],[-2.54,-1.1,4.72,4.39],[-1.4,-.75,4.36,4.05],
      [.34,-.52,4.22,3.99],[1.52,-.33,4.49,3.87],[2.86,-.06,4.59,3.55],
      [3.6,-.13,4.3,3.26],[4.69,-.74,3.47,2.6],[5.37,-1.47,2.53,1.79],
      [5.95,-2.35,1.59,.92],[6.28,-3.75,0,0]
    ];
    let last=[];
    for(let j=0;j<profile.length;j++){
      const [y,x,rx,rz]=profile[j], row=[];
      for(let i=0;i<=26;i++){
        const a=tau*i/26,fold=.034*sin(7*a-.33*j)+.04*cos(4*a+.2*j);
        const drape=(1+fold)*rz;
        const q=add(head,[x+cos(a)*rx*(1+fold*.6),y+rz*.085*sin(a*4+j*.7)-.24*cos(a),sin(a)*drape]);
        row.push(q);
        if(i&&j){
          const edge=i===1||i===26;
          const shade=.8+.12*sin(a*7-j*.26)+.1*cos(j*1.7);
          const col=edge&&j<9?[.39,.163,.067]:mul(red,shade);
          face(last[i-1],last[i],q,row[i-1],col,2,(i-1)*.02,j*.028,.02,.028);
        }
      }
      last=row;
    }
    for(let k=0;k<4;k++){
      const a=add(chest,[0,.52*k,0]);
      ball(a,5.52-k*.45,1.40,5.45-k*.51,k%2?red:mul(cloak,.68),2,14,5);
    }
    for(let k=0;k<4;k++){
      const a=add(chest,[-.55,-1.15-k*.75,4.75+k*.48]);
      const b=add(a,[0,.5,0]);
      rod(a,b,2.5-k*.23,2.2-k*.2,k%2?metal:iron,3,12,true);
      for(let j=0;j<4;j++)ball(add(b,ring(-j*.6,0,2.36-k*.22)),.18,.18,.18,metal,3,5,3);
    }
    const fastener=add(chest,[-3.33,.15,3.73]);
    ball(fastener,.86,1.13,.82,metal,3);
    ball(add(fastener,[-.41,.02,.49]),.52,.68,.43,iron,3);

    // A folded cloak attached at both shoulders, gusts reach the hem last.
    let row=[];
    for(let j=0;j<=14;j++){
      const t=j/14, next=[];
      for(let i=0;i<=18;i++){
        const u=i/9-1, pleat=sin(14*u+t*1.5)*(.55+t*.38);
        const wind=sin(5*t-clock*3+3*u)*1.2*t*t;
        const a=[chest[0]-4.85+u*u*3.4+pleat-3*t-duck*(2.9*t+.24)-(7+walk*5+air*5)*t*t+wind,
          chest[1]+1-(19-6*duck-air*3)*t+wind+t*t*(1.4*sin(u*4)+.66*sin(u*21)),
          chest[2]+u*(5+t*2.8)+sin(t*4-clock*3)*t*1.4];
        next.push(a);
        if(i&&j){
          const edge=i===1||i===18||j===14;
          const color=edge?[.32,.164,.078]:mul(cloak,.76+.24*cos(u*14+1.52*t)+.055*sin(i*17+j*2));
          face(row[i-1],row[i],a,next[i-1],color,2,i/45,t*.44,.022,.031);
        }
      }
      row=next;
    }
    return fire;
  }


  function obstacles(p,things){
    for(const o of things){
      const diff=o.q-p,a=diff*step;
      if(diff>10||diff< -4)continue;
      let loc=ring(a,o.y-p*4,53);
      if(o.kind==='barrel'){
        const end=ring(a,0,5),base=add(loc,end,-1),tip=add(loc,end);
        rod(base,tip,4.1,4.1,[.56,.26,.092],2,14,true);
        for(let q of [-.85,-.06,.85])rod(add(loc,end,q),add(loc,end,q+.11),4.24,4.24,iron,3,14);
        const spoke=add(ring(a+PI/2,0,3.8*sin(o.rot)),Y,3.8*cos(o.rot));
        rod(add(tip,spoke),add(tip,spoke,-1),.4,.4,metal,3);
      }else if(o.kind==='raven'){
        const w=sin(clock*14+o.ph)*9;
        ball(loc,4,2,2,coal);
        ball(add(loc,[-3,1,0]),1.78,1.78,1.78,iron);
        rod(add(loc,[-4,1,0]),add(loc,[-6,.3,0]),.72,0,glow,4);
        for(let s of [-1,1])for(let i=0;i<7;i++){
          const mid=add(loc,[-2+i,.55*w+1,6*s]);
          const tip=add(loc,[i*1.53-1,w,(14-i*.6)*s]);
          face(add(loc,[i-3,0,0]),mid,tip,add(mid,[1,-1,0]),[.08,.099,.14]);
        }
      }else if(o.kind==='fall'){
        const ground=ring(a,diff*4+.5,53);
        for(let i=0;i<12;i++)rod(add(ground,ring(i*PI/6,0,5.2)),add(ground,ring((i+1)*PI/6,0,5.2)),.2,.2,[1,.14,.028],4,3);
        if(o.wait<=0){
          if(o.ice)rod(loc,add(loc,Y,12),.2,4,[.55,.92,1],3,6,true);
          else ball(loc,4.4,5,4,marble,1,6,4);
        }
      }else{
        loc[1]+=1.5+sin(clock*3);
        if(o.kind==='ember')flame(loc,5);
        else{
          const axis=ring(clock*2,0,1);
          for(let j=0;j<10;j++){
            const pt=k=>add(add(loc,Y,cos(k*PI/5)*(k%2?1.3:3.8)),axis,sin(k*PI/5)*(k%2?1.3:3.8));
            face(pt(j),pt(j+1),loc,null,j%2?core:glow,4);
          }
          halos.push([loc,7,[.8,.42,.1]]);
        }
      }
    }
  }
  // The arm is real geometry in the same depth buffer as the landing.
  // Lead with the knuckles, recoil on contact, then pull the elbow back.
  function strikeArm(t){
    if(t<-.66||t>1.22||reduced)return;
    const out=t<0?(-t/.66)**1.9:(t/1.22)**1.5;
    const kick=t<0?0:5*sin(t*12)*Math.exp(-t*5);
    const base=[25+41*out,25+100*out+kick,52+40*out+kick];
    const fore=unit([.88,.47+out*.57,.67]);
    const at=(x,y,z)=>add(base,[x,y,z]);
    const slate=[.185,.238,.242],lightRock=[.27,.31,.31],cuff=[.36,.225,.115];
    const knuckle=at(-1,-3,0), wrist=add(base,fore,16);
    rod(base,add(base,fore,117),10.4,21,slate,2,14);
    ball(base,11.1,11,11.3,slate,2,14,10);
    for(let i=0;i<4;i++){
      const z=(i-1.5)*5.7;
      const d=add(knuckle,[-9-.32*z,i===3?1.3:0,z+1.4]);
      const first=add(d,[3,8,1.5]),tip=add(d,[6,-4.6,-1]);
      ball(d,4.1,5.3,3.72,lightRock,2,9,7);
      rod(d,first,3.87,3.36,slate,2,9);
      ball(first,4.42,4.48,3.45,slate,2);
      rod(d,tip,3.79,3.05,slate,2,10);
      ball(tip,3.5,3.5,3.24,iron,2);
      for(let j=0;j<2;j++){
        const v=add(d,[-3.86,.45+j,.22]);
        rod(v,add(v,[.28,.25,1.55]),.072,.04,glow,4,4);
      }
    }
    rod(at(7,3,10),at(-3,-6,11),4.4,3.55,slate,2,12);
    ball(at(-2,-6,11),4.8,4.1,4.4,slate,2);
    rod(wrist,add(wrist,fore,17),13.6,16.2,cuff,3,18,true);
    for(let i of [0,1.9,8,15.5,17]){
      rod(add(wrist,fore,i),add(wrist,fore,i+.71),13.85+.15*i,13.85+.15*i,metal,3,20,true);
    }
    if(t>=0&&t<.52){
      const radius=t*80;
      for(let j=0;j<18;j++){
        const a=j*tau/18,b=(j+1)*tau/18;
        const pt=k=>add([0,2.4,53],ring(k,0,radius));
        rod(pt(a),pt(b),.38,.34,glow,4,4);
      }
    }
  }

  let vw=0,vh=0,res=1,slow=0,fast=0;
  function draw(s){
    if(lost||gl?.isContextLost())throw Error('No graphics context');
    const {p,spd,jump,duck,raise,lit,flash,shake,env,things,st,finish,beacon,strike,dt}=s;
    if(dt>.028)slow++;else slow=max(0,slow-1);
    if(dt<.019)fast++;else fast=0;
    if(slow>32&&res>.65){res*=.8;slow=0;vw=0}
    if(fast>210&&res<1){res=min(1,res/.8);fast=0;vw=0}
    if(vw!==innerWidth||vh!==innerHeight){
      vw=innerWidth;vh=innerHeight;
      const density=min(devicePixelRatio||1,1.75,sqrt((gl?1250000:225000)/(vw*vh)))*res;
      canvas.width=Math.round(vw*density);canvas.height=Math.round(vh*density);
      gl?.viewport(0,0,canvas.width,canvas.height);
    }
    const aspect=vw/vh,slim=max(0,min(1,(1-aspect)*1.76)),end=max(0,1-(finish-p)/6);
    clock=s.time;idx=0;halos.length=0;
    const bounce=reduced?0:.19*sin(2*p*PI)*min(1,spd/4);
    const tremor=reduced?0:shake;
    const eye=[-33-9*slim-24*end,30+bounce+jump*.58+3*end+sin(clock*75)*tremor,114-6*slim+11*end];
    const focus=[7-3*slim,17+jump*.72+end*6+sin(clock*58)*tremor,55-27*end];
    const forward=unit(sub(focus,eye)),right=unit(cross(forward,Y)),up=cross(right,forward);
    const lens=1/Math.tan((51+slim*22+6*end)*PI/360);
    if(gl){
    gl.uniform3fv(U.eye,eye);gl.uniform3fv(U.forward,forward);gl.uniform3fv(U.right,right);gl.uniform3fv(U.up,up);
    gl.uniform2f(U.lens,lens/aspect,lens);
    gl.uniform3f(U.climate,env.leaf,env.snow,env.dawn);
    gl.uniform1f(U.lamp,beacon);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    }
    architecture(p,finish,beacon,st);
    const torch=traveler(p,spd,jump,duck,raise,s.climbing,lit);
    obstacles(p,things);
    if(s.attack>=0)strikeArm(s.attack-2.51);
    const glowLevel=lit?1.46+(reduced?0:.09*sin(clock*13)):.015;
    if(gl){gl.uniform3fv(U.torch,torch);gl.uniform4f(U.light,glowLevel,flash,0,1-min(1,jump/10));}
    if(!reduced){
      if(strike>=0&&strike<2.5){
        // Impact launches stones out of the wall, then gravity pulls them below the stairs.
        for(let i=1;i<=44;i++){
          const t=max(0,strike-rand(i+8)*.2),k=rand(i+55);
          const a=ring((i%5)*.22,12+k*14,45);
          const pt=add(a,[(rand(i)-.5)*64*t,(k*65+5)*t-56*t*t,t*(16+37*rand(i+6))]);
          const r=.3+rand(i+1)*2.5;
          if(t>0)ball(pt,r,r*.68,r*.8,marble,1,5,3);
        }
      }
      for(let i=0;i<30&&lit;i++){
        const t=(clock*.92+rand(i))%1,loc=add(torch,[-t*(5+rand(i)*11),2+t*14-t*t*5,sin(i+clock*3)*t*2]);
        rod(loc,add(loc,Y,.45),.06,.02,glow,4,3);
      }
    }
    const solid=idx/12;
    if(soft){
      if(idx>array.length)throw Error('Scene capacity exceeded');
      soft(array,solid,eye,right,up,forward,lens,torch,glowLevel,env,flash,halos);
      return;
    }
    for(const [pos,rgbRadius,col] of halos){
      const corner=(x,y)=>add(add(pos,right,rgbRadius*x),up,rgbRadius*y);
      face(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),col,5,-1,-1,2,2);
    }
    if(idx>array.length)throw Error('Scene capacity exceeded');
    gl.bufferSubData(gl.ARRAY_BUFFER,0,array.subarray(0,idx));
    gl.drawArrays(gl.TRIANGLES,0,solid);
    if(idx/12>solid){
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES,solid,idx/12-solid);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
  }
  return draw;
};


// Perspective-correct texture mapping for browsers with hardware graphics disabled.
function softwareView(canvas){
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return null;
  const {min,max,abs,ceil,floor,sqrt}=Math;
  let w,h,pixels,frame,zbuffer;
  const gray=new Uint8Array(512*512).fill(100);
  const image=new Image();
  image.onload=()=>{
    const temp=document.createElement('canvas');
    temp.width=temp.height=512;
    const tc=temp.getContext('2d');tc.drawImage(image,0,0,512,512);
    const px=tc.getImageData(0,0,512,512).data;
    for(let j=0;j<gray.length;j++)gray[j]=px[j*4+1];
  };
  image.src='basalt.webp';
  const pack=(r,g,b)=>0xff000000|(min(255,r)|0)|((min(255,g)|0)<<8)|((min(255,b)|0)<<16);
  const out=new Float32Array(8*3);
  return function render(data,count,eye,right,up,dir,lens,torch,fire,env,flash,halos){
    if(w!==canvas.width||h!==canvas.height){
      w=canvas.width;h=canvas.height;frame=ctx.createImageData(w,h);
      pixels=new Uint32Array(frame.data.buffer);zbuffer=new Float32Array(w*h);
    }
    pixels.fill(0);zbuffer.fill(0);
    const f=h*lens*.5, hw=w*.5,hh=h*.5;
    const ex=eye[0],ey=eye[1],ez=eye[2];
    const skyR=.57+env.dawn*.4,skyG=.76+env.dawn*.1,skyB=.86-env.dawn*.21;
    for(let a=0;a<count*12;a+=36){
      const mode=data[a+11],tex=mode<3.5;
      let skip=false;
      for(let i=a,k=0;k<24;k+=8,i+=12){
        const x=data[i],y=data[i+1],z=data[i+2],dx=x-ex,dy=y-ey,dz=z-ez;
        const depth=dx*dir[0]+dy*dir[1]+dz*dir[2];
        if(depth<.65){skip=true;break}
        const inv=1/depth;
        out[k]=hw+f*inv*(dx*right[0]+dy*right[1]+dz*right[2]);
        out[k+1]=hh-f*inv*(dx*up[0]+dy*up[1]+dz*up[2]);
        out[k+2]=inv;
        out[k+3]=data[i+9]*512*inv;out[k+4]=data[i+10]*512*inv;
        let r=data[i+6],g=data[i+7],b=data[i+8];
        if(mode<3.5){
          let nx=data[i+3],ny=data[i+4],nz=data[i+5];
          if(nx*dx+ny*dy+nz*dz>0){nx=-nx;ny=-ny;nz=-nz}
          const sun=.48+.28*ny+.44*max(0,nx*.42+ny*.68-nz*.58)+flash*.4;
          const lx=torch[0]-x,ly=torch[1]-y,lz=torch[2]-z,dd=lx*lx+ly*ly+lz*lz;
          const hot=fire*(.52+1.4*max(0,(nx*lx+ny*ly+nz*lz)/sqrt(dd+.01)))/(1+dd*.0042);
          const fog=max(0,min(.84,(depth-75)/150));
          r=r*(skyR*sun+hot)*(1-fog)+fog*.13;
          g=g*(skyG*sun+hot*.435)*(1-fog)+fog*.23;
          b=b*(skyB*sun+hot*.13)*(1-fog)+fog*.3;
          if(mode<.5&&env.leaf>0){r*=1-env.leaf*.4;b*=1-env.leaf*.5}
          if(mode===1&&ny>.7&&env.snow>0){r+=env.snow*.35;g+=env.snow*.38;b+=env.snow*.38}
        }
        out[k+5]=r*255;out[k+6]=g*255;out[k+7]=b*255;
      }
      if(skip)continue;
      const x0=out[0],x1=out[8],x2=out[16],y0=out[1],y1=out[9],y2=out[17];
      const xa=max(0,ceil(min(x0,x1,x2))),xb=min(w-1,floor(max(x0,x1,x2)));
      if(xa>xb)continue;
      const ya=max(0,ceil(min(y0,y1,y2))),yb=min(h-1,floor(max(y0,y1,y2)));
      if(ya>yb)continue;
      const det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);
      if(abs(det)<.017)continue;
      const ax=(y1-y2)/det,ay=(x2-x1)/det,bx=(y2-y0)/det,by=(x0-x2)/det;
      for(let y=ya;y<=yb;y++){
        let u=ax*(xa-x2)+ay*(y-y2),v=bx*(xa-x2)+by*(y-y2);
        for(let x=xa,i=w*y+x;x<=xb;x++,i++,u+=ax,v+=bx){
          if(u<-.00001||v<-.00001||u+v>1.00001)continue;
          const t=1-u-v,inv=u*out[2]+v*out[10]+t*out[18];
          if(inv<=zbuffer[i])continue;
          zbuffer[i]=inv;
          let intensity=1;
          if(tex){
            const tx=floor((u*out[3]+v*out[11]+t*out[19])/inv)&511;
            const ty=floor((u*out[4]+v*out[12]+t*out[20])/inv)&511;
            const texel=gray[(ty<<9)+tx];
            intensity=mode<1.5?.04+texel*.00675:.61+texel*.0043;
          }
          pixels[i]=pack((u*out[5]+v*out[13]+t*out[21])*intensity,
            (u*out[6]+v*out[14]+t*out[22])*intensity,(u*out[7]+v*out[15]+t*out[23])*intensity);
        }
      }
    }
    ctx.putImageData(frame,0,0);
    ctx.globalCompositeOperation='lighter';
    for(const [o,r] of halos){
      const dx=o[0]-ex,dy=o[1]-ey,dz=o[2]-ez,z=dx*dir[0]+dy*dir[1]+dz*dir[2];
      if(z<1)continue;
      const x=hw+f*(dx*right[0]+dy*right[1]+dz*right[2])/z;
      const y=hh-f*(dx*up[0]+dy*up[1]+dz*up[2])/z,R=f*r/z;
      if(x+R<0||x-R>w||y+R<0||y-R>h)continue;
      if(x>=0&&x<w&&y>=0&&y<h&&zbuffer[(y|0)*w+(x|0)]>1/(z-3))continue;
      const glow=ctx.createRadialGradient(x,y,0,x,y,R);
      glow.addColorStop(0,'#ff6316aa');glow.addColorStop(.48,'#f8491029');glow.addColorStop(1,'#ff440000');
      ctx.fillStyle=glow;ctx.fillRect(x-R,y-R,2*R,2*R);
    }
    ctx.globalCompositeOperation='source-over';
  };
}

