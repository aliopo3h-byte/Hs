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
    dots.data[i+3]=rand(63*i)*13;
  }
  gp.putImageData(dots,0,0);

  const weight=(i,chapter)=>clamp(1-abs(chapter-i));
  // Shift one visual layer within the crossing without changing the endpoints.
  function offset(chapter,a,b){
    const k=floor(chapter);
    return k+ease(a,b,chapter-k);
  }
  // A small tile of turbulent vapour. It tiles across the wind axis, and
  // fades to transparent at either edge of the moving fog bank.
  function clouds(){
    const W=448,H=144;
    const sheet=paper(W,H), ctx=sheet.getContext('2d');
    const image=ctx.createImageData(W,H);
    const field=new Float32Array(W*H);
    for(let o=0;o<6;o++){
      const cols=5<<o,rows=2<<o,amp=.63*Math.pow(.62,o);
      for(let y=0;y<H;y++){
        const fy=y*rows/H,lo=floor(fy),v=ease(0,1,fy-lo);
        const key=lo*cols+o*3519;
        for(let x=0;x<W;x++){
          const fx=x*cols/W,i=floor(fx),a=key+i,b=key+(i+1)%cols;
          const u=ease(0,1,fx-i);
          const n=mix(mix(rand(a),rand(b),u),mix(rand(a+cols),rand(b+cols),u),v);
          field[y*W+x]+=amp*(n-.42);
        }
      }
    }
    for(let i=0;i<field.length;i++){
      const x=i%W,dy=floor(i/W)/H-.5+.065*sin(x*tau*3/W);
      const f=ease(0,.41,.44-abs(dy))*(.14+1.12*clamp(field[i]+.16-abs(dy)));
      const j=i*4;
      image.data[j]=image.data[j+1]=image.data[j+2]=253;
      image.data[j+3]=255*f;
    }
    ctx.putImageData(image,0,0);return sheet;
  }
  const vapour=clouds();
  const plates=new Map();
  window.lanternScene=function(canvas,gapAt,reduced){
    const view=canvas.getContext('2d',{alpha:false});

    let g=view, w=0,h=0,unit=0, X=0,Y=0,sea=0,t=0,p=0,s,mask;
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
      const native=min(window.devicePixelRatio||1,2.5,sqrt((s.menu?1130000:1900000)/(cw*ch)));
      const density=native*(s.quality||1);
      const a=Math.round(cw*density),b=Math.round(ch*density);
      if(a===canvas.width&&b===canvas.height&&unit)return;
      canvas.width=a;canvas.height=b;depth=null;
      unit=min(a/166,b/270);
      w=a/unit;h=b/unit;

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
        const el=paper(Math.ceil(width*5),Math.ceil(height*5));
        const save=g;g=el.getContext('2d',{willReadFrequently:true});g.scale(5,5);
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
        g.globalCompositeOperation='destination-in';
        const vertical=g.createLinearGradient(0,0,0,152);
        for(const [u,a] of [[0,0],[.16,1],[.71,1],[1,0]])vertical.addColorStop(u,ink(a));
        rect(vertical,0,0,126,152);
        const inward=g.createLinearGradient(0,0,126,0);
        for(const [u,a] of [[0,0],[.08,1],[.7,1],[1,0]])inward.addColorStop(u,ink(a));
        rect(inward,0,0,126,152);
        g.globalCompositeOperation='source-over';
      });
    }
    // The camera, collisions and palette use different clocks. All palette
    // channels are continuous across a landing, even when motion is paused.
    let chapter=0, ether=0, engraving=0, rim=0, crossing=0;
    function pass(opacity,draw){
      if(opacity<=0)return;
      g.save();g.globalAlpha*=clamp(opacity);draw();g.restore();
    }
    function mistBank(y,height,opacity,wind){
      const width=max(295,w*1.34),x=-wrap(wind,width);
      pass(opacity,()=>{
        g.drawImage(vapour,x,y-height/2,width,height);
        g.drawImage(vapour,x+width,y-height/2,width,height);
      });
    }
    // Cut ink silhouettes once. Their positions, opacity, light sources
    // and depth planes are animated independently in the live scene.
    function ridge(seed,city){
      return plate('ridge'+seed,232,175,()=>{
        // Midpoint displacement leaves serrated ridges rather than triangles.
        const heights=new Float32Array(1025);
        heights[0]=96;heights[1024]=96;
        for(let d=512;d;d>>=1)for(let j=d;j<1024;j+=d*2){
          heights[j]=(heights[j-d]+heights[j+d])*.5+
            (rand(31*seed+j)-.52)*Math.pow(d/512,.67)*102;
        }
        const shade=gradient(0,23,0,168,'#0e0e0e','#353535',ink(0));
        for(let j=0;j<1024;j++){
          const x=j*232/1024,y=heights[j];
          if(city&&rand(j*3+seed)>.93){
            const a=rand(j*7),r=.39+1.71*a,top=y-3-a*18;
            rect(ink(.7),x-r,top,r*2,y-top+1);
            shape(ink(.74),x-r*1.18,top+.1,x,top-5-a*12,x+r*1.18,top+.1);
            for(let n=0;n<5;n++)rect(white(.34),x-r*.5,top+1+n*3,.4,1.65);
          }
          line(ink(.12+.49*rand(4*j)),.22,x,y,x-3.2*rand(j),y+2+rand(j+1)*13);
          if(!city&&rand(8*j)>.69)
            line(white(.45),.27,x,y-1,x-1.24,y+.6,x-2,y+2.33+rand(j+1)*6);
        }
        g.beginPath();g.moveTo(0,175);
        for(let j=0;j<=1024;j++)g.lineTo(j*232/1024,heights[j]);
        g.lineTo(232,175);paint(shade);
        for(let j=0;j<800;j++){
          const x=rand(j+31)*231,y=heights[floor(x*1024/232)]+rand(23*j)*14;
          line(white(.087),.17,x,y,x-1.64,y+rand(53*j)*6);
        }
      });
    }
    function spire(){
      return plate('belfry',140,224,()=>{
        // Broken buttresses and suspended viaducts surround a tapering tower.
        for(const side of [-1,1]){
          g.save();g.translate(70,0);g.scale(side,1);
          for(let k=0;k<4;k++){
            const x=13+k*15,y=115+6*k+side*7+3.7*sin(k+side);
            g.beginPath();g.moveTo(x,y);g.lineTo(x+16,y+3);
            g.lineTo(x+16,212);g.lineTo(x+12,212);
            g.quadraticCurveTo(x+16,y+17,x+8,y+8);
            g.quadraticCurveTo(x+2,y+16,x+3,212);g.lineTo(x,212);paint('#161616');
            line(black,.78,x-1,y-2,x+17,y+1);
            for(let j=0;j<7;j++)line(black,.46,x+2*j,y-4,x+2*j,y+3);
            const a=y-8-rand(k*7+side)*34;
            rect(black,x-1,a,4.9,y+5-a);
            rect('#464646',x-1.5,a-.2,6.1,1.48);
            for(let l=1;l<5;l++)line('#646464',.19,x-.77,a+l*1.8,x+3.44,a+l*1.8);
            if(k<3){
              g.beginPath();g.moveTo(x+1,a+4.3);
              g.quadraticCurveTo(x+7,y+4,x+17,y-4);stroke('#131313',.34);
              g.beginPath();g.moveTo(x+1,a+2);
              g.quadraticCurveTo(x+8,y-4,x+17,y-6);stroke('#111',.25);
            }
            shape(black,x-1,a,x+1.4,a-21,x+4,a);
            line('#777',.37,x+.67,a,x+.42,y+28);
          }
          g.restore();
        }
        shape(gradient(50,0,89,0,'#020202','#454545','#171717','#040404'),47,222,59,40,81,40,93,222);
        for(let j=0;j<52;j++){
          const y=42+j*3.4,r=11+j*.216;
          line(ink(.45),.29,70-r,y,70+r,y);
          for(let k=-1;k<2;k++)rect(ink(.21+rand(j*7+k)*.33),70+k*r*.62+1.3*(j%2),y,.45,3.2);
        }
        for(let j=0;j<4;j++){
          const y=55+37*j;
          for(let k=-1;k<=1;k++){
            const x=70+k*(7+j);
            pointed('#050505',x,y+24,2.8+j*.42,21);
            pointed(gradient(x,y+4,x,y+23,'#b1b1b1','#080808'),x,y+23,1.78,15);
            line('#131313',.69,x,y+10,x,y+24);
          }
        }
        for(let j=-2;j<=2;j++){
          const x=70+j*6;
          line(black,1.5,x,42,x+j*6,210);
          line('#787878',.29,x-.85,42,x+j*6-.85,210);
        }
        // Wrapping stone stair with individually spaced balusters.
        for(let k=0;k<4;k++){
          const y=58+k*43,r=15.2+k*2.2;
          for(let i=0;i<=40;i++){
            const v=i/40,x=70-r*cos(PI*v),dy=y+v*23-2*sin(PI*v);
            rect('#090909',x-1,dy,2.4,3.7);
            line('#656565',.33,x-1,dy,x+1.42,dy);
            if(!(i%2))line('#111',.41,x,dy,x,dy-5.42);
            if(i)line('#080808',.66,70-r*cos(PI*(v-.025)),dy-5.96,x,dy-5.4);
          }
        }
        for(let q=0;q<860;q++){
          const y=44+rand(11*q)*149,x=70+(rand(q*67)-.5)*(22+.104*(y-44));
          line(white(.04+.17*rand(73*q)),.17,x,y,x+.28,y-rand(q*31)*3);
        }
        rect(black,54,38,32,4.8);
        rect('#696969',54,38,32,.6);
        rect(black,58,19,24,2);
        shape(black,56,19,63,14,66,11,70,0,73,11,76,14,84,19);
        arc(black,.58,70,7.46,3.11);
        for(let i=-2;i<=2;i++)rect(black,69.5+5.7*i,20,1.23,18);
        for(let j=0;j<=16;j++)line(black,.46,54+j*2,33,54+j*2,38);
        line(black,.65,53,33,87,33);
        const wash=g.createLinearGradient(0,135,0,224);
        wash.addColorStop(0,ink(1));wash.addColorStop(1,ink(0));
        g.globalCompositeOperation='destination-in';rect(wash,0,0,140,224);
        g.globalCompositeOperation='source-over';
      });
    }
    function beacon(x,y,scale,alpha,signal){
      pass(alpha,()=>{
        g.translate(x,y);g.scale(scale,scale);
        const angle=sin(t*.65)*.217;
        for(const side of [-1,1]){
          g.save();g.scale(side,1);g.rotate(side*angle);
          shape(gradient(0,0,227,0,white(.85*signal),white(.22*signal),white(0)),1,-2,228,-44,228,25,0,2);
          g.restore();
        }
        halo(0,0,52,.98*signal);g.drawImage(spire(),-70,-28,140,224);
        halo(0,0,24,signal);
        oval('#fff',0,0,2.5*signal,4.3*signal);
        if(signal>.7){
          halo(0,0,19,.9);halo(0,0,31,.93,.087);
          spark(0,0,2.2+.36*sin(3*t));
          g.scale(1,.21);
          for(let i=0;i<4;i++){
            const angle=t*(.19+i*.1)+i*1.6;
            arc(white(.85),.71,0,0,29+i*5,angle,angle+5.4);
            oval('#fff',(29+i*5)*cos(angle),(29+i*5)*sin(angle),1.1,3.6);
          }
        }
      });
    }
    function bell(strength){
      pass(strength,()=>{
        g.translate(.675*w,.223*h+sin(.031*p)*5);
        g.rotate(.12*sin(t*1.12));g.scale(.82,.82);
        const wood=ink(.66);
        line(wood,2.2,0,-130,0,1);
        g.beginPath();g.moveTo(-23,25);g.bezierCurveTo(-12,22,-18,-5,0,-4);
        g.bezierCurveTo(18,-5,12,22,23,25);g.closePath();paint(wood);
        oval('#080808',0,25,23,4.5);
        for(let i=0;i<3;i++){
          g.beginPath();g.moveTo(-16-i,17+i*2);g.quadraticCurveTo(0,13+i*2,16+i,17+i*2);stroke('#aaa',.4);
        }
        const x=sin(t*1.12-.61)*12;
        line(black,2.5,0,24,x,31);oval(black,x,31,4);
      });
    }
    function landscape(){
      const coast=weight(0,ether),wood=weight(1,ether),seal=weight(2,ether);
      const storm=weight(3,ether),ice=weight(4,ether),dawn=weight(5,ether);
      const menu=s.menu?1:0, center=menu?(w/h<1.25 ? .5 : .35):.54;
      // Top, horizon, and foreground change at different heights.
      const haze=h*(.44+sin(t*.12)*.027);
      const grey=v=>{const j=Math.round(v);return 'rgb('+j+','+j+','+j+')'};
      rect(gradient(0,0,0,h,grey(66+wood*32+ice*16-23*storm),grey(152+wood*53+ice*45-42*storm+21*dawn),grey(60+42*ice+34*dawn), '#141414'),0,0,w,h);
      halo(w*center,haze,min(w*.91,h*.88),.7+wood*.25,1.03);
      if(menu)halo(w*center,h*.35,106,.87);
      const parallax=sin(p*.008)*.043;
      const city=ridge(4,true),peaks=ridge(8,false);
      pass(.34+.29*ice-.26*wood,()=>{
        g.drawImage(peaks,-w*(.17+.08*cos(p*.016)),h*(-.17+parallax+menu*.09),w*1.41,h*1.01);
      });
      mistBank(.319*h+sin(t*.138)*9,.74*h,.71,4*t+p*.18);
      pass(.48+.24*seal-.36*ice-.23*wood,()=>{
        g.drawImage(city,-w*(.19+.06*sin(p*.021)),h*(-.02+parallax),w*1.34,h*.98);
      });
      if(!menu){
        const scale=min(w/244,h/312);
        beacon(.718*w-3*sin(.023*p),.207*h+5*sin(.019*p),scale*.94,.59*coast+.2*seal+.19*dawn,.57);
        pass(.61*wood+.33*seal,()=>{
          g.translate(w*(.99+.064*sin(t*.13)),h*.31);
          g.scale(-1.1,1.32);g.rotate(.28+.026*sin(t*.4));
          g.drawImage(border(true),0,-83,214,273);
        });
        bell(storm*.7);
      }
      mistBank(.561*h+7*sin(t*.14),h*.58,.78+ice*.19,-5.1*t-p*.177);
      pass(.36+.22*ice,()=>{
        g.drawImage(peaks,-w*(.137+.12*sin(p*.024)),h*(.28+.09*parallax),w*1.32,h*.87);
      });
      const front=ether-floor(ether);
      if(crossing>0)mistBank(h*(-.24+1.52*front),h*.68,.75*crossing,t*3.9+p*.37);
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
    function lens(x,y,r,power){
      const glow=min(1,power*1.5);
      pass(power,()=>{
        halo(x,y,r*2.8,.71);
        orrery(x,y,r*1.45,(reduced?0:t*.029));
        g.translate(x,y);g.rotate(reduced?0:-.057*t);
        // Fine eccentric orbits recede behind the eclipse.
        for(let j=0;j<5;j++){
          const a=1.25664*j,rad=r*(1.05+.065*j);
          const cx=.41*r*cos(a),cy=.41*r*sin(a);
          arc(white(.53),.31,cx,cy,rad,a+.52,a+5.76);
          const az=a+1.04+(reduced?0:t*.068);
          const bx=cx+rad*cos(az),by=cy+rad*sin(az);
          arc(white(.75),.41,bx,by,1.92);
          halo(bx,by,6.4,.64);oval('#fff',bx,by,.94);
        }
        for(let j=0;j<3;j++){
          const radius=r*(1.78+j*.39);
          arc(white(.59),.58,0,0,radius,.8+j*1.23,6.68+j*1.23);
          for(let i=0;i<18;i++){
            const a=i*PI/9,cx=cos(a)*radius,cy=sin(a)*radius;
            if(i%3===0){
              const u=2.1+.6*sin(i+j);
              shape('#fff',cx-u,cy,cx,cy-u,cx+u,cy,cx,cy+u);
            }else arc(white(.88),.4,cx,cy,1.06);
          }
        }
      });
      halo(x,y,r*1.3,.77*glow);
    }
    function works(amount){
      pass(amount,()=>{
        // Several different distances through the haze to the carriage.
        for(let i=0;i<3;i++){
          const x0=w*(.41+.181*i), length=h*(.24+.12*cos(i*1.55)) + 8*sin(p*.029+i*2.6);
          const x1=x0-11+2*sin(t*.39+i);
          line(ink(.41),.77,x0,-9,x1,length);
          line(ink(.47),.45,x0+3,-9,x1+4,length);
          arc(ink(.54),1.25,x1,length,5.2);arc(ink(.45),.5,x1,length,3.74);
          const a=t*.18+i;
          for(let j=0;j<3;j++){
            const dx=cos(a+j*PI/3)*5,dy=sin(a+j*PI/3)*5;
            line(ink(.54),.66,x1-dx,length-dy,x1+dx,length+dy);
          }
          line(ink(.52),.57,x1,length,x1,length+23);
          shape(ink(.72),x1,length+22,x1-2.74,length+29,x1,length+37,x1+2.74,length+29);
        }
        if(s.flash>.006){
          let lx=w*.67,ly=-5;
          halo(lx,h*.24,90,s.flash);
          for(let j=0;j<22;j++){
            const x2=lx+rand(j)*23-12,y2=ly+rand(j+46)*10;
            line(white(s.flash*1.6),1.33-j*.05,lx,ly,x2,y2);
            if(j%5===0)line(white(s.flash),.4,lx,ly,lx+14,ly+7,lx+9,ly+14,lx+22,ly+28);
            lx=x2;ly=y2;
          }
        }
      });
    }
    function skyDetails(){
      const shore=weight(0,ether),wood=weight(1,ether),runes=weight(2,ether);
      const storm=weight(3,ether),frost=weight(4,ether),crown=weight(5,ether);
      const px=w*(.661-.237*shore-.17*wood-.2*frost-.12*storm);
      const py=h*(.286-.025*crown+.023*wood);
      const r=min(w*.124,35);
      // Shadows move in front of a diffuse opening. Their density follows
      // the weather. No instant relocation of the light at a floor boundary.
      halo(px,py,r*3.8,.56+.36*frost,.89);
      if(shore>0)pass(shore,()=>{
        halo(px,py,r*2,.91);
        oval('#eee',px,py,r);
        g.clip();
        for(let j=0;j<107;j++){
          const dx=(rand(j*5)-.5)*r*2,dy=(rand(j*11+6)-.5)*r*2;
          oval(ink(.026),px+dx,py+dy,r*rand(j*89)*.15,r*.016);
        }
      });
      if(runes>0||crown>0){
        lens(px,py,r*(1.4+.46*crown),.81*runes+crown);
        pass(runes,()=>{
          const eclipse=.49+.48*ease(0,1,runes);
          arc(white(.91),1.08,px,py,r);
          oval('#131313',px+.66,py-.45,r*eclipse);
          const a=1.23+.65*sin(.31*t);
          halo(px+r*cos(a),py+r*sin(a),r*.75,1);
          spark(px+r*cos(a),py+r*sin(a),1.08);
        });
        pass(crown,()=>{
          halo(px,py,r*2.4,1);oval('#fff',px,py,r*.86);
          for(let j=0;j<110;j++){
            const a=j*tau/110,v=r*(1.03+.41*rand(13*j));
            line(white(.64),.4,px+.87*r*cos(a),py+.87*r*sin(a),px+v*cos(a),py+v*sin(a));
          }
        });
      }
      works(storm);
      const light=.41+.33*wood-.31*storm+.35*crown+.14*frost;
      for(let j=0;j<10;j++){
        const b=px+(rand(j+31)-.5)*w*.91+sin(t*.093+j)*8;
        const a=b-(.54-.74*frost)*h;
        shape(gradient(b,0,a,h*.7,white((.042+rand(68*j)*.119)*light),white(0)),b,0,b+rand(j)*18,0,a+50,h*.77,a,h*.77);
      }
      // An independent bank of fog crosses the scene behind the wings.
      mistBank(h*(.23+.084*sin(t*.119)),.41*h,.24+storm*.19,-2.4*t);
      mistBank(h*(.577+.057*sin(p*.047)),h*.45,.43+.17*crossing,5.6*t+.58*p);
      for(let i=0;i<22;i++){
        const a=rand(i+6)*tau,d=rand(i*5+25)*47;
        const bx=wrap(w*.58+d*1.8*cos(a)+t*3+sin(t*.22+i)*4,w);
        const by=h*.324+sin(a+t*.06)*d*.66+sin(i+1.4*t)*1.5;
        bird(bx,by,.18+rand(i*26+89)*.71,t*(4+rand(i+9)*3)+i,ink((.26+rand(i)*.45)*(1-storm*.92)));
      }
      // A flock forms a loose current following the canopy, then dissipates.
      pass(wood+.46*runes,()=>{
        const drift=t*.33;
        for(let j=0;j<188;j++){
          const q=rand(567+j),a=q*tau+drift;
          const r=.6+.67*rand(96*j+5);
          const bx=w*(.55+.31*cos(a)*r+.042*sin(3*a+t*.35));
          const by=h*(.32+.117*sin(a+.55)*r+.038*sin(3*a))+.73*sin(t*3+j);
          const l=.53+rand(36*j)*.67;
          line(ink(.18+.43*r),.19+l*.27,bx,by,bx-l*sin(a),by+.6*l*cos(a));
        }
      });
      // The pool of negative space keeps every obstacle readable.
      halo(X+7,Y-19,min(w*.56,h*.48),.85+.07*wood);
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
      for(let i=max(0,floor((base-h)/96));i<33&&base-i*96>-6;i++){
        const y=base-(i+1)*96;
        g.drawImage(wall,left,y,72,106);
        const zone=s.env.at?s.env.at(24*i+12):chapter;
        const v=.55*engraving+.45*zone;
        if(i%2===0){
          const shimmer=.43+.065*sin(t+i);
          halo(left+34,y+48,21,shimmer);
          const fall=10*sin(.42*t+.83*i);
          shape(gradient(left+34,y+49,left+92,y+fall+71,white(shimmer*.36),white(0)),
            left+34,y+43,left+98,y+fall+49,left+96,y+fall+82,left+34,y+55);
        }
        pass(weight(1,v)+weight(2,v),()=>{
          g.drawImage(border(true),left+38,y-5,79,102);
        });
        pass(weight(3,v),()=>chain(left+58,y+5,20,.09*sin(t+i),.84));
        const ice=weight(4,v);
        if(ice>0)pass(ice,()=>{
          for(let j=0;j<8;j++){
            const x=left+32+j*4.6,l=ice*(6+rand(j+8*i)*17);
            shape(white(.65),x,y,x+3,y,x+1,y+l);
            line(white(.86),.26,x,y,x+1.1,y+l);
          }
        });
      }
      if(base<h+20)shape('#111',-4,base-11,left+57,base-6,left+75,base+46,-4,h+10);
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
        if(light&&j%3===0)oval(white(.82*light),dx-.8,dy,.42);
        ox=dx;oy=dy;
      }
      if(light){halo(ox,oy,6,.53*light);oval(white(.97*light),ox,oy,.79)}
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
        // Vegetation, metalwork and frost grow along the bridge in world
        // coordinates. An approaching step can carry the new season first.
        const zone=s.env.at?s.env.at(j):chapter;
        const v=engraving*.47+.53*zone;
        const wood=weight(1,v),storm=weight(3,v),ice=weight(4,v);
        if(!gapAt(j-1)&&!gapAt(j+1)){
          for(let k=0;k<11;k++){
            const density=k<4?1:wood;
            if(!density)continue;
            const seed=j*89+k,f=rand(seed),xx=x+rand(79*j-k)*tread;
            const tuft=density*(.9+f*(2.7+wood*3.1)),wind=.49*sin(2.5*t+j)+storm*.91;
            shape(black,xx-.33,y+.4,xx-.23-(1.2+wind)*f,y-tuft,xx+.41,y+.4);
            if(f>.69)line(white(.29),.13,xx-.28,y,xx-.26-(1.1+wind)*f,y-tuft);
          }
        }
        if(ice>0)pass(ice,()=>{
          const l=13+15*r*ice,tip=x+4.2;
          shape('#eaeaea',x-.4,y-ice,x+5,y-1.5*ice,x+tread,y-ice,x+tread,y+.5,x,y+.88);
          shape('#252525',x+2,y+9,x+7,y+8,tip,y+l);
          line(white(.63),.42,x+2,y+9,tip,y+l);
          shape(white(.4),x+6.3,y+9,x+8.6,y+9,x+7.7,y+l*.67);
          if(r>.83)halo(tip,y+l,4,.6);
        });
        if(r>.64)pass(storm,()=>chain(x+4,y+9,7+floor(r*8),.13*sin(t+7*j),.91));
        const vine=(r>.65?1-storm:r>.09?wood:0);
        pass(vine,()=>hanging(x+7,y+6,8+38*rand(j*15),j,r>.79?1:wood));
        if(j%4===0&&j!==s.finish)pass(weight(5,v),()=>{
          const drop=12+13*r;
          line(black,.48,x+6,y+7,x+6,y+drop);
          arc('#090909',.64,x+6,y+drop+3,3);
          halo(x+6,y+drop+3,8,.7);
          spark(x+6,y+drop+3,.51);
        });
        if(j%5===0)pass(weight(2,v),()=>{
          arc(white(.76),.34,x+3,y+4.6,2.2);
          line(white(.66),.47,x+3,y+1,x+3,y+8);
        });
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
          const phase=rand(19*j)*.35;
          for(let z=0;z<23;z++){
            const v=(z+phase)/23, u=1-v;
            const bx=x+30*u*u*v+12*u*v*v-7*v*v*v;
            const by=-27*u*u*u-30*u*u*v+27*u*v*v+26*v*v*v;
            const a=rand(313*j+z),power=.22+.75*sin(v*PI);
            line(white(.17*power),.18,bx-1.8,by-.45,bx+1.1,by+.34);
            oval(white((.27+.7*a)*power),bx+1,by,.21+.28*a);
            if((j+z)%6===0){
              halo(bx+1,by,2.72,.49*power);
              oval(white(.92*power),bx+1,by,.54);
            }
          }
        }
        for(let j=0;j<2200;j++){
          const x=rand(78*j)*86-43,y=rand(13*j)*58-29;
          line(ink(.34),.22,x,y,x+1.4,y-.9);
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
    // All pose distances are in the side view, from the surface of a tread.
    // Each foot lands at a known WORLD coordinate and stays there until toe-off.
    function leg(index,hip,run,low,air,flight){
      const u=wrap(p+.55-index,2);
      const toeOff=.83;
      const transfer=clamp((u-toeOff)/(2-toeOff));
      const lift=sin(PI*transfer);
      const contact=.55-u+2*ease(0,1,transfer);
      const sign=index?1:-1;
      let x=mix(2.1*sign-.5,contact*tread-.55,run);
      let y=-(contact*rise+lift*(5.8+2.2*cos(transfer*PI)))*run;
      // Forward leg drives the jump, back leg folds up on take-off.
      x=mix(x,sign>0?6.2-1.8*flight:-8+1.1*flight,air);
      y=mix(y,sign>0?-4-2.4*flight:-2.6+2*flight,air);
      x=mix(x,sign>0?10.1:-1.9,low);
      y=mix(y,sign>0?-3.96:-.76,low);
      const ax=-.6,ay=hip,bx=x,by=y-1.1;
      const vx=bx-ax,vy=by-ay,d=max(.02,Math.hypot(vx,vy));
      // Solve a two-bone chain, knee pointing uphill.
      const m=min(4.9,sqrt(max(.03,6.22*6.22-d*d*.25)));
      const kx=(ax+bx)*.5+vy*m/d,ky=(ay+by)*.5-vx*m/d;
      const main=index?'#060606':'#1a1a1a';
      line(main,2.72,ax,ay,kx,ky);
      line(main,1.86,kx,ky,bx,by);
      line('#383838',.29,kx+.89,ky-.33,mix(kx,bx,.54)+.81,mix(ky,by,.54));
      g.save();g.translate(bx,by);
      g.rotate(mix(lift*(.96-1.5*transfer),-.24*sign,air)-low*.12);
      shape(main,-1,-1.6,.72,-1.73,1.12,-.13,2.68,.15,2.85,.94,2.1,1.18,-1.2,1.1);
      line('#696969',.22,-.88,-.92,.79,-1.21);
      g.restore();
    }
    function ribbons(run,low,air,flow){
      // Two strips of cloth. Phase delay increases from the clasp to the free ends.
      const wind=run*.83+.26*air+.24*low;
      for(let k=0;k<2;k++){
        const len=12+wind*9-k*4.8+1.55*sin(flow*.68+k);
        const trail=(v,edge)=>{
          const flutter=sin(flow*.96-5.6*v+k)*1.68+sin(flow*.56-8*v)*.95;
          const x=-1-len*v;
          const y=-8.36+v*(1.8+k*3.1-2.35*wind+flutter+air*2.3)+edge*(1.2-.97*v);
          g.lineTo(x,y);
        };
        g.beginPath();g.moveTo(-1,-8);
        for(let j=0;j<=14;j++)trail(j/14,-1);
        for(let j=14;j>=0;j--)trail(j/14,1);
        paint(k?'#101010':'#040404');
        g.beginPath();g.moveTo(-1,-9);
        for(let j=1;j<=14;j++)trail(j/14,-.82);
        stroke('#5e5e5e',.21);
      }
    }
    function cloak(run,low,air,flow){
      const drag=run*4.6+air*3.1+low*2.9;
      const tip=-8.9-drag+sin(flow*.73)*1.24;
      const hem=3.6-3.9*run-1.5*air+1.53*sin(flow*.8)+1.13*cos(2.1*flow);
      g.beginPath();g.moveTo(1.85,-9.2);
      g.bezierCurveTo(-6.2,-10,-6,-2,tip,hem);
      g.quadraticCurveTo(tip+3.6,hem-.36,tip+5.4,hem+1.72);
      g.lineTo(-6.75,1.95);g.lineTo(-5.6,3.45);g.lineTo(-4.45,2.75);
      g.quadraticCurveTo(-1.76,4.35,3.42,1.83);
      g.quadraticCurveTo(2.18,-1.85,3,-6.15);g.closePath();
      paint(gradient(tip,hem,1,-5,'#080808','#242424','#050505'));
      g.save();g.clip();
      for(let j=0;j<6;j++){
        const x=tip+2+j*3.2;
        g.beginPath();g.moveTo(-1.6,-9.45);
        g.bezierCurveTo(-3.9,-7,x*.43,-.48+sin(flow+j)*.93,x,hem+6);
        stroke(ink(.57),.88);
        g.translate(.55,0);stroke(white(.18),.21);g.translate(-.55,0);
      }
      g.restore();
      line('#555',.25,-3.1,-2.6,2.26,-1.95);
      rect(black,-3.6,-2.3,2.85,2.33);rect('#888',-2.75,-1.72,.54,.4);
      line('#111',1.7,-2.9,-8.65,3.1,-8.5);
      oval('#c5c5c5',2.27,-7.63,.58);
    }
    function hood(run,low,air,raise){
      // A deep cowl cut away on the right. The eye and head lead the movement.
      g.save();g.translate(1.63+.6*run,-12.94+low*.68);
      g.rotate(-.105-.22*raise-.53*low+sin(t*3)*.027-.07*air);
      g.beginPath();g.moveTo(-7.12,1.64);
      g.bezierCurveTo(-4.2,-2.26,-4.3,-6.12,-.57,-6.17);
      g.bezierCurveTo(2.68,-6.62,5.47,-3.95,5.83,-1.41);
      g.lineTo(4.97,-.9);g.lineTo(5.49,1.91);
      g.quadraticCurveTo(4.72,4.73,1.12,4.68);
      g.lineTo(-5.9,3.72);g.lineTo(-4.45,1.1);g.closePath();
      paint(gradient(-6,-4,5,2,'#030303','#181818','#030303'));
      g.beginPath();g.moveTo(5.65,-1.53);g.quadraticCurveTo(1.84,-2.55,.82,-.31);
      g.quadraticCurveTo(.97,2.53,3.13,4.27);g.quadraticCurveTo(5.3,4.31,5.3,1.8);
      g.lineTo(5.06,-1);paint('#020202');
      g.beginPath();g.moveTo(5.69,-1.39);g.bezierCurveTo(3.1,-2.67,-.5,-1.16,2.17,2.75);
      stroke('#808080',.3);
      g.beginPath();g.moveTo(5.57,-2.1);g.quadraticCurveTo(3.78,-6.48,-.26,-5.85);
      stroke('#aaa',.27);
      for(let i=0;i<5;i++)line('#666',.19,-4.78+i*.64,.86-i,-4.14+i*.64,1.22-i);
      line('#303030',.42,-5.42,2.58,-2.8,1.83,.2,3.96);
      if(s.lit){
        const eyelid=reduced?1:.12+.88*ease(0,.102,abs(wrap(t+.34,4.9)-2.45));
        oval('#fff',3.27+.23*run,-.04,.76,1.08*eyelid,-.13);
        halo(3.47,-.18,3.7,.71*eyelid);
      }
      g.restore();
    }
    function lamp(x,y,angle,shine){
      g.save();g.translate(x,y);g.rotate(angle);
      const opacity=g.globalAlpha;
      if(s.lit){
        // Keep the light independent of the damage blink.
        g.globalAlpha=1;
        const pulse=.81+.06*sin(t*15)+.04*sin(t*22)+.08*shine;
        const ray=gradient(0,4,57,-18,white(.5),white(.12),white(0));
        shape(ray,.2,4.1,61,-30,68,-8,1,6);
        halo(0,4.5,21+shine*4,pulse);halo(0,4.5,9,.96);
        g.globalAlpha=opacity;
      }
      arc(black,.47,0,1.25,1.43,PI,tau);
      line(black,.42,-1.4,1.16,-1.57,2.67,1.57,2.67,1.4,1.16);
      shape('#090909',-2.1,2.84,-.7,1.54,.7,1.54,2.1,2.84,1.63,6.96,-1.63,6.96);
      rect(s.lit?'#c5c5c5':'#202020',-1.16,3.1,2.32,3.13);
      if(s.lit){
        const dx=.24*sin(t*18);
        oval('#fff',dx,4.96,.66,1.22+.24*sin(t*16),dx);
        halo(0,4.55,4.3,.87);
      }
      rect(black,-2,6.46,4,.51);
      line('#626262',.28,-1.8,2.71,1.85,2.71);
      g.restore();
    }
    function traveller(){
      const duck=s.duck,run=clamp(s.spd/4.3),air=clamp(s.jump/7);
      const greet=s.intro===undefined?0:ease(.08,.26,s.intro)*(1-ease(.47,.7,s.intro));
      const step=p*PI, stride=sin(step+.76)*run, fly=clamp((s.vy||0)/112*.5+.5);
      const age=s.landing??2,land=age<.21?sin(age*PI/.21)*(1-age/.21)*2.43:0;
      const bob=(.79*cos((p+.43)*tau)*run+.31*sin(2.75*t)*(1-run))*(1-air)*(1-duck);
      const hip=-10.89+bob+land+5.05*duck-1.05*air;
      const lean=.05+.141*run+.509*duck-.24*s.raise-.14*air;
      const flow=t*(reduced?3:8.5)+sin(t*2.6);
      const y=Y+(1-run)*(p-Math.round(p))*rise-1.51*s.jump;
      const shine=s.pulse<.38?1-s.pulse/.38:0;
      g.save();g.translate(X,y);
      if(s.blink)g.globalAlpha=.07;
      leg(0,hip,run,duck,air,fly);
      leg(1,hip,run,duck,air,fly);
      g.translate(0,hip);g.rotate(lean);
      const ex=-3.05+2.52*stride-2.7*air-5.48*greet;
      const ey=-3.47-1.39*stride-4.65*greet;
      const hx=ex-1.8+2.23*stride+greet*(1.1+1.34*sin(t*9));
      const hy=ey+3.36-1.7*stride-2.58*air-9*greet;
      line('#0a0a0a',2.28,-1,-7.65,ex,ey,hx,hy);
      oval(black,hx,hy,1.24,1.43,-.3);
      if(greet>.16)for(let j=-1;j<3;j++)line(black,.46,hx,hy,hx+.73*j-.64,hy-2.79+.34*abs(j));
      ribbons(run,duck,air,flow);
      cloak(run,duck,air,flow);
      hood(run,duck,air,s.raise);
      // Forward forearm counter-swings; the lantern hangs under its own pivot.
      const ax=8.41-1.18*stride*(1-duck)+air-duck*1.21-1.9*s.raise;
      const ay=-7.74+.88*stride*(1-duck)-9*s.raise-1.64*air-9.6*duck;
      const ox=4-2.12*stride*(1-duck)+3*duck,oy=-4.6+.44*stride-6.75*s.raise-5.18*duck;
      line(black,2.36,1.68,-7.6,ox,oy,ax,ay);
      line('#5f5f5f',.37,ox+.32,oy-1.05,ax-.64,ay-.9);
      oval('#090909',ax,ay,1.18);
      lamp(ax,ay,-lean+.156*sin(step-.75)*run+.066*sin(3.9*t)+.17*air,shine);
      g.restore();
    }
    function wakeOfLight(){
      if(reduced)return;
      // A brief tread print, a curtain of dust on a slide, and sparks when
      // a pickup is banked. Each particle travels from its world position.
      const trail=s.duck, landing=s.landing??2;
      if(s.spd>1&&s.jump<1){
        for(let i=0;i<7+9*trail;i++){
          const v=wrap(t*2.4+rand(i+12),1);
          const dx=-1-v*(8+rand(i)*14);
          const y=Y-dx*rise/tread-1-v*(4+rand(i+27)*9);
          oval(white((1-v)*(.31+.41*trail)),X+dx,y,.29+rand(i+2)*.57,.36);
        }
      }
      if(landing<.23)halo(X,Y,14*(.26+landing*4),.48*(1-landing/.23),.21);
      for (const e of s.bits||[]){
        const age=t-e.at,v=clamp(age/.7);
        const x=X+(e.q-p)*tread+6+(.75-e.u)*age*54;
        const y=Y+(p-e.q)*rise-1.51*e.y-11-age*(29+34*e.v)+age*age*46;
        const a=1-v*v;
        if(e.kind===2||e.v>.83)halo(x,y,4,.61*a);
        oval(white(.93*a),x,y,(e.kind===2?.96:.75)*a,.29+.38*a,e.u+v);
      }
    }
    function objects(){
      for(const o of s.things){
        const x=X+(o.q-p)*tread, floorY=Y+(p-o.q)*rise;
        if(x>w+17 || x< -18)continue;
        const y=Y+p*rise-o.y;
        if(o.kind==='fall'){
          if(!o.broke){
            halo(x,floorY-2,11,.76);
            line(white(.94),1,x-4,floorY-8,x,floorY-5,x+4,floorY-8);
            line(black,.71,x,floorY-10,x,floorY-20);
            for(let i=0;i<9;i++)oval(ink(.8),x+sin(i*3)*2,floorY-wrap(i*13-t*74,102),.49);
          }
          const by=o.broke?floorY-3.6:y;
          shape('#090909',x-5.8,by-6,x+1.38,by-10,x+4.5,by-6.3,x+5.2,by+3.8,x-5,by+4);
          shape(o.ice?'#eee':'#737373',x-5.4,by-5.8,x+1.3,by-9.8,x-1,by+1.9);
          line('#999',.39,x+1,by-10,x+2.4,by-4,x+.96,by+2.9);
          if(o.broke&&t-o.drop<1.65){
            const d=t-o.drop-.61;
            for(let i=1;i<12;i++)oval(ink(.95-d),x+d*(rand(55*i)-.5)*90,floorY-3-d*rand(i)*60+d*d*75,.63);
          }
        }else if(o.kind==='raven'){
          bird(x,y,4.3,t*13+o.ph,black);
          oval('#090909',x,y,6,2.3,-.06);
          shape(black,x-3,y-1,x-9,y+.37,x-3,y+1,x+10,y+3,x+6,y-2);
          oval('#fff',x-4,y-.56,.54);
        }else if(o.kind==='barrel'){
          g.save();g.translate(x,y);g.rotate(-o.rot);
          oval(black,0,0,6.6);arc('#ddd',.31,0,0,6.55);arc('#868686',1,0,0,5);
          for(let j=-1;j<=1;j++)line('#696969',.37,j*2,-3.63,j*2,3.63);
          oval('#ddd',2,-2,.76);g.restore();
        }else{
          const yy=y+sin(t*4+o.q);
          halo(x,yy,11,1);oval('#111',x,yy,3.9);
          if(o.kind==='ember')pointed('#fff',x,yy+2,1.8,5.3);
          else {
            g.save();g.translate(x,yy);g.rotate(t*1.9+o.q);
            spark(0,0,.76);arc(white(.71),.25,0,0,4.5,0,4.74);
            g.restore();
          }
        }
      }
    }
    function air(){
      const rain=s.env.rain||0,snow=s.env.snow||0,wood=s.env.leaf??weight(1,chapter);
      // Independent pools avoid teleporting particles when the wind changes.
      const drift=reduced?t*.25:t;
      for(let i=0;i<62;i++){
        const a=rand(i+3),b=rand(i*9);
        const x=wrap(w*rand(i+13)-drift*6*a+3*sin(drift+i),w);
        const y=wrap(b*h-drift*4*a+rise*p*(.17+.61*a),h);
        oval(white((.18+b*.65)*(1-.64*rain)),x,y,.14+a*.34);
        if(i%3===0&&wood>0)oval(ink(.67*wood),x,y,1.9*a,.53,drift*2+i);
      }
      pass(rain,()=>{
        for(let i=0;i<153;i++){
          const a=rand(i+99),depth=rand(i*61);
          const x=wrap(w*rand(i+11)-drift*(42+43*a),w);
          const y=wrap(depth*h+drift*(172+145*a)+p*rise*(.27+.59*a),h);
          line(white(.07+.38*a),.23+.16*a,x,y,x-1.9,y+4+9*depth);
        }
      });
      pass(snow,()=>{
        for(let i=0;i<167;i++){
          const a=rand(i+55),depth=rand(i*111);
          const x=wrap(w*rand(i-8)-drift*(4+6*a)+4*sin(.75*drift+i),w);
          const y=wrap(depth*h+drift*(11+17*a)+p*rise*(.2+.61*a),h);
          oval(white(.18+a*.74),x,y,.18+a*.78);
          if(i%9===0)halo(x,y,3.5,.31*a);
        }
      });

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
    // A colony of luminous siphons. Segments breathe, contract and trail
    // fine filaments; the light pulse travels independently of each spine.
    // Keep the runner on the display clock. Only distant fog and terrain are
    // drawn at a lower cadence if a run is sustaining slow frames.
    let depth=null, depthAt=-1, depthZone=-1, depthStep=-1;
    function distanceLayer(){
      if(!s.quality || s.quality>=.97 || s.intro!==undefined){
        landscape();skyDetails();return;
      }
      if(!depth||abs(t-depthAt)>.048||abs(p-depthStep)>.36||abs(ether-depthZone)>.018||s.flash>.05){
        const width=Math.ceil(canvas.width*.72),height=Math.ceil(canvas.height*.72);
        if(!depth||depth.width!==width||depth.height!==height)depth=paper(width,height);
        const main=g;
        g=depth.getContext('2d',{alpha:false});
        g.setTransform(width/w,0,0,height/h,0,0);g.lineJoin='round';g.lineCap='round';
        landscape();skyDetails();
        g=main;depthAt=t;depthStep=p;depthZone=ether;
      }
      g.drawImage(depth,0,0,w,h);
    }
    // The rings are drawn once as ink plates, then animated around a flexible
    // centreline. Soundings of light travel down the segments independently.
    function pearlRib(bright){
      return plate('rib'+bright,50,11,()=>{
        if(!bright){
          oval('#0c0c0c',25,3.15,24.72,3.45);
          g.beginPath();g.moveTo(2,2.4);g.quadraticCurveTo(25,9.5,48,4.3);
          stroke(white(.5),.43);
        }
        for(let j=-12;j<=12;j++){
          const x=25+sin(1.36*j/12)*23.42,y=3.64+2.2*cos(j*.116)-j*.062;
          if(bright)halo(x,y,3.1,.87);
          oval(white(bright?.98:.51+.35*rand(j)),x,y,.34+rand(j+51)*.38);
        }
      });
    }
    function siphon(x,y,length,side,flip,seed){
      g.save();g.translate(x,y);g.scale(side*length/117,flip*length/117);
      const phase=seed+t*.83;
      let tipX=0,tipY=0;
      const base=pearlRib(false),light=pearlRib(true);
      for(let j=25;j>=0;j--){
        const u=j/25,e=phase+u*3.4;
        const cx=8+15*sin(2.6*u-.17)+6.3*sin(e)*u;
        const cy=3.77*j+2.8*sin(e);
        const a=.38-.76*u+.15*cos(e),r=21.4*(1-u*.87)+2*sin(u*6.2);
        g.save();g.translate(cx,cy);g.rotate(-a);
        g.drawImage(base,-r,-3,2*r,11);
        const wave=.52+.47*sin(7.32*u-t*2+seed);
        g.globalAlpha*=wave;
        g.drawImage(light,-r,-3,2*r,11);
        const l=3.83+rand(j*21)*6;
        line(ink(.73),.27,r-.45,0,r+l,sin(t+j*.2)*4.1);
        g.restore();
        if(j===25){tipX=cx;tipY=cy}
      }
      for(let i=0;i<9;i++){
        const d=i*.87+phase;
        g.beginPath();g.moveTo(tipX,tipY);
        g.bezierCurveTo(tipX+sin(i)*16,tipY+20,tipX+cos(d)*16,tipY+11,tipX+sin(d)*20,tipY+18+19*rand(i));
        stroke('#080808',.29+.26*rand(i*7));
      }
      g.restore();
    }
    function tendrils(x,y,sx,sy,size,amount){
      pass(amount,()=>{
        g.translate(x,y);g.scale(sx,sy);g.rotate(.045*sin(t*.63+x));
        g.drawImage(border(true),0,-size*.36,size*1.29,size*1.29);
        g.translate(-size*.04,size*.27);g.rotate(.23+.046*cos(t*.84));
        g.drawImage(border(false),0,-size*.1,size*.75,size*.95);
      });
    }
    function margins(){
      const coast=weight(0,rim),wood=weight(1,rim),temple=weight(2,rim);
      const storm=weight(3,rim),ice=weight(4,rim),light=weight(5,rim);
      const loop=sin(p*.031)+.16*sin(.77*t);
      const tall=min(h*.48,w*.9),briar=border(false);
      g.save();g.translate(w+9,-31+loop*11);g.scale(-1,1);
      pass(.29+.52*wood+.38*temple+.44*ice,()=>g.drawImage(briar,0,0,95,140));
      pass(storm,()=>{
        for(let j=0;j<4;j++)chain(10+j*6,-10,27+j*5,.14*sin(t*.73+j),.75+.21*j);
        g.translate(7,81+9*loop);
        g.rotate(.18*t);
        for(let j=0;j<28;j++){
          g.rotate(tau/28);
          shape(black,-2,26,-1.75,31,1.75,31,2,26);
          if(j%4===0)line(black,1.91,0,0,0,27);
        }
        arc(black,4,0,0,26);arc(black,1.4,0,0,22);arc(black,3,0,0,5);
      });
      g.restore();
      pass(coast,()=>siphon(w+4,-12+loop*4,.84*tall,-1,1,4));
      tendrils(w+12,-10-23*(1-wood)+6*loop,-1,1,tall,wood+temple*.6+ice*.72);
      tendrils(-7,-6-21*(1-wood)-8*loop,1,1,tall*.88,.44*wood+.26*coast);
      tendrils(w+5,h+9+7*loop,-1,-1,tall*1.04,.88*wood+.7*temple+.64*ice);
      tendrils(-7,h+4+6*loop,1,-1,tall*.83,.8*wood+.65*temple);
      pass(coast,()=>siphon(-6,h+12,.64*tall,1,-1,15));
      for(const side of [1,-1]){
        g.save();g.translate(side>0?-8:w+8,h+11+side*loop*10);g.scale(side,-1);
        pass(.91-.48*light-.17*ice,()=>g.drawImage(briar,0,0,127,133));

        if(ice>0)pass(ice,()=>{
          for(let j=0;j<28;j++){
            const x=j*2,y=rand(19*j)*14;
            const tip=20+rand(49*j+3)*55*(1-j/28);
            shape('#070707',x-3,-2,x+2,-2,x+7,tip+y);
            line(white(.49),.27,x+2,1,x+7,tip+y);
          }
        });
        g.restore();
      }
    }

    // Live title, using the same body, surf, beacon, and breathing kelp as the climb.
    function cover(){
      const phone=canvas.clientWidth?innerWidth/innerHeight<1.1:w/h<1.25;
      const scale=min(h/263,w/226),off=phone?.52:.384;
      X=w*(phone?.253:.216);Y=h*.709;sea=Y+.066*h;
      landscape();
      const mx=w*(off-.082),my=h*.36,r=min(w*.162,h*.146);
      halo(mx,my,r*2.36,.95);oval('#ededed',mx,my,r);
      for(let i=0;i<14;i++){
        const y=my+r*(rand(37*i)-.5);
        line(ink(.029),rand(13*i)*2,mx-r*.7,y,mx+r*.63,y+.4);
      }
      mistBank(h*.42,106,.87,t*3.83);
      beacon(w*off,h*.155,scale,.99,1);
      mistBank(h*.67,155,.84,-6*t);
      mistBank(h*.59,66,.82,t*7);
      for(let j=0;j<18;j++){
        const v=rand(j+309),d=(.39+.61*v);
        const x=wrap(t*5*d+rand(864*j)*w,w),y=h*(.19+.21*v)+sin(j+t*.57)*6;
        bird(x,y,.37+v*1.19,t*4.1+j,ink(.32+.56*rand(j)));
      }
      ocean();
      // The traveller looks over an eroding cliff, lit by the moving beam.
      const edge=X+12;
      shape('#050505',-1,Y-3,X-24,Y+1,X-11,Y-2,X+1,Y,edge,Y,edge+3,Y+4,edge-5,Y+9,edge+2,Y+19,
        edge-8,Y+22,edge-11,Y+34,edge+5,Y+44,edge+23,Y+55,edge+43,h,-1,h);
      for(let j=0;j<98;j++){
        const y=Y+2+rand(j*7)*36,x=X+7-rand(j*41)*36;
        line(white(.05+.12*rand(j)),.12+.46*rand(j*93),x,y,x+rand(j*17)*4,y-1);
      }
      for(let i=0;i<38;i++){
        const x=rand(i)*max(X-9,0);
        line(black,.4+rand(i)*.7,x,Y+2,x-2+1.4*sin(1.75*t+.14*i),Y-rand(i*78+1)*7);
      }
      pass(1,()=>{
        g.translate(X,Y);g.scale(1.21,1.21);g.translate(-X,-Y);
        traveller();
      });
      tendrils(-14,-8,1,1,min(h*.48,w*.46),.96);
      tendrils(-18,h+14,1,-1,min(h*.43,w*.4),.98);
      if(phone)pass(.97,()=>siphon(w+6,-15,min(98,h*.4),-1,1,31));
      else{
        tendrils(w*.706,-44,-1,1,min(w*.31,h*.5),.62);
        rect(gradient(w*.42,0,w*.81,0,ink(0),ink(.74),ink(.985)),0,0,w,h);
      }
    }
    return state=>{
      s=state;p=s.p;t=s.time;
      chapter=s.env.chapter??s.st;
      ether=offset(chapter,0,.86);
      rim=offset(chapter,.06,.94);
      engraving=offset(chapter,.21,1);
      crossing=s.env.mist??sin(chapter*PI)**2;

      resize();
      X=w*(.32+.038*ease(0,5,s.stride??6));Y=h*.585;
      // Camera follows the traveller. Sea level is 22 units below world step zero.
      const cameraY=Y+p*rise;
      sea=cameraY+22;
      g.setTransform(unit,0,0,unit,0,0);g.lineJoin='round';g.lineCap='round';
      g.save();
      if(s.intro!==undefined&&!reduced){
        const zoom=1+1.27*(1-ease(.48,.99,s.intro));
        g.translate(X,Y);g.scale(zoom,zoom);g.translate(-X,-Y);
      }
      if(!reduced&&s.shake>0){
        g.translate(sin(t*122)*s.shake,cos(t*168)*s.shake);
        g.translate(w*.5,h*.5);g.scale(1.017,1.017);g.translate(-w*.5,-h*.5);
      }
      if(s.menu){cover()}else{
      distanceLayer();
      tower();
      hunter();
      stairs();
      ocean();
      if(crossing>0)mistBank(h*(.74-.27*(chapter-floor(chapter))),h*.27,.21*crossing,-7*t-p);
      air();objects();wakeOfLight();traveller();
      margins();
      }
      g.restore();
      g.setTransform(1,0,0,1,0,0);
      g.drawImage(mask,0,0);
    };
  };
})();
