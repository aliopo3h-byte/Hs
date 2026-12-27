'use strict';
const marshGL={
 flat:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 vertex:`
 attribute vec3 dye;attribute vec2 part;
 uniform float time,wind;
 varying vec2 tex,kind;varying vec3 P,albedo,local;
 void main(){
  local=position;tex=uv;kind=part;albedo=dye;
  P=(modelMatrix*vec4(position,1.)).xyz;
  if(part.x==6.||part.x==7.)P.x+=wind*(1.-uv.y)*(1.-uv.y)*(.049+.027*sin(P.z+time*1.9))*sin(P.z+P.x*.24+time*1.18);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
 lighting:`
 uniform sampler2D detailMap,environment;
 uniform vec3 weatherTone;uniform vec4 skyMix;
 uniform float time,day,travel,rain,haunt,storminess;
 uniform vec3 lamp[4],powerRGB[4],craft;
 const float PI=3.141592654;
 float sq(float x){return x*x;}
 float sat(float x){return clamp(x,0.,1.);}
 float hash(vec2 p){vec3 k=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));k+=dot(k,k.yzx+19.19);return fract((k.x+k.y)*k.z);}
 vec3 fogColor(){return weatherTone*(1.-.39*storminess);}
 vec3 fog(vec3 col,float depth){
  return mix(col,fogColor(),1.-exp(-sq(max(0.,depth-6.)*(.014+.006*storminess))));
 }
 vec3 skyProbe(vec3 dir,float rough){
  vec2 at=vec2(.5+atan(dir.x,-dir.z)/6.283185,.5-asin(clamp(dir.y,-1.,1.))/PI);
  vec3 e=textureLod(environment,at,rough*5.).rgb;
  return (e*e*1.09+vec3(.091,.153,.17)*(.6+.4*dir.y))*(vec3(.018,.044,.084)+day+vec3(.54,.063,.0)*skyMix.y);
 }
 vec3 microfacet(vec3 n,vec3 v,vec3 l,vec3 base,float rough,float metal){
  vec3 h=normalize(v+l);float nv=max(.02,dot(n,v)),nl=sat(dot(n,l)),nh=sat(dot(n,h)),vh=sat(dot(v,h));
  float a2=sq(sq(rough)),D=a2/(PI*sq(1.+nh*nh*(a2-1.))+.00001),k=sq(rough+1.)*.125;
  vec3 f0=mix(vec3(.04),base,metal),F=f0+(1.-f0)*pow(1.-vh,5.);
  return nl*((1.-F)*base*(1.-metal)/PI+F*D/(4.*mix(nv,1.,k)*mix(nl,1.,k)));
 }
 vec3 lit(vec3 p,vec3 n,vec3 v,vec3 base,float rough,float metal){
  vec3 r=reflect(-v,n);float rim=pow(1.-sat(dot(n,v)),5.);
  vec3 env=skyProbe(r,rough);
  vec3 outRGB=base*(vec3(.089,.154,.255)+.49*day+skyProbe(n,.92)*.31)*(.67+.27*n.y)
    +env*mix(mix(vec3(.04),base,metal),vec3(1.),rim)*(1.-rough*.73);
  outRGB+=microfacet(n,v,normalize(vec3(.34,.67,-.72)),base,rough,metal)*mix(vec3(.55,.76,1.14),vec3(2.32,2.28,2.16),day);
  for(int j=0;j<4;j++){
   vec3 L=lamp[j]-p;
   outRGB+=powerRGB[j]*microfacet(n,v,normalize(L),base,rough,metal)/(1.+dot(L,L));
  }
  return outRGB;
 }`,
 plantVS:`
 varying vec2 uv1;varying vec3 P;
 void main(){uv1=uv;P=position;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}
 `,
 plantFS:`
 varying vec2 uv1;varying vec3 P;
 uniform sampler2D foliage;
 void main(){
   vec4 leaf=texture2D(foliage,uv1);
   if(leaf.a<.34)discard;
   vec3 dye=leaf.rgb*leaf.rgb;
   float x=skyMix.y,y=skyMix.z,z=skyMix.w;
   vec3 col=dye*(skyMix.x*vec3(.98,.93,.8)+x*vec3(1.08,.42,.17)+y*vec3(.025,.075,.212)+z*vec3(.41,.32,.49));
   col+=vec3(.002,.007,.017)*(y+.28*z);
   col*=.72+.33*smoothstep(.02,1.2,P.y);
   col*=1.-.29*storminess;
   float mist=.74*smoothstep(6.,110.,-P.z)+.26*smoothstep(80.,101.,-P.z);
   gl_FragColor=vec4(mix(col,fogColor(),mist),1.);
 }`,
 sky:`
 varying vec2 v;
 uniform sampler2D cloudy,duskSky,darkSky,dawnSky,disc,moonTex;
 uniform vec4 celestial;uniform vec3 weatherTone;uniform vec4 framing,skyMix;uniform float storminess;
 void main(){
  vec2 q=vec2(v.x,1.+(1.-v.y-framing.x)/celestial.w);
  vec2 at=vec2(.5+(v.x-.5)*framing.y,min(1.,q.y));
  vec3 c=texture2D(cloudy,at).rgb*skyMix.x+texture2D(duskSky,at).rgb*skyMix.y+
    texture2D(darkSky,at).rgb*skyMix.z+texture2D(dawnSky,at).rgb*skyMix.w;
  float night=skyMix.z;
  c=pow(c,vec3(2.48+.28*night))*(.96-.32*night)+c*.014;
  vec2 m=(q-vec2(framing.z,framing.w))*vec2(celestial.z,1.);
  vec4 sun=texture2D(disc,clamp(.5+m/.86,0.,1.));
  c+=celestial.x*(sun.rgb*sun.a*vec3(1.65,1.28,.95)+vec3(2.1,1.27,.52)*(1.-smoothstep(.041,.045,length(m)/(1.+.57*skyMix.y))));
  vec2 p=(q-vec2(.673,.468))*vec2(celestial.z,1.);
  vec4 moon=texture2D(moonTex,clamp(.5+p/.737,0.,1.));
  c+=moon.rgb*moon.a*celestial.y*(.58+1.1*exp(-48.*dot(p,p)))*(1.-smoothstep(.08,.34,length(p)));
  c=mix(c,weatherTone,smoothstep(.976,1.075,q.y));
  c=mix(c,c*vec3(.34,.43,.52)+vec3(.008,.015,.023),storminess);
  gl_FragColor=vec4(c,1.);
 }`,
 surface:`
 varying vec2 tex,kind;varying vec3 P,albedo,local;
 uniform vec3 lacquer;uniform float boatLayer,flash;
 uniform sampler2D fronds,reedMat;
 // Trace the eye ray in unit room space. Each prop is evaluated on an
 // interior depth slice, clipped by the same first wall intersection.
 vec3 inside(vec2 st,vec3 ray,float seed){
  vec2 origin=vec2(st.x,1.-st.y);
  bool shop=seed>5.5;
  if(seed>10.5){
   float h=fract(22.*st.y);
   return mix(vec3(.03,.047,.073),vec3(.18,.226,.24),h*.77+day*.32);
  }
  vec2 d=ray.xy/max(.1,abs(ray.z))*vec2(.77,.88);
  vec2 farT=(step(vec2(0.),d)-origin)/(d+vec2(.00001));
  float t=clamp(min(farT.x,farT.y),0.,1.);
  vec2 room=origin+d*t;
  float litRoom=(seed==3.||seed==5.)?.045:1.;
  vec3 tint=mod(seed,3.)<.5?vec3(.31,.85,1.):vec3(1.,.44,.109);
  vec3 col=tint*(.19+.56*room.y)*(.32+.68*t);
  if(t<.999)col*=.36+.45*abs(sin((t+room.y)*6.));
  if(room.y>.96)col+=tint*1.3;
  if(shop&&t>.66){
   vec2 shelf=origin+d*.66;
   vec2 q=fract(shelf*vec2(8.,5.));float key=hash(floor(shelf*vec2(8.,5.))+seed);
   if(q.y<.11)col=vec3(.055,.022,.012);
   else if(q.x>.18&&q.x<.84&&q.y<.4+key*.51)col=vec3(.86-key*.58,.15+key*.36,.08+key*.34)*(.8+q.x*.4);
  }
  if((seed==2.||seed==7.)&&t>.26){
   vec2 p=origin+d*.26-vec2(.46+.045*sin(time*.73),.62);
   if(length(p*vec2(.91,1.1))<.092||(p.y<-.08&&abs(p.x)<.144+.046*p.y))col*=.048;
  }
  if((seed==1.||seed==9.)&&t>.11){
   vec2 a=origin+d*.11;
   if(abs(a.x-.5)>.19+.14*(1.-a.y)+.02*sin(a.y*6.+time))col=vec3(.49,.10,.062)*(.63+.27*cos(a.x*68.));
  }
  return col*litRoom*2.1;
 }
 void main(){
  float m=floor(kind.x+.5);vec3 V=normalize(cameraPosition-P);
  vec3 dx=dFdx(P),dy=dFdy(P),N=normalize(cross(dx,dy));
  if(dot(V,N)<0.)N=-N;
  vec3 base=albedo;float r=.62,metal=.03;vec3 emission=vec3(0.);
  vec3 relative=boatLayer>.5?local:vec3(P.xy,P.z-travel);
  vec2 uv0=(abs(N.y)>.6?relative.xz:vec2(relative.x+relative.z,relative.y));
  float dist=length(cameraPosition-P),fade=1.-smoothstep(9.,46.,dist);
  vec4 grain=texture2D(detailMap,uv0*vec2(1.6,.32));
  if(m==6.||m==7.){
   vec4 a=m==7.?texture2D(fronds,tex):texture2D(reedMat,tex);
   if(m==6.)a.a*=smoothstep(0.,.215,min(tex.x,1.-tex.x));
   if(a.a<.41)discard;
   base=pow(a.rgb,vec3(1.82))*mix(vec3(.58,.79,.91),vec3(1.26),day);
   r=.93;
  }else if(m==8.||m==0.||m==1.){
   r=m==8.?.85:m==1.?.38:.55;
   float bands=.5+.5*cos((uv0.x+(grain.b-.5)*.036)*136.);
   base*=.72+.53*grain.b+.18*(bands-.5)*fade;
   if(m==8.)base=mix(base,vec3(.27,.17,.10),.52*(1.-smoothstep(0.,.91,P.y+grain.b*.29)));
   N=normalize(N+vec3(grain.r-.5,grain.g-.5,grain.r-.5)*(m==8.?.185:.073)*fade);
   if(m==1.){base*=lacquer;metal=.48;}
  }else if(m==15.){
   if(P.y<.0015)discard;
   float dry=smoothstep(.01,.23,P.y);
   vec4 soil=texture2D(detailMap,relative.xz*1.354);
   base*=(.61+.75*soil.b)*(.38+.62*dry);
   r=mix(.23,.89,dry);
   N=normalize(N+vec3(soil.r-.5,0.,soil.g-.5)*.21*fade);
  }else if(m>=10.){
   // Anisotropic wood fibre along the keel, not the projected screen.
   vec2 plank=m==10.?vec2(local.y-.16*pow(abs(local.z/2.945),4.),local.z):local.xz;
   if(m==13.&&local.y>.28)plank=local.zx;
   vec3 grainLong=texture2D(detailMap,plank*vec2(1.36,.082)).rgb;
   float fibre=.5+.5*sin((plank.x+.038*grainLong.b)*341.);
   float layer=fract((plank.x+.003*grainLong.r)*10.);
   float seam=smoothstep(.018,.069,min(layer,1.-layer));
   base*=.51+.68*grainLong.b+.21*fibre;
   r=.67-.15*grainLong.b;
   if(m==10.){
    float tar=1.-smoothstep(.135,.224,plank.x+grainLong.x*.033);
    base=mix(base*mix(vec3(1.),lacquer*1.47,.69),vec3(.018,.012,.009),tar)*(.56+.44*seam);
    r=mix(.49,.275,tar);
   }else if(m==12.){
    base=mix(base,base*lacquer*1.59,.77);
    r=.39;
   }
   N=normalize(N+vec3(grainLong.x-.5,grainLong.y-.5,grainLong.z-.5)*.13*fade);
  }else if(m==2.){metal=.79;r=.27;}
  else if(m==3.){emission=base*.68;r=.04;metal=.09;}
  else if(m==5.){
   vec2 f=vec2(local.x+local.y,local.x-local.y)*29.;
   base*=.19+.81*smoothstep(.08,.36,min(fract(f.x),fract(f.y)));r=.88;
  }else if(m==9.){
   r=.04;base=vec3(.022,.047,.083);
   vec3 ray=abs(N.z)>.7?-V:-V.zyx;
   emission=inside(tex,ray,floor(kind.y+.5))*(.35-.21*day)*smoothstep(0.,.21,abs(dot(N,V)));
  }
  vec3 col=lit(P,N,V,base,r,metal)+emission;
  if(m==15.)col*=skyMix.x+skyMix.y*vec3(1.,.41,.14)+skyMix.z*vec3(.048,.117,.198)+skyMix.w*vec3(.57,.48,.46);
  if(m==0.||m==8.)col*=mix(vec3(1.),vec3(.48,.82,.89),haunt*.63);
  if(m==3.)col*=1.+.051*sin(time*7.7+P.x*3.)+.027*cos(time*11.34+P.y);
  if(m==6.||m==7.)col*=.52+day*.48;
  if(m==8.)col*=.55+.39*day;
  if(boatLayer>.5){
   vec3 toBow=craft+vec3(0.,.92,-2.03)-P;
   col+=base*vec3(.87,.38,.083)/(.81+dot(toBow,toBow));
   col+=base*vec3(.092,.051,.027);
   col+=vec3(flash,0.,0.);
  }
  if(m==1.||m==9.||m==2.||m==12.){
   vec3 coat=N;
   if(N.y>.63&&m!=9.){
    vec2 q=uv0*54.;vec2 dr=fract(q)-.5;float rnd=hash(floor(q));
    float bead=step(.57,rnd)*(1.-smoothstep(.086,.18,length(dr)));
    coat=normalize(N+vec3(dr.x,0.,dr.y)*bead*4.);
    col+=vec3(.54,.76,.97)*bead*rain;
   }
   vec3 R=reflect(-V,coat);float F=.067+.78*pow(1.-sat(dot(V,coat)),5.);
   col+=skyProbe(R,.047)*F;
   for(int i=0;i<4;i++){
    vec3 l=lamp[i]-P;
    vec3 delta=normalize(l)-R;
    float bar=exp(-dot(delta*vec3(22.,42.,5.),delta*vec3(22.,42.,5.)));
    col+=powerRGB[i]*(bar*.87+.16*pow(sat(dot(normalize(l+vec3(0.,.53,.77)),R)),90.))/(1.+dot(l,l));
   }
  }
  if(any(isnan(col))||any(isinf(col)))col=base;
  gl_FragColor=vec4(clamp(fog(col,dist),0.,12.),1.-boatLayer);
 }`,
 aura:`
 varying vec2 tex,kind;varying vec3 albedo,P;
 uniform float day,time;
 void main(){
  vec2 q=tex*2.-1.;float a;
  if(kind.x>1.5){
   float chord=sqrt(max(0.,1.-q.x*q.x));
   float radial=chord*chord*chord;
   float dust=.88+.08*sin(P.y*11.+time*1.1)+.04*sin(P.x*16.+time*2.);
   a=.18*radial*dust*pow(max(0.,1.-tex.y),1.1);
  }
  else a=exp(-dot(q,q)*(kind.x>.5?3.8:5.8))*(kind.x>.5?.118:.64);
  a*=.93+.07*sin(time*3.+P.z);
  gl_FragColor=vec4(albedo*a*(1.-.93*day)*(1.-smoothstep(19.,61.,-P.z)),1.);
 }`,
 water:`
 uniform sampler2D lakeMirror;
 uniform vec2 dims;
 uniform float boostPower,airborne;
 uniform vec4 wake,oxen[4];
 varying vec3 P;
 void main(){
  vec3 V=normalize(cameraPosition-P);float dist=length(P-cameraPosition);
  vec2 st=gl_FragCoord.xy/dims,uv=P.xz-vec2(0.,travel);
  float k=1.-smoothstep(9.,68.,dist);
  vec4 a=texture2D(detailMap,uv*vec2(.121,.57)+time*vec2(.013,.045));
  vec4 b=texture2D(detailMap,uv*vec2(.051,.38)-time*vec2(.019,.04));
  vec2 d=(a.xy+b.xy-1.)*vec2(.21,.35)*k*(.93+.73*storminess);
  // Expanding rain impacts, hashed per tile, in water coordinates.
  vec2 p=uv*1.37;float id=hash(floor(p));
  vec2 drop=fract(p)-.18-.64*vec2(id,hash(floor(p)+31.));
  float q=fract(time*1.96+id*27.13),wave=length(drop)-.204*q;
  float ring=(1.-smoothstep(.002,.017,abs(wave)))*(1.-q)*k*rain;
  d+=drop*ring*1.79;
  float slick=smoothstep(.38,.64,b.b*.74+a.b*.26);
  d*=1.-.79*slick;
  vec3 n=normalize(vec3(d.x,1.,d.y)),base=mix(vec3(.007,.059,.072),vec3(.018,.137,.122),a.b);
  vec3 light=lit(P,n,V,base,.55,0.);
  float fresnel=pow(1.-sat(dot(V,n)),3.);
  vec2 offset=(d*vec2(.078,.21)+vec2(.006,.023)*(a.b-b.b))*k;
  vec2 at=vec2(st.x,1.-st.y)+offset;
  float spread=(1.-slick)*(.002+.026*k);
  vec3 reflected=texture2D(lakeMirror,at).rgb*.28;
  for(int i=1;i<=3;i++){
   vec2 o=vec2(.073*float(i),float(i))*spread;
   reflected+=(texture2D(lakeMirror,at+o).rgb+texture2D(lakeMirror,at-o).rgb)*.12;
  }
  light*=skyMix.x*vec3(.56,.88,.96)+skyMix.y*vec3(.95,.44,.36)+skyMix.z*vec3(.119,.23,.37)+skyMix.w*vec3(.57,.53,.76);
  vec3 col=mix(light,reflected,(.18+.51*fresnel+.11*slick+.084*(1.-day)));
  // Transform water samples into hull coordinates for the bow wave and
  // blade ripples. Speed increases foam intensity without widening the hull.
  vec2 delta=P.xz-craft.xz;
  vec2 localP=mat2(wake.x,wake.y,-wake.y,wake.x)*delta/wake.z;
  float along=localP.y+2.25;
  float width=.08+.23*along+.18*sin(clamp(along,0.,4.)*.82);
  float trail=abs(localP.x)-width+.118*(a.b+b.b-1.);
  float foam=exp(-abs(trail)*12.)*smoothstep(0.,1.3,along)*(1.-smoothstep(2.,7.2,along));
  float stroke=length(localP-vec2(.95+.11*cos(wake.w),-.19+.97*sin(wake.w)));
  float paddleWave=exp(-stroke*4.)*(.45+.55*cos(stroke*42.-time*12.))*(1.-smoothstep(.0,.72,cos(wake.w)));
  col+=vec3(.34,.68,.74)*(foam*(.39+boostPower)*a.a+paddleWave)*(1.-airborne);
  col+=ring*vec3(.2,.36,.42);
  for(int i=0;i<4;i++){
   vec4 bull=oxen[i];
   if(bull.z>0.){
    vec2 rel=(P.xz-bull.xy)*bull.z;
    rel.x*=sign(bull.w);
    float surface=length((rel+vec2(.36,.21))*vec2(.81,1.61));
    float jaw=length((rel-vec2(.63,.44))*vec2(1.93,2.12));
    float distanceToHide=min(surface-.89,jaw-.57);
    float ridge=distanceToHide+.048*sin(P.x*5.+time*2.)+.08*(b.b-.44);
    col*=mix(.38,1.,smoothstep(-.24,.18,ridge));
    float foamLine=max(0.,cos(27.*ridge-time*3.45));
    col+=vec3(.71,.8,.76)*exp(-5.*abs(ridge))*(.16+.84*foamLine)*a.a*abs(bull.w);
   }
  }
  col*=mix(vec3(1.),vec3(.55,.94,.85),haunt);

  col+=vec3(.002,.058,.092)*exp(-dot(delta*vec2(1.38,.51),delta*vec2(1.38,.51)))*(.74+boostPower);
  float spark=pow(sat(a.g+b.r-.78),8.)*k;
  col+=vec3(.18,.27,.33)*spark*(.22+.78*day);
  gl_FragColor=vec4(mix(col,fogColor(),smoothstep(58.,118.,dist)),1.);
 }`,
 shadow:`
 varying vec2 v;uniform float airborne;
 void main(){
  vec2 p=abs(v*2.-1.);float width=1.-p.y*p.y;
  float a=(1.-smoothstep(.07,.71,p.x/width))*(1.-smoothstep(.68,.96,p.y));
  float tip=exp(-90.*dot(p-vec2(.24,.44),p-vec2(.24,.44)));
  gl_FragColor=vec4(.001,.004,.009,(a*.69+tip*.24)*(1.-airborne*.58));
 }`
};
marshGL.drops=`
 attribute vec3 seed;varying vec2 v;varying float alpha;
 uniform float time,rain,travel,wind;
 void main(){
  v=uv;float l=mix(.046,.155,seed.z),speed=9.6+4.8*seed.x;
  float y=mod(seed.y*14.-time*speed,14.);
  float z=-mod(seed.z*38.-travel,38.);
  vec3 p=vec3((seed.x-.5)*38.+y*.059,y,z);
  p+=vec3(position.x*.016+position.y*l*.059,position.y*l,0.);
  float d=distance(cameraPosition,p);
  alpha=rain*wind*.83*smoothstep(3.18,4.2,d)*(1.-smoothstep(16.,37.,d));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
marshGL.rainFrag=`
 varying vec2 v;varying float alpha;
 void main(){
  if(alpha<=.001)discard;
  float f=(1.-abs(v.x*2.-1.))*(1.-abs(v.y*2.-1.));
  gl_FragColor=vec4(.61,.84,1.,f*alpha);
 }`;
marshGL.foam=`
 attribute vec3 seed;varying vec2 v;varying float alpha;
 uniform float time,boostPower,airborne;
 void main(){
  float t=fract(seed.z+time*(1.24+seed.y*.69+boostPower*.41));
  v=uv;float s=sign(seed.x-.5);
  vec3 p=vec3(s*(.52+t*(.38+seed.y*.65)),.035+(1.-t)*t*(.17+abs(seed.x-.5)*1.91),-.42+seed.y*2.8+t*2.48);
  p+=position*(.018+t*.052+boostPower*.031);
  alpha=(1.-t)*(.32+boostPower*.65)*(1.-airborne);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`;
marshGL.plume=`
 varying vec2 v;uniform float time,boostPower;
 void main(){
  vec2 p=v*2.-1.;float a=abs(p.x+sin(time*21.+v.y*13.)*.13*v.y);
  float q=smoothstep(0.,1.,1.-a-v.y*.61);
  float heat=q*(1.-v.y)*boostPower;
  gl_FragColor=vec4(vec3(.03,.59,1.8)*heat*2.6+vec3(4.2)*pow(heat,2.),1.);
 }`;
marshGL.threshold=`
 varying vec2 v;uniform sampler2D frame;uniform vec2 dims;
 void main(){
  vec3 c=vec3(0.);
  for(int j=0;j<4;j++){
   vec2 off=vec2(j%2,j/2)*2.-1.;
   vec3 s=texture2D(frame,v+off/dims).rgb;
   if(any(isnan(s))||any(isinf(s)))s=vec3(0.);
   s=clamp(s,0.,12.);float peak=max(max(s.r,s.g),s.b);
   c+=s*.25*smoothstep(1.25,2.7,peak);
  }
  gl_FragColor=vec4(c,1.);
 }`;
marshGL.blur=`
 uniform sampler2D hot;uniform vec2 stepUV;varying vec2 v;
 void main(){
  vec3 c=texture2D(hot,v).rgb*.227;
  for(int i=0;i<2;i++){
   vec2 q=stepUV*(i==0?1.3846:3.2308);
   c+=(texture2D(hot,v-q).rgb+texture2D(hot,v+q).rgb)*(i==0?.3162:.0703);
  }
  gl_FragColor=vec4(c,1.);
 }`;
marshGL.output=`
 uniform sampler2D frame,depth,hot;uniform mat4 previous,invVP;
 uniform float shutter,deltaZ,day;varying vec2 v;
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){
  vec4 px=texture2D(frame,v);vec3 col=px.rgb;
  float z=texture2D(depth,v).r;
  if(shutter>0.&&px.a>.97&&z<.99998){
   vec4 pos=invVP*vec4(vec3(v,z)*2.-1.,1.);
   pos/=pos.w;pos.z-=deltaZ;
   vec4 prior=previous*pos;
   vec2 velocity=(v-(prior.xy/prior.w*.5+.5))*shutter;
   velocity*=min(1.,.029/max(length(velocity),.0001));
   float w=1.;
   for(int i=1;i<=6;i++){
    vec2 at=v-velocity*(float(i)/6.);
    vec4 other=texture2D(frame,at);
    float a=step(.97,other.a)*(1.-smoothstep(.001,.006,abs(texture2D(depth,at).r-z)));
    col+=other.rgb*a;w+=a;
   }
   col/=w;
  }
  col+=texture2D(hot,v).rgb*.207;
  float vignette=1.-.43*dot(v-.5,v-.5);
  col=aces(col*(1.04-day*.25)*vignette);
  float luma=dot(col,vec3(.2126,.7152,.0722));
  col=clamp(mix(vec3(luma),col,1.066+.055*day)*1.044-.008*day,0.,1.);
  gl_FragColor=vec4(pow(col,vec3(.454545)),1.);
 }`;
