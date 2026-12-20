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
    dots.data[i+3]=rand(63*i)*13;
  }
  gp.putImageData(dots,0,0);
  // The two engraved panoramas have no fixed waterline. The tide remains a
  // separately simulated layer at the foot of the tower.
  const harbour=new Image(), fringe=new Image();

  fringe.src='littoral.webp';
  const ready=img=>img && img.complete!==false && img.width>0 && img.height>0;
  let lostHarbour=false;
  harbour.onerror=()=>{lostHarbour=true};
  harbour.src='soundings.webp';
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
    const outlooks=new Map();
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
      const density=min(window.devicePixelRatio||1,2.6,sqrt(2080000/(cw*ch)));
      const a=Math.round(cw*density),b=Math.round(ch*density);
      if(a===canvas.width&&b===canvas.height&&unit)return;
      canvas.width=a;canvas.height=b;
      unit=min(a/166,b/270);
      w=a/unit;h=b/unit;
      outlooks.clear();reveal=null;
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
      });
    }
    // The camera, collisions and palette use different clocks. All palette
    // channels are continuous across a landing, even when motion is paused.
    let chapter=0, ether=0, engraving=0, rim=0, crossing=0, reveal=null;
    let arrivalSky=null,arrivalFringe=null,arrivalHarbour=null;
    function loaded(available,at){
      if(!available)return null;
      if(at!==null)return at;
      return coldStart?-2:t;
    }
    let coldStart=true;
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
    function scenery(k){
      const special=(k===0||k===3)&&ready(harbour);
      const src=special?harbour:sky;
      if(!src||(!special&&(k===0||k===3)&&!lostHarbour))return null;
      const key=k+(special?6:0);
      if(outlooks.has(key))return outlooks.get(key);
      const strip=[2,0,1,1,2,2][k];
      const sh=special?src.height/2-8:410;
      const sy=special?(k===0?4:src.height/2+4):strip*418+4;
      // Drift across the outside of the etchings in portrait; avoid stretching
      // the whole panorama into a narrow phone viewport.
      const sw=min(src.width-8,sh*w/h*mix(1.53,1.08,ease(.5,2.1,w/h)));
      const left=4+(src.width-8-sw)*[.768,.929,.91,.585,.109,.519][k];
      const a=Math.ceil((w+14)*unit),b=Math.ceil((h+52)*unit);
      const sheet=paper(a,b),ctx=sheet.getContext('2d',{alpha:false});
      ctx.imageSmoothingQuality='high';
      ctx.fillStyle='#111';ctx.fillRect(0,0,a,b);
      ctx.globalAlpha=[.76,.86,.61,.61,.89,.84][k];
      ctx.drawImage(src,left,sy,sw,sh,0,0,a,b);
      ctx.globalAlpha=1;
      const dim=ctx.createLinearGradient(0,0,0,b);
      [.69,.135,.07,.48,.97].forEach((v,j)=>dim.addColorStop(j/4,ink(v)));
      ctx.fillStyle=dim;ctx.fillRect(0,0,a,b);
      if(outlooks.size>=2)outlooks.delete(outlooks.keys().next().value);
      outlooks.set(key,sheet);
      return sheet;
    }
    function landscape(){
      // A band of fog descends through the scene, uncovering the next sky
      // first at the spires, then at the walker's feet. No fade to black.
      const k=floor(ether),u=ether-k;
      const dx=-7+sin(t*.038)*3,dy=-26+19*cos(.009*p);
      const a=scenery(k), b=u>0?scenery(k+1):null;
      const show=i=>!lostHarbour&&(i===0||i===3)?arrivalHarbour:arrivalSky;
      const fade=i=>show(i)===null?0:ease(0,1.35,t-show(i));
      const baseAlpha=fade(k);
      if(!a||baseAlpha<1)rect(gradient(0,0,0,h,'#191919','#aaa','#090909'),-5,-5,w+10,h+10);
      if(a)pass(baseAlpha,()=>g.drawImage(a,dx,dy,a.width/unit,a.height/unit));
      if(!b)return;
      if(!reveal||reveal.width!==b.width||reveal.height!==b.height){
        reveal=paper(b.width,b.height);
      }
      const ctx=reveal.getContext('2d'),r=reveal.height;
      ctx.globalCompositeOperation='copy';ctx.drawImage(b,0,0);
      ctx.globalCompositeOperation='destination-in';
      const center=mix(-.48,1.48,u);
      const edge=ctx.createLinearGradient(0,r*(center-.47),0,r*(center+.47));
      edge.addColorStop(0,'#fff');edge.addColorStop(.18,white(.93));
      edge.addColorStop(.79,white(.115));edge.addColorStop(1,white(0));
      ctx.fillStyle=edge;ctx.fillRect(0,0,reveal.width,r);
      pass(fade(k+1),()=>g.drawImage(reveal,dx,dy,reveal.width/unit,r/unit));
      mistBank(dy+center*r/unit,.61*h,.44*crossing,4*t+p*.69);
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
    // Corner growth sits on separate depth planes. The etched coast slowly
    // sinks out of sight while the roots and later the bell frame pass by.
    function margins(){
      const coast=weight(0,rim),wood=weight(1,rim),temple=weight(2,rim);
      const storm=weight(3,rim),ice=weight(4,rim),light=weight(5,rim);
      const loop=sin(p*.031),fg=arrivalFringe===null?0:ease(0,1.6,t-arrivalFringe);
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
      if(fg>0){
        // Bright siphons on the sheltered side of the coast.
        pass(fg*coast,()=>{
          const len=tall*.94;
          g.translate(-len*.13,21+.54*loop+24*(1-coast));
          g.drawImage(fringe,9,10,696,1014,0,0,len*.674,len);
        });
      }
      g.restore();
      if(fg>0){
        const branch=(x,y,len,opacity,flipX,flipY)=>{
          pass(fg*opacity,()=>{
            g.translate(x,y);g.scale(flipX,flipY);
            g.drawImage(fringe,769,9,757,1015,-len*.75,0,len*.75,len);
          });
        };
        branch(w+12,-10-23*(1-wood)+6*loop,tall*1.12,wood+temple*.6+ice*.72,1,1);
        branch(-7,-6-21*(1-wood)-8*loop,tall*.88,.44*wood+.26*coast,-1,1);
        branch(w+5,h+9+7*loop,tall*1.04,.88*wood+.7*temple+.64*ice,1,-1);
        branch(-7,h+4+6*loop,tall*.83,.8*wood+.65*temple,-1,-1);
      }
      for(const side of [1,-1]){
        g.save();g.translate(side>0?-8:w+8,h+11+side*loop*10);g.scale(side,-1);
        pass(.91-.48*light-.17*ice,()=>g.drawImage(briar,0,0,127,133));
        if(fg>0&&side===1)pass(.95*fg*coast,()=>{
          const len=tall*.77;
          g.drawImage(fringe,9,10,696,1014,-23,-4,len*.69,len);
        });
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

    return state=>{
      s=state;p=s.p;t=s.time;
      chapter=s.env.chapter??s.st;
      ether=offset(chapter,0,.86);
      rim=offset(chapter,.06,.94);
      engraving=offset(chapter,.21,1);
      crossing=s.env.mist??sin(chapter*PI)**2;
      arrivalSky=loaded(!!sky,arrivalSky);
      arrivalHarbour=loaded(ready(harbour),arrivalHarbour);
      arrivalFringe=loaded(ready(fringe),arrivalFringe);
      coldStart=false;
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
      landscape();
      skyDetails();
      tower();
      hunter();
      stairs();
      ocean();
      if(crossing>0)mistBank(h*(.74-.27*(chapter-floor(chapter))),h*.27,.21*crossing,-7*t-p);
      air();objects();traveller();
      margins();
      g.restore();
      g.setTransform(1,0,0,1,0,0);
      g.drawImage(mask,0,0);
    };
  };
})();
