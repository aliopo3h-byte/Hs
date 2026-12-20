// صُعود — ink, mist and salt. All distances are in the same side elevation.
(() => {
  'use strict';
  const {sin,cos,PI,sqrt,abs,min,max,floor}=Math, tau=PI*2, rise=4, tread=10.5;
  const clamp=x=>max(0,min(1,x)), mix=(a,b,k)=>a+(b-a)*k, wrap=(v,n)=>(v%n+n)%n;
  function ease(a,b,x){let k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
  function rand(n){
    n=Math.imul(n^0x2c1b3c6d,0x297a2d39);
    n=Math.imul(n^n>>>15,0x1b873593);
    return ((n^n>>>13)>>>0)/4294967296;
  }
  const white=a=>'rgba(255,255,255,'+clamp(a)+')', ink=a=>'rgba(0,0,0,'+clamp(a)+')';
  function paper(w,h){
    const el=document.createElement('canvas');
    el.width=w;el.height=h;return el;
  }
  // One shared, contrast-printed sheet of distant landscapes. All action is drawn live.
  let sky=null;
  const image=new Image();
  image.onload=()=>{
    const sheet=paper(1254,1254), pen=sheet.getContext('2d',{willReadFrequently:true});
    pen.drawImage(image,0,0,1254,1254);
    try {
      const px=pen.getImageData(0,0,1254,1254), d=px.data;
      const tones=Array.from({length:256},(_,i)=>12+239*ease(137,254,i));
      for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=tones[d[i]];
      pen.putImageData(px,0,0);
    } catch { /* local files can deny pixel reads */ }
    sky=sheet;
  };
  image.src='veils.webp';
  // Radial glow sprites avoid re-rasterising dozens of overlapping gradients per frame.
  const bloom=paper(256,256), light=bloom.getContext('2d',{willReadFrequently:true});
  const feather=light.createRadialGradient(128,128,0,128,128,128);
  for(const [pos,alpha] of [[0,1],[.29,.38],[.68,.09],[1,0]])feather.addColorStop(pos,white(alpha));
  light.fillStyle=feather;light.fillRect(0,0,256,256);
  const grain=paper(192,192), gp=grain.getContext('2d',{willReadFrequently:true});
  const dots=gp.createImageData(192,192);
  for(let i=0;i<dots.data.length;i+=4){
    const lum=rand(i)>.5?255:0;
    dots.data[i]=dots.data[i+1]=dots.data[i+2]=lum;
    dots.data[i+3]=rand(63*i)*19;
  }
  gp.putImageData(dots,0,0);
  const plates=new Map();
  window.lanternScene=function(canvas,gapAt,reduced){
    const view=canvas.getContext('2d',{alpha:false});
    const outlooks=new Map();
    let g=view, w=0,h=0,unit=0, X=0,Y=0,sea=0,t=0,st=0,p=0,s,mask;
    const black='#060606';
    function path(a,close=false){
      g.beginPath();g.moveTo(a[0],a[1]);
      for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
      if(close)g.closePath();
    }
    function stroke(c,r){g.lineWidth=r;g.strokeStyle=c;g.stroke()}
    function paint(c){g.fillStyle=c;g.fill()}
    function line(c,r,...a){path(a);stroke(c,r)}
    function shape(c,...a){path(a,true);paint(c)}
    function rect(c,x,y,dx,dy){g.fillStyle=c;g.fillRect(x,y,dx,dy)}
    function oval(c,x,y,rx,ry=rx,a=0){
      g.beginPath();g.ellipse(x,y,rx,ry,a,0,tau);paint(c);
    }
    function arc(c,l,x,y,r,start=0,end=tau){
      g.beginPath();g.arc(x,y,r,start,end);stroke(c,l);
    }
    function gradient(x,y,a,b,...colors){
      const grad=g.createLinearGradient(x,y,a,b);
      colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));return grad;
    }
    function halo(x,y,r,strength,flat=1){
      const prev=g.globalAlpha;
      g.globalAlpha=clamp(strength)*prev;
      g.drawImage(bloom,x-r,y-r*flat,r*2,r*flat*2);
      g.globalAlpha=prev;
    }
    function spark(x,y,r){
      oval('#fff',x,y,r);
      line(white(.66),r*.36,x-r*3.6,y,x+r*3.6,y);
      line(white(.82),r*.5,x,y-r*5,x,y+r*5);
    }
    function pointed(c,x,y,b,height){
      g.beginPath();g.moveTo(x-b,y);
      g.quadraticCurveTo(x-b*1.12,y-height*.84,x,y-height);
      g.quadraticCurveTo(x+b*1.12,y-height*.84,x+b,y);g.closePath();paint(c);
    }
    function resize(){
      const cw=canvas.clientWidth||innerWidth, ch=canvas.clientHeight||innerHeight;
      const density=min(window.devicePixelRatio||1,2,sqrt(975000/(cw*ch)));
      const a=Math.round(cw*density),b=Math.round(ch*density);
      if(a===canvas.width&&b===canvas.height&&unit)return;
      canvas.width=a;canvas.height=b;
      unit=min(a/166,b/270);
      w=a/unit;h=b/unit;
      outlooks.clear();
      g.setTransform(unit,0,0,unit,0,0);
      // An elliptical exposure fall-off, printed under the HUD.
      mask=paper(a,b);const m=mask.getContext('2d',{willReadFrequently:true});
      m.scale(a,b);
      const grad=m.createRadialGradient(.48,.47,.095,.5,.46,.66);
      grad.addColorStop(0,ink(0));grad.addColorStop(.48,ink(.096));
      grad.addColorStop(.8,ink(.54));grad.addColorStop(1,ink(.99));
      m.fillStyle=grad;m.fillRect(0,0,1,1);
      m.resetTransform();m.fillStyle=m.createPattern(grain,'repeat');m.fillRect(0,0,a,b);
    }
    // Branching growth, cached as ink plates so hundreds of hairlines cost a single draw.
    function plate(name,width,height,draw){
      if(!plates.has(name)){
        const el=paper(Math.ceil(width*3.5),Math.ceil(height*3.5));
        const save=g;g=el.getContext('2d',{willReadFrequently:true});g.scale(3.5,3.5);
        g.lineJoin='round';g.lineCap='round';draw();
        // Commit the thousands of ink strokes once, even on deferred drawing backends.
        const pixels=g.getImageData(0,0,el.width,el.height);
        g.resetTransform();g.putImageData(pixels,0,0);
        plates.set(name,el);g=save;
      }
      return plates.get(name);
    }
    function bough(x,y,a,len,r,n,seed,c,pearl=false){
      const q=seed*17+31;
      for(let j=0;j<7;j++){
        a+=(rand(q+j)-.5)*.89;
        const nx=x+cos(a)*len/6.2,ny=y+sin(a)*len/6.2;
        line(c,max(.1,r*(1-j/8)),x,y,nx,ny);
        if(n>0&&(j===2||j===4||j===6)){
          const sign=(j===4?1:-1)*(seed%2?1:-1);
          bough(nx,ny,a+sign*(.42+rand(q+j+64)*.75),len*(.33+rand(q-j)*.48),
            r*.51,n-1,q+19*j,c,pearl);
        }
        if(n===0&&pearl&&rand(q+j)>.87){
          const radius=.18+rand(q-j)*.54;
          oval(white(.21),nx,ny,radius*2);
          oval(white(.91),nx,ny,radius);
        }
        x=nx;y=ny;
      }
    }
    function border(forest){
      return plate('hedge'+forest,126,152,()=>{
        for(let i=0;i<(forest?20:9);i++){
          const y=rand(i+6)*130;
          bough(-6,y,-.6+rand(18*i)*1.26,17+rand(49*i)*(forest?42:24),
            1+rand(i)*6.5,4,i+10,ink(.46+rand(i)*.54),i%3===0);
        }
        for(let j=0;j<120;j++){
          const y=rand(67*j)*150;
          const b=rand(j)*8+11+sin(y/16)*8;
          shape(black,0,y-7,b,y,0,y+11);
          line(black,.31,b,y,b+rand(j+39)*12,y-4);
        }
      });
    }
    function landscape(k,opacity){
      if(!sky){rect('#737373',-5,-5,w+10,h+10);return}
      let sheet=outlooks.get(k);
      // Cache at viewport resolution, keeping only the two sides of a dissolve.
      if(!sheet){
        const strip=[2,0,1,1,2,2][k], sw=min(1245,407*w/h*1.62);
        const left=4+(1245-sw)*[.793,.924,.892,.49,.147,.51][k];
        const weight=[.8,.9,.64,.45,.93,.92][k];
        const a=canvas.width+Math.ceil(12*unit),b=canvas.height+Math.ceil(42*unit);
        sheet=paper(a,b);
        const ctx=sheet.getContext('2d',{alpha:false,willReadFrequently:true});
        ctx.fillStyle='#171717';ctx.fillRect(0,0,a,b);
        ctx.globalAlpha=weight;
        ctx.drawImage(sky,left,strip*418+4,sw,410,0,0,a,b);
        ctx.globalAlpha=1;
        const dim=ctx.createLinearGradient(0,0,0,b);
        [.59,.05,.04,.65,.97].forEach((v,j)=>dim.addColorStop(j/4,ink(v)));
        ctx.fillStyle=dim;ctx.fillRect(0,0,a,b);
        if(outlooks.size>1)outlooks.delete(outlooks.keys().next().value);
        outlooks.set(k,sheet);
      }
      g.save();g.globalAlpha=opacity;
      g.drawImage(sheet,sin(t*.037)*3-6,15*cos(p*.009)-21,sheet.width/unit,sheet.height/unit);
      g.restore();
    }
    function orrery(x,y,r,phase){
      g.save();g.translate(x,y);g.rotate(phase);
      halo(0,0,r*1.75,.77);
      for(let j=0;j<8;j++){
        let R=r*(.54+.108*j),tilt=phase*(j%2===0?-1:2)+j*1.8;
        arc(white(.26+.08*(j%4)),j%3?.26:.51,0,0,R,tilt,tilt+tau*(j%2?.85:1));
        oval(white(.87),R*cos(tilt),R*sin(tilt),.52+rand(j));
        if(j%2)arc(white(.28),.27,cos(tilt)*r*.45,sin(tilt)*r*.45,r*.69);
      }
      for(let i=0;i<76;i++){
        const a=i*tau/76,dx=cos(a)*r,dy=sin(a)*r,v=i%4?1.015:1.076;
        line(white(.7),.25,dx,dy,dx*v,dy*v);
      }
      g.restore();
    }
    function bird(x,y,size,phase,c){
      g.save();g.translate(x,y);g.scale(size,size);g.rotate(-.14);
      const v=-1.25*cos(phase);
      g.beginPath();g.moveTo(-2,v);g.quadraticCurveTo(-1,v-.44,0,0);
      g.quadraticCurveTo(.65,v-.7,1.85,v);g.quadraticCurveTo(.64,v-.3,.06,.45);
      g.quadraticCurveTo(-.8,v,-2,v);paint(c);
      g.restore();
    }
    function chain(x,y,n,angle,r=1){
      g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r);
      for(let i=0;i<n;i++){
        g.beginPath();g.ellipse(0,i*4,1.06-(i%2)*.52,2.6,0,0,tau);
        stroke('#090909',.72);
      }
      g.restore();
    }
    function skyDetails(k){
      const x=w*(k===1?.44:k===4?.36:.69),y=h*(k===5?.24:.265);
      const r=min(w*.134,38);
      if(k!==3){
        halo(x,y,r*3,k===2?.71:1);
        if(k===2||k===5)orrery(x,y,r*(k===5?1.56:1.93),.035*t);
        if(k!==1&&k!==4){
          oval('#f4f4f4',x,y,r);
          if(k===2)oval('#181818',x-.6,y-.54,r*.944);
          else {
            g.save();g.clip();
            for(let j=0;j<150;j++){
              const dx=(rand(j*5)-.5)*r*2,dy=(rand(j*11+6)-.5)*r*2;
              oval(ink(.025),x+dx,y+dy,r*rand(j*89)*.16,r*.012);
            }
            g.restore();
          }
        }
      }
      if(k===5){
        // The ruined brass meridian in the lantern chamber.
        g.save();g.translate(w*.68,h*.234);g.rotate(.017*t);
        for(let j=0;j<3;j++){
          let radius=r*(2.47+j*.53);
          arc(ink(.54),.87,0,0,radius,.75+j*.83,6.68+j*.83);
          for(let i=0;i<16;i++){
            const a=i*PI/8+t*.02*(j-1),cx=cos(a)*radius,cy=sin(a)*radius;
            arc(ink(.72),.52,cx,cy,i%3?1.1:2.7);
            if(i%3===0)oval(white(.91),cx,cy,1.3);
          }
        }
        g.restore();
      }
      if(k===3){
        // Suspended remains of the bell works. The lightning never changes the HUD.
        g.save();g.globalAlpha=.5;
        for(let i=0;i<4;i++){
          const x0=w*(.43+.163*i), drop=wrap(p*2+77*i,h+115)-70;
          line('#181818',1.55,x0,-30,x0-18,drop);
          arc('#111',2,x0-18,drop,9);arc('#111',.8,x0-18,drop,6);
          line('#161616',.95,x0-26,drop,x0-9,drop,x0-18,drop,x0-18,drop+48);
          shape('#111',x0-18,drop+40,x0-13,drop+49,x0-18,drop+61,x0-23,drop+49);
        }
        g.restore();
        if(s.flash>.014){
          let lx=w*.67,ly=-5;
          halo(lx,h*.24,90,s.flash);
          for(let j=0;j<22;j++){
            const x2=lx+rand(j)*23-12,y2=ly+rand(j+46)*10;
            line(white(s.flash*1.6),1.33-j*.05,lx,ly,x2,y2);
            if(j%5===0)line(white(s.flash),.4,lx,ly,lx+14,ly+7,lx+9,ly+14,lx+22,ly+28);
            lx=x2;ly=y2;
          }
        }
      }
      g.save();
      const beamX=k===3?w*.53:x;
      for(let j=0;j<10;j++){
        const b=beamX+(rand(j+31)-.5)*w*.74+sin(t*.1+j)*7;
        const a=b-(k===4?-.4:.6)*h;
        shape(gradient(b,0,a,h*.7,white(.025+rand(68*j)*.11),white(0)),b,0,b+rand(j)*18,0,a+50,h*.77,a,h*.77);
      }
      for(let i=0;i<(k===2?98:27);i++){
        const a=rand(i+6)*tau,d=rand(i*5+25)*47;
        const bx=wrap(w*.58+d*1.8*cos(a)+t*3+sin(t*.22+i)*4,w);
        const by=h*.333+sin(a+t*.06)*d*.7+sin(i+1.4*t)*1.5;
        bird(bx,by,.18+rand(i*26+89)*.71,t*(4+rand(i+9)*3)+i,ink(.27+rand(i)*.56));
      }
      g.restore();
      for(let j=0;j<7;j++){
        halo(w*(.5+.44*cos(j*6.9+t*.089)),h*(.4+sin(j*2+.08*t)*.21),w*.56,.23,.085+.058*rand(j));
      }
      halo(X+7,Y-21,min(w*.55,h*.48),.9);
    }
    function lighthouseWall(){
      return plate('masonry',72,106,()=>{
        rect(gradient(0,0,54,0,'#050505','#1d1d1d','#363636','#141414'),0,0,54,96);
        g.save();g.beginPath();g.rect(0,0,54,96);g.clip();
        for(let j=0;j<19;j++){
          for(let i=-1;i<5;i++){
            let x=i*13+(j%2)*6;
            rect(ink(.07+.34*rand(i+j*13)),x,j*5.28,12.65,4.9);
            line(white(.052),.23,x,j*5.28+.35,x+12,j*5.28+.35);
          }
        }
        for(let i=0;i<520;i++){
          const x=rand(i)*53,y=rand(i*72)*96;
          line(ink(.17),.2,x,y,x+.12,y+rand(21*i)*3);
        }
        g.restore();
        for(const x of [11,34]){
          pointed('#090909',x,69,9,51);
          pointed('#323232',x,68,7.8,47);
          pointed('#080808',x,67,6,44);
          pointed(gradient(x,29,x,66,'#151515','#9a9a9a','#353535'),x,65,3.1,35);
          line(black,1,x,31,x,67);line(black,1,x-4,43,x+4,43);
          rect('#0a0a0a',x-8,67,16,3);
          arc('#090909',1,x,79,4);
        }
        for(let i=0;i<3;i++){
          const x=i*23;
          rect('#090909',x,0,4,96);rect('#303030',x+.6,0,.3,96);
          shape('#050505',x-1,90,x-1,59,x+2,39,x+5,59,x+5,90);
          line('#373737',.35,x+2,45,x+2,91);
        }
        rect('#070707',0,0,61,5);rect('#141414',0,5,58,3);
        for(let j=0;j<8;j++){
          const x=j*8;
          line(black,.83,x,86,x,96);
          oval(black,x,86,.85);
        }
        line('#0b0b0b',1,0,87,56,87);
        shape('#040404',53,0,62,0,61,6,57,9,54,22,53,54);
        for(let i=0;i<5;i++)bough(53,i*21,.61,9,1.48,3,61+i,black);
      });
    }
    function tower(){
      const wall=lighthouseWall(),base=Y+p*rise+9;
      const left=min(w*.178, X-33)-54;
      g.save();
      // Every return of the staircase is exactly one storey higher on the wall.
      for(let i=max(0,floor((base-h)/96));i<33&&base-i*96>-6;i++){
        const y=base-(i+1)*96;
        g.drawImage(wall,left,y,72,106);
        if(i%2===0)halo(left+34,y+48,21,.35+.075*sin(t+i));
        if(st===1||st===2){
          g.drawImage(border(true),left+38,y-5,79,102);
        }
        if(st===3)chain(left+58,y+5,20,.09*sin(t+i),.84);
        if(st===4)for(let j=0;j<7;j++){
          const x=left+34+j*4.6;
          shape(white(.66),x,y,x+4,y,x+1,y+6+rand(j)*17);
        }
      }
      if(base< h+20){
        shape('#111',-4,base-11,left+57,base-6,left+75,base+46,-4,h+10);
      }
      if(base-33*96>-80){
        const cornice=base-33*96;
        rect(black,left-1,cornice-4,62,4);
        for(let i=0;i<=4;i++)pointed(black,left+12*i+2,cornice,3.7,12+6*(i%2));
      }
      g.restore();
    }
    function lantern(x,y,k,lit){
      g.save();g.translate(x,y);g.scale(k,k);
      const power=.16+.84*lit;
      halo(0,-44,55+lit*73,power);
      if(lit>.01){
        orrery(0,-44,38+lit*25,t*.07);
        const a=sin(t*2)*.24;
        for(const sign of [-1,1]){
          g.save();g.rotate(a);g.scale(sign,1);
          shape(gradient(0,-44,w,-44,white(.9*lit),white(0)),0,-46,w,-44-48*lit,w,-44+48*lit,0,-42);
          g.restore();
        }
      }
      shape(black,-15,1,-14,-26,14,-26,17,1);
      rect('#050505',-21,-29,42,5);
      for(let i=-4;i<=4;i++)rect(black,i*5,-36,.7,9);
      rect(black,-20,-37,41,1);
      for(const i of [-13,-7,7,13])rect(black,i,-62,1.7,34);
      shape('#040404',-20,-60,-8,-69,-2,-79,0,-102,2,-79,8,-69,20,-60);
      rect(black,-18,-61,36,4);
      arc(black,.9,0,-87,4.2);
      pointed('#343434',0,0,5.2,20);
      halo(0,-44,25,.3+.7*lit);
      oval(white(.36+lit),0,-44,3+lit*4,8.6);
      spark(0,-44,.74+lit*2.8);
      g.restore();
    }
    function hanging(x,y,length,seed,light){
      let ox=x,oy=y;
      for(let j=1;j<=11;j++){
        const f=j/11;
        let dx=x+(sin(f*6+seed)+cos(t*.67+seed+f))*f*2.3,dy=y+f*length;
        line(black,.96-.72*f,ox,oy,dx,dy);
        if(j%2)oval(black,dx+cos(j),dy,.61,1.74,cos(j));
        if(light&&j%3===0)oval(white(.82),dx-.8,dy,.42);
        ox=dx;oy=dy;
      }
      if(light){halo(ox,oy,6,.53);oval('#fafafa',ox,oy,.79)}
    }
    function stairs(){
      // The walkable silhouette uses the very same integer indices as collision tests.
      const first=max(-5,floor(p-X/tread)-1), last=min(s.finish,Math.ceil(p+(w-X)/tread)+1);
      const sx=j=>X+(j-p)*tread, sy=j=>Y+(p-j)*rise;
      // Mask out broken sections of the bridge before drawing its arches.
      g.save();
      g.beginPath();let edge=-10;
      for(let j=first;j<=last;j++)if(gapAt(j)){
        const x=sx(j)-5;
        if(x>edge)g.rect(edge,-10,x-edge,h+20);
        edge=x+tread-.6;
      }
      if(edge<w+10)g.rect(edge,-10,w+10-edge,h+20);
      g.clip();
      for(let j=first-8;j<=last+2;j++){
        if(wrap(j,8)!==0)continue;
        let x=sx(j),y=sy(j)+4.6;
        const c=gradient(x,y,x,y+97,'#060606','#101010','#050505');
        g.beginPath();g.moveTo(x-5,y);g.lineTo(x+5,y);g.lineTo(x+4,h+5);g.lineTo(x-4,h+5);g.closePath();paint(c);
        line('#363636',.34,x-2.8,y,x-2,h);
        for(let sign of [-1,1]){
          g.save();g.translate(x,y);g.scale(sign,1);
          const edge=42,dy=-16*sign;
          g.beginPath();g.moveTo(0,1);g.lineTo(edge,dy);g.lineTo(edge,dy+6);
          g.quadraticCurveTo(4,dy+20,3,70);g.closePath();paint(black);
          g.beginPath();g.moveTo(0,71);g.quadraticCurveTo(5,dy+21,edge,dy+9);stroke('#121212',1);
          g.restore();
        }
        for(let l=1;l<=4;l++)rect(black,x-5,y+39*l,10,1.8);
        pointed('#1c1c1c',x,y+25,1.83,17);
        if(j%24===0&&j>0&&j!==s.finish){
          line(black,1.04,x,y-5,x,y-25);
          arc(black,.49,x,y-25,3.6);
          shape(black,x-2.9,y-25,x,y-32,x+2.9,y-25,x,y-21);
          halo(x,y-25,12,.76);
          oval('#f5f5f5',x,y-25,1.26,2.2);
        }
      }
      g.restore();
      for(let j=first;j<=last;j++){
        const x=sx(j)-5.25,y=sy(j),r=rand(j*12);
        if(gapAt(j)){
          // A missing slab is also readable on the darkest sections.
          line('#ececec',1.3,x-4,y+4,x,y+4,x,y+9);
          line('#ececec',1,x+10.8,y+2,x+10.8,y-4,x+15,y-4);
          spark(x+5.3,y+1,.63+.17*sin(t*5));
          continue;
        }
        shape(black,x-.2,y+.06,x+tread+.28,y,x+tread+.24,y+6,x+4,y+10+r,x-.2,y+10);
        line(white(.35),.27,x,y+.43,x+tread,y+.43);
        if(r<.4)line(white(.17),.22,x+4,y,x+6,y+2,x+5,y+3,x+7,y+5);
        if(!gapAt(j-1)&&!gapAt(j+1)){
          for(let k=0;k<(st===1?11:4);k++){
            let f=rand(j*89+k),xx=x+rand(79*j-k)*tread;
            shape(black,xx-.35,y+.6,xx-.3-f*1.7,y-.6-f*(st===1?5:2.65),xx+.51,y+.6);
          }
        }
        if(st===4){
          shape('#eaeaea',x-.4,y-1,x+5,y-1.5,x+tread,y-1,x+tread,y+.5,x,y+.88);
          shape('#252525',x+2,y+9,x+7,y+8,x+4.2,y+13+15*r);
        }
        if(st===3&&r>.64)chain(x+4,y+9,7+floor(r*8),.13*sin(t+7*j),.91);
        else if(r>(st===1?.09:.65))hanging(x+7,y+6,8+38*rand(j*15),j,st===1||r>.79);
        if(st===5&&j%4===0&&j!==s.finish){
          const drop=12+13*r;
          line(black,.48,x+6,y+7,x+6,y+drop);
          arc('#090909',.64,x+6,y+drop+3,3);
          halo(x+6,y+drop+3,8,.7);
          spark(x+6,y+drop+3,.51);
        }
        if(st===2&&j%5===0){
          arc(white(.76),.34,x+3,y+4.6,2.2);
          line(white(.66),.47,x+3,y+1,x+3,y+8);
        }
      }
      if(sx(-5)>-6){
        rect('#080808',-3,sy(-5),sx(-5)+3,72);
        shape(black,-4,sy(-5)-7,sx(-5),sy(-5)+4,sx(-5),sy(-5)+23,-4,h);
      }
      if(s.finish===last){
        const x=sx(last),y=sy(last);
        rect(black,x,y,73,h+15);lantern(x+32,y,.95,s.beacon);
      }
    }
    // The hunter's carapace is scored once. The jaw, eyes, hairs and limbs articulate separately.
    function shell(){
      return plate('shell',106,98,()=>{
        g.translate(55,48);g.rotate(-.46);
        const fill=gradient(-38,6,12,-24,'#020202','#191919','#060606');
        oval(fill,1,0,42,27);
        for(let j=0;j<26;j++){
          const a=-PI*.89+j*.106,b=36*cos(a),c=22*sin(a);
          shape(black,b,c,b*1.13,c*1.1,b*1.22+9,c*1.58-rand(j)*5,b+6,c+2);
        }
        oval(fill,1,0,41,26);
        g.save();g.clip();
        for(let j=0;j<19;j++){
          let x=j*4.55-40;
          g.beginPath();g.moveTo(x,-27);g.bezierCurveTo(x+10,-10,x+4,9,x-7,26);
          stroke('#050505',2.5);
          g.translate(1,0);stroke('#353535',.57);g.translate(-1,0);
          for(let z=0;z<6;z++){
            const y=-17+z*3.45;
            oval(white(.3+rand(j*6+z)*.43),x+3+.05*(y+10),y,.39);
          }
        }
        for(let j=0;j<2200;j++){
          const x=rand(78*j)*86-43,y=rand(13*j)*58-29;
          line(ink(.45),.23,x,y,x+1.4,y-.9);
        }
        g.restore();
      });
    }
    function bone(x,y,nx,ny,a,b){
      const dx=nx-x,dy=ny-y,mag=max(.001,Math.hypot(dx,dy));
      const u=dy/mag,v=-dx/mag;
      shape('#050505',x+u*a,y+v*a,nx+u*b,ny+v*b,nx-u*b,ny-v*b,x-u*a,y-v*a);
      line('#323232',.39,x+u*a*.7,y+v*a*.7,nx+u*b*.8,ny+v*b*.8);
      if(mag>18)for(let i=0;i<8;i++){
        const k=.14+i*.094,xx=x+dx*k,yy=y+dy*k;
        const z=mix(a,b,k);
        shape(black,xx,yy,xx+u*(z+3)+dx*.068,yy+v*(z+3)+dy*.068,xx+dx*.044,yy+dy*.044);
      }
    }
    function hunter(){
      const at=s.attack;
      if(!(at>=0 && at<4.5))return;
      const emerge=ease(.08,1.44,at)*(1-ease(3.05,4.41,at));
      const lunge=ease(2.17,2.51,at)*(1-ease(2.65,3.21,at));
      const rear=ease(1.37,2.17,at)*(1-ease(2.17,2.56,at));
      const scale=min(1.46,w/204,h/268);
      // It always starts at the ocean, even with many floors out of view.
      const deep=sea+scale*128, travel=max(0,deep-h-100*scale);
      const y=mix(deep-travel,h*.328,emerge)+travel*Math.pow(1-ease(0,.48,emerge),4)
        +(2*sin(5*at)+22*lunge-9*rear)*scale;
      if(y>h+125*scale)return;
      const x=mix(X+min(w*.43,109*scale),X+min(w*.31,78*scale),emerge)-scale*12*lunge;
      g.save();g.translate(x,y);g.scale(scale,scale);
      const px=(X-x)/scale,py=(Y-y)/scale;
      for(let i=0;i<7;i++){
        const sign=i<4?1:-1,j=i%4, k=i*.77+at*2;
        const ax=7+6*sign,ay=5-j;
        const bx=sign*(24+j*8+6*sin(k)),by=-55+j*13+sin(k*2)*6+13*lunge;
        const cx=bx+sign*(36-j*5),cy=by+49+8*cos(k);
        const dx=cx+sign*(9+6*cos(k)),dy=cy+39+9*sin(k)+lunge*20;
        bone(ax,ay,bx,by,4.4,2.1);bone(bx,by,cx,cy,2.58,1.5);bone(cx,cy,dx,dy,1.7,.07);
        oval(black,bx,by,3.12);oval(black,cx,cy,1.65);
      }
      g.save();g.rotate(.055*sin(t*3)+lunge*-.19);
      g.drawImage(shell(),-46,-52,106,98);
      // Curved feeding palps below the head.
      for(let i=0;i<8;i++){
        const k=at*3+i;
        g.beginPath();g.moveTo(-30+i*4,10);
        g.bezierCurveTo(-42+i*4,44,-21+i*3+12*sin(k),31,-42+i*4+9*cos(k),48+6*sin(k));
        stroke(black,.52+i*.11);
      }
      oval('#050505',-17,6,23,17,-.37);
      for(let sign of [-1,1]){
        g.save();g.translate(-23+sign*9,12);g.rotate(.62-sign*(.26+.4*rear+.22*sin(at*4)));
        shape('#070707',-5,-3,4,-2,sign*6,12,-sign*6,26,sign,12);
        for(let j=1;j<=5;j++)shape(black,sign*2,j*2,-sign*4,j*2+4,0,j*2+3);
        g.restore();
      }
      for(let j=0;j<9;j++){
        const xx=-34+j*2.92,yy=7+sin(j*.39)*4-j*.86;
        const rr=(j===2||j===5?1.46:.7)*(.85+.15*sin(at*5));
        halo(xx,yy,rr*7,.96);oval('#fff',xx,yy,rr,rr*.8);
      }
      for(let i=0;i<4;i++){
        g.beginPath();g.moveTo(-18,2);
        g.bezierCurveTo(-44,-6,-59,-31+i*5,-35-6*i,-36+sin(at*3+i)*6);
        stroke('#050505',.48);
      }
      g.restore();
      // The forward claw meets the same step at the exact strike time used for damage.
      const jx=-31-19*rear,jy=-43-12*rear+26*lunge;
      const ex=mix(-66-20*rear,px+25/scale,lunge),ey=mix(7-26*rear,py-34-8/scale,lunge);
      const tipX=mix(ex-19,px+21/scale,lunge),tipY=mix(34-29*rear,py-8/scale,lunge);
      bone(-8,2,jx,jy,5,3.8);bone(jx,jy,ex,ey,4,2.14);
      oval(black,jx,jy,4.1);arc('#4d4d4d',.66,jx,jy,2.8);
      bone(ex,ey,tipX,tipY,3.3,.1);
      bone(ex,ey,tipX-8,tipY-4,2.2,.1);
      for(let i=0;i<9;i++)oval(white(.8),mix(jx,ex,i/10),mix(jy,ey,i/10),.45);
      g.restore();
    }
    function ocean(){
      if(sea>h+12)return;
      const surge=s.attack<0||s.attack>=4.5?0:Math.exp(-((s.attack-.83)**2)*11)+Math.exp(-((s.attack-3.71)**2)*11);
      const source=X+min(w*.38,102);
      for(let i=0;i<4;i++){
        const y=sea+6.4*i;
        function wave(x){
          return y+1.32*sin(x*.112+t*2+i)+.64*cos(x*.28-t*2.65)+.49*sin(t*3.76+.62*x)
            -surge*(5+4*cos(x*.35-t*7))*Math.exp(-((x-source)**2)/750);
        }
        g.beginPath();g.moveTo(-4,h+18);
        for(let x=-4;x<=w+6;x+=1.3)g.lineTo(x,wave(x));
        g.lineTo(w+6,h+18);paint(gradient(0,y-4,0,y+65,i===0?'#626262':'#282828','#111','#020202'));
        stroke(white(.5-i*.093),.39);
        for(let j=0;j<36;j++){
          const x=wrap(rand(i*62+j)*w+2.2*t,w);
          line(white(.22+.33*rand(j)),.31,x,wave(x)+1,x+rand(j*3)*5,wave(x+2)+1.1);
        }
      }
      for(let i=0;i<160;i++){
        const v=rand(i+817),y=sea+22+v*(h-sea),x=(rand(i+374)-.5)*w+w*.61+2*Math.sin(t*2+i);
        const width=(2+8*rand(76*i))*(.65+.42*sin(i+t*2));
        line(white(.11+.5*Math.exp(-((x-source)**2)/210)),.12+rand(i*13)*.77,x,y,x+width,y);
      }
      if(surge>.006)for(let i=0;i<68;i++){
        const a=rand(i)*2-1,b=rand(34*i);
        oval(white(.74*surge),source+a*37,sea-surge*(1-abs(a))*(5+b*35),.24+b*.41,.6+b*.75);
      }
    }
    function traveller(){
      const duck=s.duck,run=clamp(s.spd*.25),jump=clamp(s.jump/10),greet=s.intro===undefined?0:ease(.08,.26,s.intro)*(1-ease(.47,.7,s.intro));
      const phase=p*PI,foot=(p-Math.round(p))*rise;
      const y=Y+mix(foot,0,run*.85)-1.74*s.jump;
      const bob=sin(t*2.7)*.34+run*.63*cos(phase*2);
      g.save();g.translate(X,y);
      // Only the silhouette pulses. Its light, fog and surroundings stay steady.
      if(s.blink)g.globalAlpha=.055;
      const hip=-11+5.8*duck+bob;
      for(let i=0;i<2;i++){
        const side=i?1:-1;
        const step=run*sin(phase)*side;
        let fx=mix(2*side+4.8*step,side*6-2,jump),fy=mix(-max(0,-cos(phase)*side)*4.7*run-step*2,-3-2*side,jump);
        const kx=mix(fx*.49+1.3+2.9*duck,side*3+3,jump),ky=(hip+fy)*.5-.82*duck;
        line('#040404',2.67,-.65,hip,kx,ky);
        line(black,1.88,kx,ky,fx,fy-.9,fx+1.65,fy-.72);
      }
      g.translate(0,hip);
      g.rotate(.062+.47*duck+.07*run-.14*s.raise);
      const wind=sin(t*5.6)*1.33+3.4*run+3*jump;
      g.beginPath();g.moveTo(-1,-10);
      g.bezierCurveTo(-5,-8,-6,-1,-12-wind,1+sin(t*5));
      g.quadraticCurveTo(-7,1,-6,3);
      g.lineTo(-4,2);g.lineTo(-2,4);g.lineTo(2,2);g.lineTo(3,-5);g.lineTo(1,-10);paint('#080808');
      line('#343434',.36,-2,-6,-4,-1,-8-wind*.49,1);
      g.beginPath();g.moveTo(0,-9);
      g.bezierCurveTo(-7,-5,-9,-11+sin(t*5),-15-wind,-8+sin(t*5));
      g.quadraticCurveTo(-8,-9+sin(t*5),-3,-7);paint(black);
      line('#090909',.65,-6,-7,-9,-6,-16-wind,-5+cos(t*6));
      const elbow=-3-6*greet;
      const handX=-5-greet*(4+sin(t*5)*1.2),handY=-1-greet*14;
      line(black,1.8,-2,-7,-5,elbow,handX,handY);
      if(greet>.15){
        oval(black,handX,handY,1.19,1.54,-.36);
        for(let i=-1;i<3;i++)line(black,.47,handX,handY,handX+.7*i-.5,handY-2.7+.3*abs(i));
      }
      // Hood with a folded point, one pin of light, and a stitched edge.
      g.save();g.translate(1,-12.6+duck*1.7);
      g.rotate(-.11-.2*s.raise+.08*sin(t*2));
      g.beginPath();g.moveTo(-7,1);g.quadraticCurveTo(-4,-5.7,-1,-5.8);
      g.quadraticCurveTo(5,-5.5,4.35,.35);g.lineTo(5,3.3);
      g.quadraticCurveTo(-.1,6,-5,3.4);g.lineTo(-4,1);g.closePath();paint('#020202');
      line('#5a5a5a',.35,.7,-4.5,2.3,-3.1,1.4,-.6,1.85,2.4);
      if(s.lit){oval('#fff',3.24,-.17,.65,1.05);halo(3,-.2,3,.76)}
      g.restore();
      const ax=8+sin(t*2.31)*.32,ay=-6.3-9*s.raise-2*jump;
      line(black,2.21,1,-7,4.3,-4.76-4*s.raise,ax,ay);
      g.translate(ax,ay);
      g.rotate(-.19-.5*duck+sin(t*3)*.12);
      line(black,.57,-1.64,2.75,0,-.99,1.64,2.75);
      g.globalAlpha=1;
      if(s.lit){
        const flicker=.87+sin(t*14)*.058;
        const beam=gradient(0,4,61,-18,white(.6),white(.11),white(0));
        shape(beam,1,4,62,-30,69,-9,1,6);
        halo(0,4,22,flicker);halo(0,4,8,.98);
      }
      if(s.blink)g.globalAlpha=.055;
      rect(black,-1.65,2.46,3.3,4.53);
      rect(s.lit?'#fff':'#333',-1.12,2.93,2.25,3.43);
      if(s.lit){halo(0,4.5,5,.95);spark(0,4.5,.64)}
      g.restore();
    }
    function objects(){
      for(const o of s.things){
        const x=X+(o.q-p)*tread, floorY=Y+(p-o.q)*rise;
        if(x>w+17 || x< -18)continue;
        const y=Y+p*rise-o.y;
        if(o.kind==='fall'){
          halo(x,floorY-2,10,.65);
          line(white(.94),1,x-4,floorY-8,x,floorY-5,x+4,floorY-8);
          line(black,.71,x,floorY-10,x,floorY-20);
          for(let i=0;i<9;i++)oval(ink(.8),x+sin(i*3)*2,floorY-wrap(i*13-t*74,102),.49);
          if(o.wait>0)continue;
          shape(black,x-7,y-8,x+2,y-14,x+6,y-5,x,y+3,x-6,y-2);
          shape(o.ice?'#eee':'#666',x-6,y-7,x+1,y-12,x,y+1);
        }else if(o.kind==='raven'){
          bird(x,y,4.3,t*13+o.ph,black);
          oval('#090909',x,y,6,2.3,-.06);
          shape(black,x-3,y-1,x-9,y+.37,x-3,y+1,x+10,y+3,x+6,y-2);
          oval('#fff',x-4,y-.56,.54);
        }else if(o.kind==='barrel'){
          g.save();g.translate(x,y-2.4);g.rotate(-o.rot);
          oval(black,0,0,6.6);arc('#ddd',.31,0,0,6.55);arc('#868686',1,0,0,5);
          for(let j=-1;j<=1;j++)line('#696969',.37,j*2,-3.63,j*2,3.63);
          oval('#ddd',2,-2,.76);g.restore();
        }else{
          const yy=y+sin(t*4+o.q);
          halo(x,yy,11,1);oval('#111',x,yy,3.9);
          if(o.kind==='ember')pointed('#fff',x,yy+2,1.8,5.3);
          else spark(x,yy,.73);
        }
      }
    }
    function air(){
      const rain=s.env.rain,snow=s.env.snow;
      const amount=min(276,Math.round(47+121*rain+138*snow+w*.13));
      for(let i=0;i<amount;i++){
        const a=rand(i+3),b=rand(i*9),dy=(rain>.12?185+143*a:snow>.12?13+15*a:-5*a);
        const x=wrap(w*rand(i+13)-t*(rain>.12?76:7)*a+3*sin(i+t),w);
        const y=wrap(b*h+t*dy+rise*p*(.17+.63*a),h);
        if(rain>.12)line(white(.1+.33*rain*a),.29,x,y,x-1.7,y+6+8*b);
        else if(st===1&&i%3===0)oval(ink(.66),x,y,1.9*a,.53,t*2+i);
        else oval(white(.17+b*.76),x,y,.14+a*(snow*.7+.37));
      }
      if(s.strike>=0&&s.strike<1.1){
        // Stone fragments at the point of contact. No damage tint or frame overlay.
        const age=s.strike;
        const wave=21-115*age;
        if(wave> -33){
          const x=X+wave,y=Y-wave*rise/tread;
          line(white(.91-age),.7,x-6,y+1,x,y-3,x+7,y-4);
          halo(x,y-1,13,.7, .23);
        }
        for(let i=0;i<22;i++){
          const x=X+21+age*(rand(61*i)-.5)*108,y=Y-8-age*(rand(i)*96+8)+age*age*128;
          oval(ink(1-age),x,y,.23+rand(i)*.96,.53,i+age*8);
        }
      }
    }
    function margins(){
      const forest=st===1;
      const hedge=border(forest);
      g.save();g.translate(w+7,-30+sin(p*.026)*12);g.scale(-1,1);
      if(st===3){
        for(let j=0;j<4;j++)chain(10+j*6,-10,27+j*5,.14*Math.sin(j+t*.41),.75+.21*j);
      }else{
        g.drawImage(hedge,0,0,forest?124:93,forest?179:127);
      }
      g.restore();
      g.save();g.translate(-7,h+8);g.scale(1,-1);
      g.drawImage(hedge,0,0,149,152);g.restore();
      g.save();g.translate(w+7,h+30);g.scale(-1,-1);
      g.drawImage(hedge,0,0,149,147);g.restore();
    }
    return state=>{
      s=state;p=s.p;st=s.st;t=s.time;
      resize();
      X=w*.366;Y=h*.585;
      // Camera follows the traveller. Sea level is 22 units below world step zero.
      const cameraY=Y+p*rise;
      sea=cameraY+22;
      g.setTransform(unit,0,0,unit,0,0);g.lineJoin='round';g.lineCap='round';
      g.save();
      if(s.intro!==undefined&&!reduced){
        const zoom=1+1.27*(1-ease(.48,.99,s.intro));
        g.translate(X,Y);g.scale(zoom,zoom);g.translate(-X,-Y);
      }
      if(!reduced&&s.shake>0)g.translate(sin(t*122)*s.shake,cos(t*168)*s.shake);
      const chapter=s.env.chapter??st;
      landscape(floor(chapter),1);
      if(chapter%1>0)landscape(Math.ceil(chapter),chapter%1);
      skyDetails(st);
      tower();
      hunter();
      stairs();
      ocean();
      air();objects();traveller();
      margins();
      g.restore();
      g.setTransform(1,0,0,1,0,0);
      g.drawImage(mask,0,0);
    };
  };
})();
