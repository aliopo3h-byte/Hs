// Only devices without WebGL need this worker. Let input, damage windows and
// audio run on the game clock, while the rasterizer consumes the newest pose.
const offThread=typeof document==='undefined'&&typeof self!=='undefined'&&typeof window==='undefined';
const sceneScript=typeof document!=='undefined'?document.currentScript?.src:null;
function asyncRasterizer(canvas,gapAt,reduced){
  if(!sceneScript||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||
     !OffscreenCanvas.prototype.transferToImageBitmap)return;
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return;
  let worker;
  try{worker=new Worker(sceneScript)}catch{return}
  let pending=false,local=null,last=0;
  const detach=()=>{
    if(local)return;
    worker.terminate();
    local=buildScene(canvas,gapAt,reduced,true);
  };
  worker.onerror=detach;
  worker.onmessage=({data})=>{
    const img=data.frame;
    if(!img){detach();return}
    try{
      if(canvas.width!==img.width||canvas.height!==img.height){
        canvas.width=img.width;canvas.height=img.height;
      }
      ctx.clearRect(0,0,img.width,img.height);
      ctx.drawImage(img,0,0);
    }finally{
      img.close();pending=false;
    }
  };
  return s=>{
    if(local)return local(s);
    if(pending){
      if(performance.now()-last>3500){detach();local(s)}
      return;
    }
    pending=true;last=performance.now();
    const gaps=[];
    for(let i=Math.max(0,Math.floor(s.p)-31);i<=Math.min(s.finish,Math.floor(s.p)+32);i++)
      if(gapAt(i))gaps.push(i);
    const env={leaf:s.env.leaf,snow:s.env.snow,dawn:s.env.dawn};
    try{
      worker.postMessage({state:{...s,env},width:innerWidth,height:innerHeight,pixelRatio:devicePixelRatio,gaps,reduced});
    }catch{detach();local(s)}
  };
}
if(offThread){
  const target=new OffscreenCanvas(1,1);
  let render,missing,previous=0;
  self.onmessage=({data})=>{
    try{
      const {state,width,height,pixelRatio,gaps,reduced}=data;
      self.innerWidth=width;self.innerHeight=height;self.devicePixelRatio=pixelRatio;
      missing=gaps;
      if(!render)render=buildScene(target,i=>missing.includes(i),reduced,true);
      const now=performance.now();
      if(previous)state.dt=Math.min(.1,(now-previous)*.001);
      previous=now;
      render(state);
      const frame=target.transferToImageBitmap();
      self.postMessage({frame},[frame]);
    }catch{self.postMessage({failed:true})}
  };
}else window.lanternScene=buildScene;

// The stairway is built in a camera-relative frame to avoid precision drift near the summit.
function buildScene(canvas, gapAt, reduced, direct=false) {
  const gl=direct?null:canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});
  if(!gl&&!direct){
    const draw=asyncRasterizer(canvas,gapAt,reduced);
    if(draw)return draw;
  }
  const soft=gl?null:softwareView(canvas);
  if(!gl&&!soft)return null;
  let U={},array=new Float32Array((gl?143000:87000)*12);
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
      gl_Position=vec4(dot(right,r)*lens.x,dot(up,r)*lens.y,z*1.002-1.4,z);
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
      if(m>4.5&&m<5.5){
        float d=length(coord);
        float a=max(0.,1.-d);
        gl_FragColor=vec4(C*a*a,0.);
        return;
      }
      if(m>8.5){
        float a=smoothstep(-72.,-14.,pos.y);
        gl_FragColor=vec4(C*a,a);return;
      }
      if(m>3.5&&m<4.5){gl_FragColor=vec4(C,1.);return;}
      vec3 normal=normalize(N);
      vec3 view=normalize(eye-pos);
      if(dot(view,normal)<0.) normal=-normal;
      vec3 col=C;
      float gloss=0.095;
      float grain=.5;
      if(m>5.5){
        vec3 vein=texture2D(rock,coord).rgb;
        float chips=texture2D(rock,coord*2.94).g;
        grain=clamp((vein.g*.71+chips*.29-.29)*3.+.33,0.,1.);
        float detail=texture2D(rock,coord+vec2(.0026,.0008)).g-vein.g;
        vec3 bits=vec3(vein.g-chips,detail,vein.r-chips);
        normal=normalize(normal+bits*(m>7.5?1.1:.72));
        gloss=m>6.5&&m<7.5?.84:.27;
        col*=.53+grain*1.06;
        if(m>7.5)col*=.73+.51*grain;
      }else if(m<1.5){
        vec3 tx=texture2D(rock,coord).rgb;
        float l=dot(tx,vec3(.3,.5,.2));
        float relief=texture2D(rock,coord+vec2(.0018,.0016)).g-l;
        normal=normalize(normal+vec3(-.64,.87,.3)*clamp(relief*2.7,-.42,.42));
        col*=mix(tx*1.85,vec3(.68),.08);
        gloss+=max(0.,l-.22)*.74;
        if(m<.5){
          float veg=smoothstep(.28,.62,l+sin(pos.y*.14)*.13+cos(coord.x*22.)*.17);
          col*=mix(vec3(1),vec3(.46,.85,.36),climate.x*veg);
        }else{
          col=mix(col,vec3(.84,.91,.99),climate.y*max(0.,normal.y)*.75);
        }
      }else{
        col*=.62+1.01*texture2D(rock,coord).r;
        gloss=m>2.5?.74:.155;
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
      vec3 moon=normalize(vec3(-.87,.46,.63));
      float wet=pow(max(0.,dot(normal,normalize(moon+view))),18.);
      rgb+=sky*(.28*gloss*wet+col*(.17*max(0.,dot(normal,moon))+.22*rim));
      rgb+=warm*fire*(col*(.52+1.4*max(0.,dot(normal,dir)))+gloss*pow(max(0.,dot(normal,normalize(dir+view))),16.));
      rgb+=vec3(1.,.58,.18)*lamp/(1.+dot(pos-vec3(0,30,0),pos-vec3(0,30,0))*.0015);
      if(m<1.5){
        vec2 foot=(pos.xz-vec2(-1.,53.))/vec2(8.,5.);
        rgb*=1.-.66*exp(-dot(foot,foot))*max(0.,normal.y)*light.w;
        rgb*=.84+.16*smoothstep(44.,50.,length(pos.xz));
      }
      if(m>5.5){
        vec3 key=normalize(vec3(.84,.5,.31));
        float spec=pow(max(0.,dot(normal,normalize(key+view))),14.);
        rgb+=vec3(.46,.79,1.)*(.54*rim+.84*spec)*gloss*(.24+grain);
        rgb+=col*vec3(1.,.65,.28)*.51*max(0.,dot(normal,normalize(vec3(-.94,.13,.3))));
        rgb+=sky*max(0.,normal.y)*.08*grain;
      }
      vec3 d=pos-vec3(31.,23.,37.);
      rgb+=vec3(1.,.33,.045)*light.z*1.7/(1.+dot(d,d)*.007);
      float fog=smoothstep(116.,360.,length(pos-eye))*.64;
      rgb=mix(rgb,sky*vec3(.24,.32,.36),fog);
      // Wind-blown salt mist hides the lower body where it meets the ocean.
      float a=1.;
      if(m>5.5){
        float level=pos.y+4.*sin(pos.x*.12)+grain*5.;
        a=smoothstep(-84.,-17.,level);
        rgb=mix(sky*vec3(.32,.48,.55),rgb,smoothstep(-74.,7.,level));
      }
      gl_FragColor=vec4(rgb*a,a);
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
    if(soft)segments=min(segments,segments>12?8:5);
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
    if(soft){sides=min(sides,w>9?8:5);layers=min(layers,w>9?5:3)}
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
      if(hi>lo)for(let low=lo;low<hi;low+=gl?300:35){
        const high=min(hi,low+(gl?300:35));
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
        for(let i=0;i<4;i+=soft?2:1)for(let k=0;k<13;k+=soft?2:1){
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
  // The Warden. Local space faces +Z, with the center of the eyes at y=0.
  // Bake the rigid parts once, then skin them into the same depth buffer as the stairs.
  const basalt=[.34,.345,.32], pewter=[.41,.425,.41],mane=[.101,.121,.14];
  const brass=[.91,.56,.236],oxide=[.36,.21,.096],flare=[1,.71,.19];
  const ease=(a,b,t)=>{const k=min(1,max(0,(t-a)/(b-a)));return k*k*(3-2*k)};
  const parts={};
  function bake(name,sculpt){
    const start=idx;
    sculpt();
    const mesh=parts[name]=array.slice(start,idx);
    for(let j=0;j<mesh.length;j+=12){
      if(mesh[j+11]===4){mesh[j+11]=9;continue}
      // Object-space texture coordinates stay on a rigid piece during a swing.
      const hair=name==='head'&&mesh[j+6]<.23&&mesh[j+11]===2;
      mesh[j+11]=hair?8:mesh[j+11]===3?7:6;
      mesh[j+9]=(mesh[j]+mesh[j+2]*.30)*(hair?.067:.016);
      mesh[j+10]=(mesh[j+1]+mesh[j+2]*.38)*(hair?.0047:.016);
    }
    idx=start;
  }
  function basis(front){
    const z=unit(front),x=unit(cross(Y,z)),y=cross(z,x);
    return [x,y,z];
  }
  function pose(mesh,o,[x,y,z],s=1){
    const a=parts[mesh];
    const local=(i,j,k)=>add(add(add(o,x,s*i),y,s*j),z,s*k);
    for(let i=0;i<a.length;i+=12){
      for(let j=0;j<3;j++){
        array[idx+j]=o[j]+s*(x[j]*a[i]+y[j]*a[i+1]+z[j]*a[i+2]);
        array[idx+3+j]=x[j]*a[i+3]+y[j]*a[i+4]+z[j]*a[i+5];
      }
      for(let j=6;j<12;j++)array[idx+j]=a[i+j];
      idx+=12;
    }
    return local;
  }
  function curl(path,r,col,mat=2,n=gl?6:4){
    let prev;
    for(let j=0;j<path.length;j++){
      const axis=unit(sub(path[min(path.length-1,j+1)],path[max(0,j-1)]));
      const A=unit(cross(axis,Z)),B=cross(axis,A),row=[];
      for(let i=0;i<=n;i++){
        const theta=tau*i/n,N=add(mul(A,cos(theta)),B,sin(theta));
        row.push(add(path[j],N,r[j]));
        if(i&&prev)face(prev[i-1],prev[i],row[i],row[i-1],col,mat,i/n*.33,j*.06,.33/n,.06);
      }
      prev=row;
    }
  }
  function carveHead(){
    // Hollow temples and eye sockets, high cheekbones, pronounced jaw.
    const rings=[[-21,6,10,4],[-18,12,14,3],[-12,16.5,15,2],[-7,18.5,16,1],
      [-3,19.5,18,0],[0,19,16.8,0],[3,19,19,0],[7,20,18.5,0],[14,19,17,0],[21,14,13,-1],[24,4,4,-1]];
    let row;
    const steps=gl?40:20;
    for(const [y,w,d,z] of rings){
      const prev=row;row=[];
      for(let i=0;i<=steps;i++){
        const a=tau*i/steps,k=abs(sin(a)),f=max(0,cos(a));
        const eye=(y===0?3.6:y===-3?.93:0)*Math.exp(-((k-.42)**2)/.068)*f;
        const p=[w*sin(a),y+f*k*(y>=0?3:1),z+d*cos(a)-eye+f*k*2];
        row.push(p);
        if(prev&&i)face(prev[i-1],prev[i],p,row[i-1],y===0?mul(basalt,.68):basalt,2,i/steps*2,y/57,2/steps,.085);
      }
    }
    const shadow=[.036,.033,.034];
    for(const side of [-1,1]){
      const S=(x,y,z)=>[side*x,y,z];
      const line=(points,r,c,m,n)=>curl(points.map(v=>S(...v)),r,c,m,n);
      ball(S(18.9,-2,-1),3.1,7,4,basalt,2,7,4);
      // Sunken lids and hot amber irises under sloping brows.
      line([[2,.3,17],[6,.8,16.6],[11,1.9,14.9],[15,2.3,11.9]],[.1,3.2,2.8,.1],shadow);
      line([[3,.1,19],[6,.04,19.3],[9,.76,18.3],[13.5,2.2,15.2]],[.1,1.03,1.08,.1],flare,4);
      ball(S(7.4,.5,19),1.19,1.13,1.21,[1,.98,.72],4,7,4);
      line([[.6,2.3,18.3],[5,3.1,19.4],[10,5.2,17.7],[14.5,6,14],[18,5,7]],[1,2.6,2.9,2,.1],pewter);
      line([[1,1.75,20.4],[6,2.5,21.2],[12,4.7,18.2],[17,5,12]],[.48,1.38,1.35,.15],mane);
      line([[3,-1.7,18.3],[8,-1.93,17.2],[13,-.6,15],[17,1,10]],[.35,1.2,.87,.02],pewter);
      face(S(0,5,19),S(2.1,4,19.1),S(4.35,-7.8,19.4),S(0,-6.7,25.4),pewter);
      face(S(2.1,4,19.1),S(5.6,-6,17),S(4.35,-7.8,19.4),null,basalt);
      face(S(0,-6.7,25.4),S(4.35,-7.8,19.4),S(0,-8.9,21),null,iron);
      ball(S(3.25,-6.7,19.6),2.7,1.9,2.17,basalt,2,7,4);
      line([[4,-4,18.4],[10,-4.8,16.9],[16,-2.5,12.2]],[.15,1.25,.1],pewter);
      // Fissures follow the planes of the cheeks and temples.
      line([[12,-.4,16],[11.3,-3,16.5],[12.6,-4.6,14.5],[10,-8,15.4]],[.23,.33,.18,.01],glow,4,4);
      for(let i=0;i<(gl?11:7);i++){
        const a=i*(gl ? .32:.46),k=rand(i+5*side),w=19+2*k;
        const x=w*cos(a*.51),z=9-27*sin(a*.54);
        if(gl)for(let j=0;j<5;j++){
          const u=rand(i*9+j*3+side),r=u*5;
          line([[x*.83,15,z*.64],[x+3+r,9,z+2],[x+2+r,-6,z+4],[x+11+r,-13,z+.53],
           [x+12+6*k,-17-k*8-r,z+6],[x+24+16*k+side*17,-22-13*k+10*side-r,z+1.5]],
           [1.3,1.91,1.43,1.32,.82,.01],mul(mane,.63+1.39*u),2,4);
        }
        line([[x*.85,15,z*.65],[x+3,7,z],[x+6,-6,z+1],
          [x+9+k*7,-13,z-3],[x+11+6*k,-21-k*8,z+4],[x+23+14*k+side*15,-23-15*k+10*side,z-9]],
          [2,5.1,4,3.5,2.76,.01],mul(mane,.55+1.28*k));
      }
      for(let j=0;j<4;j++){
        line([[1,-9+j*.18,20],[6,-8-j*.78,20-j*.1],[11,-11-j,18-j],[14,-18-j*2,16-j*2]],
             [1.1,1.65,1.7,.06],mul(mane,1.64-j*.26));
      }
    }
    ball([0,-13,17.4],9,2.2,2.4,shadow,2,9,4);
    rod([-5.4,-12.6,19.3],[5.4,-12.6,19.3],.5,.5,[.6,.56,.41],2,5);
    for(let i=-9;i<=9;i+=soft?2:1){
      const x=i*2.1,k=rand(i+21),d=abs(x),z=19-.034*x*x,h=42+7*k-d*.75;
      curl([[x,-8-d*.13,z-4],[x*1.06,-15,z+1.5],[x*.89-2+k*4,-23,z+3],
        [x*1.04+3,-h*.78,z+2+k*5],[x*.9+7,-h,z+4-k*5]],
        [1.86,3.08,2.75,2.3,.01],mul(mane,.54+1.38*k));
      if(gl){
        for(let j=0;j<3;j++){
          const q=rand(91+i*5+j),o=(j-1)*1.49,b=2.4+q*2;
          curl([[x+o,-13,z+1],[x+o-1,-18,z+4],[x+o+q*3,-23,z+5.1],
                [x+o*.82+5*q-1,-h*.73,z+4.3+k*5],[x+5+q*4,-h-b,z+4.7-k*5]],
                [1.1,1.21,.98,.65,.015],mul(mane,.49+q*1.75),2,4);
        }
      }
      if(i%4===0)rod([x*.91,-22,z+3],[x*.91+.4,-24,z+3],3.25,3.14,metal,3,8);
    }
    // Hammered circlet with inset stones and broken, unequal tines.
    for(const [y,h,r,c] of [[10,9,21.7,oxide],[9.6,1.5,22.4,brass],[12,.5,22.1,metal],[17,1.9,22.6,brass]])
      rod([0,y,0],[0,y+h,0],r,r+.21,c,3,28);
    for(let j=-5;j<=5;j++){
      const a=j*.332;
      const base=ring(a,13,22),upper=ring(a,18.5,22.6),peak=ring(a,20+(j===0?13:j%2===0?9:rand(j)*5),25.5);
      const L=ring(a-.16,17.3,22),R=ring(a+.16,17.3,22),M=ring(a,18,24.4);
      face(L,peak,M,null,metal,3);face(R,M,peak,null,brass,3);
      face(L,M,base,null,oxide,3);face(M,R,base,null,metal,3);
      rod(base,upper,.62,.61,brass,3,5);
      ball(ring(a,13.9,22.1),1,1,1,metal,3,5,3);
    }
    const gem=[0,13,24];
    for(const d of [-1,1]){
      face([0,19,24],[d*3.45,13,23],[0,5,22],gem,brass,3);
      face([0,16.7,24.5],[d*1.45,13,24.3],[0,8.8,23.5],[0,13,25],glow,4);
    }
  }
  function carveBody(){
    const n=gl?20:9;
    rod([0,-20,-7],[0,44,5],24,17,basalt,2,n);
    rod([0,-217,-17],[0,-48,-5],43,53,iron,2,n);
    ball([0,-34,-4],58,56,31,basalt,2,n,9);
    for(const d of [-1,1]){
      ball([d*25,-12,14],28,18,14,basalt,2,n,7);
      rod([d*7,15,1],[d*54,-4,0],16,19,basalt,2,13);
      curl([[d*51,10,6],[d*32,-8,27],[d*15,-26,29],[0,-38,30]],[7,5,5,4],iron,3);
      curl([[d*51,12,9],[d*32,-6,30],[d*15,-24,32],[0,-36,33]],[1,.75,.77,.9],brass,3);
      for(let i=0;i<5;i++){
        const p=[d*(7+9*i),-31+i*9,32-1.15*i];
        ball(p,2.3,2.6,1.7,metal,3,7,4);
      }
    }
    rod([0,-37,28],[0,-37,33],9,9,metal,3,8,true);
    rod([0,-37,33],[0,-37,34],7.4,7.4,iron,3,8,true);
    face([0,-30,35],[3,-37,35],[0,-44,35],[-3,-37,35],glow,4);
  }
  function carveFist(){
    ball([0,0,0],14,11.5,11.3,basalt,2,12,8);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*6.65,y=6-abs(x)*.21,z=9.3-abs(x)*.21;
      const joint=[x,y,z],mid=[x-.31,-2,z+.66],tip=[x-.6,-7.3,z-2.4];
      rod([x*.69,y,-7],joint,3.45,4.22,basalt,2,8);
      ball(joint,3.88,4.6,4.6,pewter,2,8,5);
      rod(joint,mid,3.93,3.37,basalt);
      ball(mid,3.69,3.38,3.8,basalt,2,8,5);
      rod(mid,tip,3.4,3,basalt);
      ball(tip,3.6,3.32,3.5,iron,2,8,4);
      curl([[x-1,y+3,z+3],[x+.51,y+.4,z+4.57],[x-.17,y-.77,z+4.7],[x+1,y-3,z+3.6]],
          [.045,.19,.15,.03],glow,4,4);
    }
    curl([[12,2,-3],[13,-6,2],[8,-9.8,7],[1,-10,7]],[4.2,5.3,4,3],basalt,2,9);
    ball([1,-10,7],4,3.72,4,pewter,2,8,4);
  }
  function arm(root,end,pole,scale){
    const axis=unit(sub(end,root));
    const side=unit(cross(axis,cross(pole,axis)));
    const len=Math.hypot(...sub(end,root))*.5;
    const bend=sqrt(max(36,(76*scale)**2-len*len));
    const elbow=add(mix(root,end,.47),side,bend);
    const wrist=mix(end,elbow,.17), fore=unit(sub(end,elbow));
    const muscle=mul(basalt,.86),n=gl?14:8;
    ball(root,24*scale,23*scale,25*scale,muscle,6,n,7);
    rod(root,elbow,20*scale,13*scale,basalt,6,n);
    ball(elbow,15*scale,15*scale,15*scale,muscle,6,n,6);
    rod(elbow,wrist,16*scale,10.6*scale,basalt,6,n);
    const at=h=>add(end,fore,-h*scale);
    rod(at(42),at(12.2),16.7*scale,12*scale,oxide,7,n,true);
    rod(at(39),at(16),16.6*scale,13.1*scale,iron,7,n);
    for(const f of [12,15.4,26,36,41]){
      const r=(11.04+f*.155)*scale;
      rod(at(f+1.5),at(f),r+.2,r,metal,7,n,true);
    }
    const frame=basis(fore);
    for(let i=0;i<8;i++){
      const radial=add(mul(frame[0],cos(i*.7854)),frame[1],sin(i*.7854));
      rod(add(at(17),radial,13.3*scale),add(at(40),radial,16.8*scale),.48,.68,brass,7,4);
    }
    rod(wrist,end,10.6*scale,9*scale,basalt,6,n);
    pose('hand',end,frame,scale);
  }
  function warden(t,aspect,slim,lens,remaining){
    if(!parts.head){
      bake('head',carveHead);bake('body',carveBody);bake('hand',carveFist);
    }
    const rise=ease(0,1.23,t)*(1-ease(3.11,4.5,t));
    const load=ease(.53,1.99,t)*(1-ease(2.04,2.51,t));
    const swing=ease(2.06,2.51,t)**2*(1-ease(2.68,3.89,t));
    const recoil=ease(2.51,2.71,t)*(1-ease(2.71,3.42,t));
    const pulse=reduced?0:sin(clock*1.71);
    // Anchor to the masonry's coordinate system, independent of jumping and camera shake.
    const D=275-rise*66-swing*13;
    const gap=D/lens,drift=gap*min(1.88,aspect)*(.52+.05*rise)+4*load;
    const pitch=gap*(.18+.276*rise-.085*swing+.038*load)+1.68*pulse-210*ease(14,3,remaining);
    const out=unit([.6+.07*slim,-.14,-.8+.07*slim]);
    const side=unit(cross(out,Y)),vertical=cross(side,out);
    const origin=[-43-11*slim,35,132-7*slim];
    const center=add(add(add(origin,out,D),side,drift),vertical,pitch);
    const scale=1.09+.095*slim;
    const dir=unit([-.79-.13*load,-.105-.11*rise-.124*swing+.037*pulse,
      .57-.16*load-.31*swing+.07*slim+(reduced?0:.054*sin(clock*.98))]);
    const bodydir=unit([-.8-.15*load,0,.55-.38*load+.36*swing]);
    const chest=add(add(center,bodydir,-18*scale),Y,(-49+.7*pulse)*scale);
    const torso=pose('body',chest,basis(bodydir),scale);
    const head=pose('head',center,basis(dir),scale);
    if(remaining>9)for(let i of [-1,1]){
      halos.push([head(i*7.5,.4,21),10+3*rise,[.83,.22,.018]]);
    }
    if(!rise&&center[1]<-36)return;
    const left=torso(-54,-2,0),right=torso(54,load*9+2,4);
    // The free hand wraps around the far flank. A separate elbow pole controls each arm.
    const brace=mix(torso(-62,-63,67),[44,-12,-30],rise);
    if(gl||rise>.03)arm(left,brace,[-.2,-.95,-.8],scale);
    const cocked=add(add(add(origin,out,154+load*19),side,min(aspect,1.96)*154/lens*(.77+load*.14)),vertical,(-.4+.51*load)*154/lens);
    const start=mix(torso(61,-62,58),cocked,rise);
    const contact=[42+recoil*6,24+recoil*3,35+recoil*2];
    const fist=mix(start,contact,swing);
    if(gl||rise>.03)arm(right,fist,[.45,-.49+load*.51,1],scale);
    if(!reduced&&load>.72){
      // Branching electrical discharge rides the gauntlet during the backswing.
      for(let i=0;i<4;i++){
        let last=add(fist,[11,3,4]);
        for(let j=1;j<=9;j++){
          const k=i*55+j+floor(t*9)*421;
          const next=add(fist,[j*3+rand(k)*6,j*2+i*4+rand(k+4)*10-4,8-j*1.3+rand(k+2)*10]);
          rod(last,next,.3-j*.024,.22-.019*j,[.68,.88,1],4,4);
          last=next;
        }
      }
    }
    if(t>2.34&&t<3.09){
      const hot=ease(2.34,2.51,t)*(1-ease(2.51,3.09,t));
      halos.push([[32,24,45],26,mul([.76,.25,.046],hot)]);
    }
  }
  function fracture(t){
    if(t<0||t>2.45)return;
    const energy=(1-ease(.21,2.45,t));
    const color=mix([.065,.047,.032],glow,energy);
    for(let k=0;k<9;k++){
      const a=k*tau/9;
      let prev=ring(.74,23,44.32);
      for(let j=1;j<9;j++){
        const n=rand(k*17+j)*3;
        const pt=ring(.74+(.095*j+.02*n)*cos(a),23+(j*4+n)*sin(a),44.32);
        rod(prev,pt,.63-.069*j,.58-.068*j,color,4,4);prev=pt;
      }
    }
    if(t<.52&&!reduced){
      for(let j=0;j<22;j++){
        const pt=k=>add([15,2.4,53],ring(k*tau/22,0,t*99));
        rod(pt(j),pt(j+1),.37,.31,glow,4,4);
      }
    }
  }

  let vw=0,vh=0,res=1,slow=0,fast=0;
  function draw(s){
    if(lost||gl?.isContextLost())throw Error('No graphics context');
    const {p,spd,jump,duck,raise,lit,flash,shake,env,things,st,finish,beacon,strike,dt}=s;
    if(dt>.028)slow++;else slow=max(0,slow-1);
    if(dt<.019)fast++;else fast=0;
    if((slow>17||(soft&&dt>.06&&slow>2))&&res>(gl ? .7:.64)){res*=.8;slow=0;vw=0}
    if(fast>210&&res<1){res=min(1,res/.8);fast=0;vw=0}
    if(vw!==innerWidth||vh!==innerHeight){
      vw=innerWidth;vh=innerHeight;
      const density=min(devicePixelRatio||1,1.75,sqrt((gl?1550000:202000)/(vw*vh)))*res;
      canvas.width=Math.round(vw*density);canvas.height=Math.round(vh*density);
      gl?.viewport(0,0,canvas.width,canvas.height);
    }
    const aspect=vw/vh,slim=max(0,min(1,(1-aspect)*1.76)),end=max(0,1-(finish-p)/6);
    clock=s.time;idx=0;halos.length=0;
    const bounce=reduced?0:.19*sin(2*p*PI)*min(1,spd/4);
    const tremor=reduced?0:shake;
    const action=reduced?0:ease(0,1.65,s.attack)*(1-ease(2.9,4.45,s.attack));
    const eye=[-43-11*slim-19*end-5*action,35+bounce+jump*.51+3*end+sin(clock*75)*tremor,132-7*slim+10*end+6*action];
    const focus=[13-4*slim+action*4,20+3*action+jump*.62+end*6+sin(clock*58)*tremor,56-27*end];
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
    if(p<finish-3)warden(s.attack,aspect,slim,lens,finish-p);
    fracture(strike);
    const glowLevel=lit?1.46+(reduced?0:.09*sin(clock*13)):.015;
    if(gl){gl.uniform3fv(U.torch,torch);gl.uniform4f(U.light,glowLevel,flash,strike>=0?max(0,.78-strike*1.17):0,1-min(1,jump/10));}
    if(!reduced){
      if(strike>=0&&strike<2.5){
        for(let i=0;i<(soft?20:46)&&strike<.93;i++){
          const life=strike+rand(i)*.08;
          const v=[rand(i+45)*71-39,rand(i+15)*68-21,rand(i*3)*58+9];
          const q=add(add([30,24,39],v,life),Y,-41*life*life);
          const fade=1-ease(.18,.87,life);
          rod(q,add(q,v,.051*fade),.155*fade,.035,i%5?glow:core,4,3);
        }
        // Impact launches stones out of the wall, then gravity pulls them below the stairs.
        for(let i=1;i<=(soft?23:44);i++){
          const t=max(0,strike-rand(i+8)*.2),k=rand(i+55);
          const a=ring(.26+rand(i+31)*.51,14+k*17,45.5);
          const pt=add(a,[(rand(i)-.62)*72*t,(k*62+6)*t-61*t*t,t*(16+42*rand(i+6))]);
          const r=.3+rand(i+1)*2.5;
          if(t>0&&pt[1]>-87){
            const axis=unit([cos(i+7*t),sin(i*9+t*17),sin(i+t*7)]);
            const a=add(pt,axis,-r),b=add(pt,axis,r*.84);
            rod(a,b,r*.58,r*.92,marble,1,4,true);
          }
        }
      }
      for(let i=0;i<(soft?12:30)&&lit;i++){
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
  function sample(image){
    const temp=offThread?new OffscreenCanvas(512,512):document.createElement('canvas');
    temp.width=temp.height=512;
    const tc=temp.getContext('2d');tc.drawImage(image,0,0,512,512);
    const px=tc.getImageData(0,0,512,512).data;
    for(let j=0;j<gray.length;j++)gray[j]=px[j*4+1];
  };
  if(offThread){
    fetch('basalt.webp').then(r=>r.blob()).then(b=>createImageBitmap(b)).then(img=>{
      sample(img);img.close();
    }).catch(()=>{}); // Keep the neutral stone ramp on decode failure.
  }else{
    const image=new Image();image.onload=()=>sample(image);image.src='basalt.webp';
  }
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
      const mode=data[a+11],tex=mode<3.5||(mode>5.5&&mode<8.5);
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
        if(tex){
          let nx=data[i+3],ny=data[i+4],nz=data[i+5];
          if(nx*dx+ny*dy+nz*dz>0){nx=-nx;ny=-ny;nz=-nz}
          const sun=(mode>5.5?.61:.48)+.28*ny+.44*max(0,nx*.42+ny*.68-nz*.58)+flash*.4;
          const lx=torch[0]-x,ly=torch[1]-y,lz=torch[2]-z,dd=lx*lx+ly*ly+lz*lz;
          const hot=fire*(.52+1.4*max(0,(nx*lx+ny*ly+nz*lz)/sqrt(dd+.01)))/(1+dd*.0042);
          const fog=max(0,min(.64,(depth-116)/351));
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
            intensity=mode>5.5?.26+texel*.0087:mode<1.5?.04+texel*.00675:.61+texel*.0043;
          }
          const pixel=pack((u*out[5]+v*out[13]+t*out[21])*intensity,
            (u*out[6]+v*out[14]+t*out[22])*intensity,(u*out[7]+v*out[15]+t*out[23])*intensity);
          if(mode>5.5){
            const level=ey+((hh-y)*up[1]/f+dir[1])/inv;
            pixels[i]=level<-77?0:level>-18?pixel:((pixel&0xffffff)|(((level+77)*4.32)<<24));
          }else pixels[i]=pixel;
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

