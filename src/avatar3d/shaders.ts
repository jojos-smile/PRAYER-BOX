/** Programmes de rendu (WebGL 2). Éclairage calculé en couleurs linéaires, puis courbe douce et gamma. */
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;

const LIGHTS = `
uniform vec3 uEye;
uniform sampler2D uShadow;
uniform mat4 uLight;
uniform float uShadowOn;
const vec3 KEY = vec3(.482,.536,.693);
const vec3 KEY_C = vec3(1.50,1.40,1.27);
const vec3 FILL = vec3(-.78,.16,.60);
const vec3 FILL_C = vec3(.24,.27,.33);
const vec3 RIM = vec3(-.55,.42,-.72);
const vec3 RIM_C = vec3(1.0,.95,.88);
vec3 ambient(vec3 n){ return mix(vec3(.17,.145,.12), vec3(.33,.34,.36), n.y*.5+.5) + .06*max(n.z,0.); }
float unpackD(vec4 c){ return dot(c, vec4(1., 1./255., 1./65025., 1./16581375.)); }
float shadow(vec3 p, vec3 n){
  if(uShadowOn < .5) return 1.;
  vec4 q = uLight * vec4(p + n*.025, 1.);
  vec3 c = q.xyz/q.w*.5+.5;
  if(c.x<0.||c.y<0.||c.x>1.||c.y>1.) return 1.;
  float s=0.; float r=1.6/1024.;
  float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453)*6.2831;
  mat2 m = mat2(cos(a),sin(a),-sin(a),cos(a));
  for(int i=0;i<8;i++){
    float t=(float(i)+.5)/8.; float an=float(i)*2.3999;
    vec2 o = m*vec2(cos(an),sin(an))*sqrt(t)*r;
    s += step(c.z-.0016, unpackD(texture(uShadow, c.xy+o)));
  }
  return s/8.;
}
float ggx(vec3 n, vec3 v, vec3 l, float rough, float f0){
  vec3 h=normalize(v+l); float nh=max(dot(n,h),0.), nl=max(dot(n,l),0.), nv=max(dot(n,v),.05), lh=max(dot(l,h),0.);
  float a=rough*rough, d=nh*nh*(a*a-1.)+1.;
  float D=a*a/(3.14159*d*d), k=(rough+1.)*(rough+1.)/8.;
  float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);
  return D*G*(f0+(1.-f0)*pow(1.-lh,5.))*nl;
}
vec3 tone(vec3 c){ c=c/(1.+max(c-.55,0.)*.62); return pow(clamp(c,0.,1.), vec3(1./2.2)); }
`;

export const BODY_VS = `${HEAD}
in vec3 aPos; in vec3 aNor; in vec2 aUv; in vec4 aAux;
uniform mat4 uVP; uniform mat4 uModel; uniform float uSexF; uniform float uBreath;
out vec3 vPos; out vec3 vNor; out vec2 vUv; out vec3 vAux; out vec3 vObj;
void main(){
  vec3 n = normalize(aNor);
  vec4 w = uModel*vec4(aPos + n*uBreath,1.);
  vPos=w.xyz; vNor=mat3(uModel)*n; vUv=aUv; vObj=aPos;
  vAux=vec3(mix(aAux.x,aAux.y,uSexF), aAux.z, aAux.w);
  gl_Position=uVP*w;
}`;

export const SKIN_FS = `${HEAD}
in vec3 vPos; in vec3 vNor; in vec2 vUv; in vec3 vAux; in vec3 vObj;
uniform vec3 uSkin; uniform vec3 uHair; uniform float uTone;
uniform sampler2D uPilo, uFace, uDetail, uTint, uNoise, uRoots;
uniform vec4 uBrow;      // forme : inclinaison, arc, angle ; épaisseur
uniform vec3 uBeard;     // barbe, moustache, bouc : intensité de l'ombre
uniform float uScalp;    // ombre du cuir chevelu
uniform float uFreckles, uWrinkles, uBodyHair, uFemale;
uniform vec4 uMoles[5];  // uv, rayon, intensité
uniform vec4 uScar; uniform float uScarOn;
out vec4 o;
${LIGHTS}
float seg(vec2 p, vec2 a, vec2 b, out float t){ vec2 d=b-a; t=clamp(dot(p-a,d)/dot(d,d),0.,1.); return length(p-a-d*t); }
void main(){
  bool head = vUv.x>=0.;
  vec2 uv = head? vUv : vec2(0.);
  vec2 px = uv*vec2(.36,.68);                    // repère sans étirement
  vec3 N0 = normalize(vNor), V = normalize(uEye-vPos);
  vec3 pilo=vec3(0.), face=vec3(0.), det=vec3(.62,0.,0.), tint=vec3(.32,0.,0.);
  if(head){ pilo=texture(uPilo,uv).rgb; face=texture(uFace,uv).rgb; det=texture(uDetail,uv).rgb; tint=texture(uTint,uv).rgb; }
  // relief : pores, rides, cicatrice
  vec2 pq = head? px*15. : vec2(vObj.x+vObj.z*.7, vObj.y+vObj.z*.3)*1.1;
  float e=.0016;
  float h0=texture(uNoise,pq).r;
  vec2 dh=vec2(texture(uNoise,pq+vec2(e*2.,0.)).r-h0, texture(uNoise,pq+vec2(0.,e*2.)).r-h0)*(head?.42:.3);
  float lips = smoothstep(.25,.7,face.r);
  if(head){
    vec2 w=vec2(1./1024.,1./2048.)*1.5; float w0=det.r;
    dh += vec2(texture(uDetail,uv+vec2(w.x,0.)).r-w0, texture(uDetail,uv+vec2(0.,w.y)).r-w0)*uWrinkles*1.8;
    dh.y += lips*(texture(uNoise,vec2(px.y*9.,px.x*1.2)).g-.5)*.22;   // stries des lèvres
  }
  float scar=0.;
  if(head && uScarOn>.5){
    float t; vec2 k=vec2(.36,.68); vec2 q=px+vec2(sin(px.x*300.)*.0007,sin(px.y*260.)*.0007);
    float d=seg(q,uScar.xy*k,uScar.zw*k,t); float wd=.0026*(.55+.9*sin(3.14*clamp(t,.05,.95)));
    scar=1.-smoothstep(wd*.35,wd,d);
  }
  // base tangente depuis les dérivées de la position et des uv
  vec3 dpx=dFdx(vPos), dpy=dFdy(vPos); vec2 dux=dFdx(head?px:pq), duy=dFdy(head?px:pq);
  vec3 r1=cross(dpy,N0), r2=cross(N0,dpx); float det_=dot(dpx,r1);
  vec3 T=(r1*dux.x+r2*duy.x), B=(r1*dux.y+r2*duy.y);
  float L=max(length(T),length(B))+1e-9;
  float dist=length(uEye-vPos); float fade=clamp(1.6-dist*.045,.25,1.);
  vec3 N=normalize(N0 - sign(det_)*(T*dh.x+B*dh.y)/L*2.2*fade);

  vec3 alb=uSkin;
  float light = 1.-uTone;
  // sous-ton : joues, nez, oreilles plus roses ; contour des yeux plus sombre
  alb*=mix(vec3(1.), mix(vec3(1.05,.91,.89),vec3(1.05,.86,.84),light), clamp((tint.r-.30)*1.9,-.4,1.));
  alb*=1.-tint.g*mix(.30,.42,uTone)*vec3(.8,1.,1.05);
  if(!head){ float nn=texture(uNoise,vObj.xy*.21+vObj.z*.13).b; alb*=.95+.1*nn; }
  // lèvres
  vec3 lipC = mix(alb*vec3(.90,.58,.55), alb*vec3(.98,.70,.70)+vec3(.022,.006,.009), uTone);
  lipC = mix(lipC, lipC*vec3(1.06,.76,.84), uFemale*.8);
  alb=mix(alb,lipC,lips*.88);
  // ongles
  alb=mix(alb,alb*vec3(1.1,.95,.93)+.06,vAux.y*.75);
  // taches de rousseur, grains de beauté, cicatrice
  alb=mix(alb,alb*vec3(.74,.57,.46),smoothstep(1.05-uFreckles*.75,1.35-uFreckles*.75,det.g)*step(.01,uFreckles)*(1.-lips)*.75);
  if(head) for(int i=0;i<5;i++){ vec2 d=(uv-uMoles[i].xy)*vec2(.36,.68); d.x*=1.12; float m=1.-smoothstep(uMoles[i].z*.35,uMoles[i].z*.75,length(d)); alb=mix(alb,mix(vec3(.060,.026,.016),alb*.25,.3),m*uMoles[i].w); }
  alb=mix(alb,mix(alb*1.25+vec3(.05,.02,.02),alb*vec3(1.25,.9,.85)+.03,light),scar*.75);
  // ombre des cheveux et de la barbe rasés + racines
  if(head){
    vec2 rq=px*34.; vec3 ro=texture(uRoots,rq).rgb; float dots=smoothstep(.45,.85,ro.r);
    float sc=smoothstep(.40,.62,pilo.r+(ro.g-.6)*.12)*uScalp;
    float bd=clamp(max(max(pilo.g*uBeard.x,pilo.b*uBeard.y),det.b*uBeard.z),0.,1.);
    float k=max(sc,bd);
    alb=mix(alb,mix(alb*.62,uHair,.35),k*.62); alb=mix(alb,uHair*.8,dots*k*.75);
    // sourcils : poils inclinés dans le repère (u,v)
    float hl=smoothstep(.12,.6,dot(uHair,vec3(.35,.5,.15))); vec3 brow=mix(uHair,uHair*vec3(.42,.34,.28),hl);
    float bu=face.g, bv=(face.b-.5)*2.;
    if(bu>.02&&face.b>.03&&face.b<.97){
      float u=clamp((bu-.10)/.80,0.,1.);
      float mid=uBrow.x*(u-.4) + uBrow.y*(sin(u*3.1416)*.5-.2) - uBrow.z*abs(u-.66)*1.1 + uBrow.z*.25;
      float th=uBrow.w*mix(1.,.38,smoothstep(.45,1.,u))*mix(.82,1.,smoothstep(0.,.12,u));
      float dv=bv-mid;
      float edge=1.-smoothstep(th*.25,th*1.15,abs(dv));
      edge*=smoothstep(-.015,.10,u)*(1.-smoothstep(.90,1.02,u));
      float slant=mix(.25,1.5,smoothstep(0.,.45,u))*(dv>0.?.85:1.15);
      float s=texture(uNoise,vec2(u*4.1-dv*slant*1.25, dv*.07+u*.31)).g;
      float s2=texture(uNoise,vec2(u*6.3-dv*slant*2.3, dv*.09+u*.2+.4)).g;
      float hair=smoothstep(.93-edge*.55,1.03-edge*.42,max(s,s2*.95));
      alb=mix(alb,mix(alb*.55,brow,.3),edge*.45);
      alb=mix(alb,brow*.7+.004,clamp(hair*edge*1.3,0.,.92));
    }
  }
  // poils du corps
  if(uBodyHair>.01 && vAux.z>.02){
    float s=texture(uNoise,vec2(vObj.x*1.1+vObj.z*.9+vObj.y*.25,vObj.y*.10)).g*.6+texture(uNoise,vec2(vObj.z*1.3-vObj.x*.6-vObj.y*.2,vObj.y*.14+.3)).g*.4;
    alb=mix(alb,uHair*.8,smoothstep(.86-uBodyHair*.18,.97-uBodyHair*.10,s)*vAux.z*min(1.,.35+uBodyHair)*.7);
  }

  float ao=vAux.x; vec3 aoC=pow(vec3(ao),mix(vec3(1.25),vec3(.72,1.05,1.15),light*.8));
  float sh=shadow(vPos,N0);
  // diffusion sous la peau : le rouge déborde dans l'ombre
  vec3 wrap=mix(vec3(.16,.09,.07),vec3(.34,.13,.09),light);
  float nk=dot(N,KEY), nkS=dot(N0,KEY);
  vec3 dk=clamp((vec3(mix(nk,nkS,.55),mix(nk,nkS,.2),nk)+wrap)/(1.+wrap),0.,1.); dk=dk*dk*(3.-2.*dk)*.35+dk*.65;
  vec3 shC=pow(vec3(sh),vec3(.62,.95,1.05));
  vec3 fl=clamp((dot(N,FILL)+wrap)/(1.+wrap),0.,1.);
  vec3 c=alb*(KEY_C*dk*shC*mix(1.,ao,.35)+FILL_C*fl*aoC+RIM_C*.35*clamp(dot(N,RIM),0.,1.)*ao+ambient(N)*aoC);
  // reflets : film gras + couche plus nette sur nez, front, lèvres
  float rough=mix(.50,.44,uTone)-lips*.12; float oily=.18+.30*lips+.10*smoothstep(.3,.6,tint.r);
  float occ=clamp(ao*1.5-.25,0.,1.)*mix(.65,1.,h0);
  float f0=.034;
  vec3 sp=KEY_C*sh*(ggx(N,V,KEY,rough,f0)*.85+ggx(N,V,KEY,.27,f0)*oily)+FILL_C*(ggx(N,V,FILL,.5,f0)+ggx(N,V,FILL,.3,f0)*oily)+RIM_C*ggx(N,V,RIM,.42,f0)*.9;
  float fr=pow(1.-max(dot(N,V),0.),5.);
  c+=sp*occ+ambient(reflect(-V,N))*(.022+.20*fr)*occ*occ;
  o=vec4(tone(c),1.);
}`;

export const CLOTH_VS = `${HEAD}
in vec3 aPos; in vec3 aNor; in vec4 aAux;
uniform mat4 uVP; uniform mat4 uModel; uniform float uBreath;
out vec3 vPos; out vec3 vNor; out vec4 vAux; out vec3 vObj; out vec3 vN;
void main(){
  vec3 n = normalize(aNor); vec4 w = uModel*vec4(aPos + n*uBreath*step(0.,aPos.y),1.);
  vPos=w.xyz; vNor=mat3(uModel)*n; vN=n; vObj=aPos; vAux=aAux; gl_Position=uVP*w;
}`;

/** aAux : occlusion, zone (0 tissu, 1 détail, 2 bouton, 3 tissu ombré), découpe, position en travers de la jambe. */
export const CLOTH_FS = `${HEAD}
in vec3 vPos; in vec3 vNor; in vec4 vAux; in vec3 vObj; in vec3 vN;
uniform vec3 uColor, uTrim, uButton; uniform sampler2D uNoise; uniform float uFabric, uFloral, uCrease, uUnder;
out vec4 o;
${LIGHTS}
float h1(vec3 p){ return fract(sin(dot(p,vec3(12.71,78.23,37.71)))*43758.5453); }
/** Semis de fleurs dans l'espace, dessiné à plat sur le tissu : aucune couture visible. */
vec4 flowers(vec3 p, vec3 n, float s, float dens){
  vec3 q=p/s, c0=floor(q); vec4 best=vec4(0.);
  vec3 T=normalize(abs(n.y)>.9? cross(n,vec3(1.,0.,0.)) : cross(vec3(0.,1.,0.),n)), B=cross(n,T);
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) for(int k=-1;k<=1;k++){
    vec3 c=c0+vec3(i,j,k); float r0=h1(c); if(r0>dens) continue;
    vec3 ct=c+.5+(vec3(h1(c+3.1),h1(c+7.7),h1(c+9.3))-.5)*.7; vec3 d=q-ct; if(abs(dot(d,n))>.55) continue;
    vec2 u=vec2(dot(d,T),dot(d,B)); float an=atan(u.y,u.x)+r0*37.; float r=length(u); float R=.34+.20*h1(c+1.7);
    float pet=R*(.62+.38*abs(cos(an*2.5))); float m=1.-smoothstep(pet*.88,pet,r);
    float leaf=(1.-smoothstep(.055,.085,abs(length(u-vec2(.30,-.34)*R*1.9)-.0)-.05+abs(u.x+u.y)*.12))*(1.-m);
    if(m>best.w) best=vec4(h1(c+5.5), r/R, 1., m); else if(leaf>best.w) best=vec4(0.,0.,2.,leaf);
  }
  return best;
}
void main(){
  float zone=vAux.y*255./80., cut=vAux.z-.5;
  if(cut>.004) discard;
  if(uUnder<8.){ if(vObj.z<.15||abs(vObj.x)>uUnder) discard; }
  vec3 N0=normalize(vNor), V=normalize(uEye-vPos), On=normalize(vN);
  bool inner=!gl_FrontFacing; if(inner) N0=-N0;
  bool trim=zone>.5&&zone<1.5, button=zone>1.5&&zone<2.5, shade=zone>2.5;
  float leather=step(3.5,uFabric), silk=step(2.5,uFabric)*(1.-leather), denim=step(1.5,uFabric)*(1.-step(2.5,uFabric)), wool=step(.5,uFabric)*(1.-step(1.5,uFabric));
  float a=texture(uNoise,vec2(vObj.x*.021+vObj.z*.017,vObj.y*.019)).b;
  // plis souples
  float ph=vObj.y*1.35+abs(vObj.x)*.75+sin(vObj.x*1.7+vObj.z*1.1)*.9+sin(vObj.y*.9+vObj.z*2.1)*.6;
  float k=leather>.5||button||trim?0.:(.15-.05*wool+.03*silk)*smoothstep(.35,.75,a);
  vec3 N=normalize(N0+k*(cos(ph*2.1)*vec3(.35,.8,.2)+.5*cos(ph*3.7+1.3)*vec3(-.3,.7,.3)));
  float dist=length(uEye-vPos), far=clamp(1.5-dist*.06,0.,1.);
  vec3 base=trim?uTrim:(button?uButton:uColor); vec3 alb=base*mix(.84,1.,leather); alb=mix(vec3(dot(alb,vec3(.3,.59,.11))),alb,.88);
  float g1=texture(uNoise,vObj.xy*.9+vObj.z*.7).r, g2=texture(uNoise,vObj.xy*.23+vObj.z*.19).g;
  if(!button&&!trim&&leather<.5){
    float th=sin(vObj.x*95.+vObj.z*95.)*sin(vObj.y*95.);
    alb*=(1.+th*.03*far)*(.94+.12*a);
    alb*=mix(1.,.86+.28*g1,wool*.6+denim*.55);
    if(denim>.5){ float tw=sin((vObj.x+vObj.z+vObj.y)*120.); alb*=1.+tw*.07*far; alb=mix(alb,alb*1.5+.018,smoothstep(.35,.75,a)*.45*smoothstep(-6.5,-1.,vObj.y)); }
    if(uFloral>.5&&!inner){
      vec4 f=flowers(vObj,On,.40,.58); float lum=dot(uColor,vec3(.3,.6,.1));
      vec3 pet=f.x<.4?vec3(.70,.20,.24):(f.x<.7?vec3(.86,.60,.52):vec3(.88,.80,.66)); if(lum>.35&&f.x>=.7) pet=vec3(.28,.36,.62);
      if(f.z>1.5) alb=mix(alb,mix(vec3(.10,.19,.09),vec3(.22,.33,.18),step(lum,.3)),f.w);
      else if(f.w>0.){ vec3 c=pet*(.62+.45*smoothstep(.1,.9,f.y)); c=mix(vec3(.75,.50,.08),c,smoothstep(.20,.28,f.y)); alb=mix(alb,c,f.w); }
    }
  }
  if(shade){ alb*=.80; alb*=.88+.24*step(.5,fract((atan(vObj.x,vObj.z)*3.+vObj.x*2.)*7.)); }
  // pli marqué au fer
  if(uCrease>.5&&zone<.5){ float l=vAux.w*2.-1.; float c=exp(-l*l*900.)*smoothstep(1.,-1.,vObj.y); N=normalize(N+c*.5*vec3(sign(l),0.,0.)); alb*=1.+.10*c; }
  if(inner) alb*=.55;
  // liseré le long des découpes
  alb*=1.-.22*(1.-smoothstep(.0,.018,abs(cut+.045)))*step(cut,-.001)*(1.-leather)*step(vAux.w,.7);
  float ao=vAux.x*.85+.15*vAux.x*vAux.x; float sh=shadow(vPos,N0);
  float nk=clamp((dot(N,KEY)+.12)/1.12,0.,1.);
  vec3 c=alb*(KEY_C*nk*sh*.86+FILL_C*clamp((dot(N,FILL)+.2)/1.2,0.,1.)*ao+RIM_C*.3*max(dot(N,RIM),0.)+ambient(N)*ao);
  float fr=pow(1.-max(dot(N,V),0.),3.);
  c+=alb*fr*.35*ao*(1.-leather);
  float gloss=max(leather*(.75+.25*g2),max(silk*.32,(button||trim)?.45:0.));
  if(gloss>0.) c+=gloss*ao*(KEY_C*sh*ggx(N,V,KEY,mix(.46,.34,leather),.045)+FILL_C*ggx(N,V,FILL,.4,.045)+RIM_C*.5*ggx(N,V,RIM,.42,.045)+ambient(reflect(-V,N))*(.02+.12*fr)*leather);
  o=vec4(tone(c),1.);
}`;

export const LASH_FS = `${HEAD}
in vec3 vPos; in vec3 vNor; in vec2 vUv; in vec3 vAux; in vec3 vObj;
uniform vec3 uHair; uniform float uFemale; uniform sampler2D uNoise; out vec4 o;
void main(){
  float t=vUv.y; float len=mix(.62,.95,uFemale);
  float q=vUv.x*52.+t*2.6*(vUv.x-.35); float s=abs(fract(q)-.5)*2.; float r=texture(uNoise,vec2(floor(q)*.071,.37)).b;
  if(t>len*(.62+.5*r)) discard;
  if(t>.10 && s>mix(.62,.08,t/len)) discard;
  o=vec4(pow(mix(uHair*.25,vec3(.01),.6),vec3(1./2.2)),1.);
}`;

export const EYE_VS = `${HEAD}
in vec3 aPos;
uniform mat4 uVP; uniform mat4 uModel; uniform vec4 uBall; // centre, rayon
out vec3 vDir; out vec3 vPos; 
void main(){ vDir=aPos; float bulge=1.+.045*smoothstep(.86,.97,aPos.z); vec4 w=uModel*vec4(uBall.xyz+aPos*uBall.w*bulge,1.); vPos=w.xyz; gl_Position=uVP*w; }`;

export const EYE_FS = `${HEAD}
in vec3 vDir; in vec3 vPos;
uniform mat4 uModel; uniform vec3 uIris; uniform vec2 uLook; uniform float uSide; uniform float uTone; uniform sampler2D uNoise; out vec4 o;
${LIGHTS}
void main(){
  vec3 d=normalize(vDir); vec3 g=normalize(vec3(uLook,1.));
  vec3 X=normalize(cross(vec3(0.,1.,0.),g)), Y=cross(g,X);
  vec2 p=vec2(dot(d,X),dot(d,Y)); float f=dot(d,g);
  vec3 N=normalize(mat3(uModel)*d), V=normalize(uEye-vPos), G=normalize(mat3(uModel)*g);
  vec3 vl=transpose(mat3(uModel))*V;
  float R=.475; float r=length(p)/R; if(f<0.) r=9.;
  // réfraction de la cornée : l'iris paraît en retrait
  vec2 pi=p-vec2(dot(vl,X),dot(vl,Y))*.10*(1.-smoothstep(.6,1.,r)); float ri=length(pi)/R; float an=atan(pi.y,pi.x);
  vec3 scl=mix(vec3(.66,.615,.58),vec3(.58,.52,.46),uTone);
  float vein=texture(uNoise,d.xy*1.3+uSide*.3).g; scl*=mix(vec3(1.),vec3(1.,.90,.88),smoothstep(.55,1.,vein)*smoothstep(.45,.9,abs(p.x)));
  scl=mix(scl,scl*vec3(1.,.78,.74),smoothstep(.62,.95,abs(d.x)));
  float fib=texture(uNoise,vec2(an*1.2732,ri*.10)).g*.65+texture(uNoise,vec2(an*2.5465+.2,ri*.05+.5)).g*.35;
  vec3 ic=mix(uIris,vec3(dot(uIris,vec3(.3,.59,.11))),.28)*.85; vec3 ir=ic*(.38+1.25*fib*fib)*mix(1.25,.72,smoothstep(.35,.95,ri));
  ir=mix(ir,ir*vec3(1.5,1.15,.7)+ic*.15,(1.-smoothstep(.36,.58,ri))*.55);
  ir*=1.-.78*smoothstep(.80,1.02,ri);
  float ca=clamp(dot(normalize(vec3(pi,-.5)),vec3(-.45,-.6,-.6)),0.,1.); ir*=.75+.9*ca*smoothstep(.35,.9,ri);
  ir=mix(vec3(.004),ir,smoothstep(.33,.375,ri));
  vec3 alb=mix(ir,scl,smoothstep(.93,1.06,r));
  // ombre des paupières
  float lid=smoothstep(.62,.02,d.y)*smoothstep(-.80,-.25,d.y)*smoothstep(1.,.70,abs(d.x)); float ao=.34+.66*lid;
  float sh=mix(.55,1.,shadow(vPos,N));
  float nk=clamp((dot(N,KEY)+.35)/1.35,0.,1.);
  vec3 c=alb*(KEY_C*nk*sh*.78+FILL_C*clamp(dot(N,FILL)*.5+.5,0.,1.)+ambient(N))*ao;
  // reflet net de la fenêtre + voile humide
  vec3 cn=normalize(N+G*.35*(1.-smoothstep(.7,1.1,r))*-1.*.0+ (N-G)*.25*(1.-smoothstep(.9,1.1,r)));
  vec3 rf=reflect(-V,cn); float w=smoothstep(.955,.972,dot(rf,normalize(vec3(.34,.50,.80))));
  c+=vec3(1.1)*w*(1.-smoothstep(1.,1.3,r)*.7)+vec3(.5)*smoothstep(.975,.99,dot(rf,normalize(vec3(-.5,.25,.83))))*.35;
  c+=ambient(rf)*(.03+.25*pow(1.-max(dot(cn,V),0.),4.))*ao;
  o=vec4(tone(c),1.);
}`;

/** Cheveux courts, crépus et barbes : couches successives au-dessus de la peau. */
export const SHELL_VS = `${HEAD}
in vec3 aPos; in vec3 aNor; in vec2 aUv; in vec4 aAux;
uniform mat4 uVP; uniform mat4 uModel; uniform float uH; uniform float uLen; uniform vec3 uComb; uniform float uLay; uniform sampler2D uPilo;
uniform vec4 uHead; uniform float uFade; uniform float uMode; uniform float uTop;
out vec3 vPos; out vec3 vNor; out vec2 vUv; out float vAo; out vec3 vObj; out float vL;
void main(){
  vec3 n=normalize(aNor); vec3 rel=(aPos-uHead.xyz)/uHead.w;
  float l=1.;
  if(uMode<.5){                                   // cuir chevelu
    float up=smoothstep(.02,.66,rel.y);
    l=mix(1.,mix(.06,1.,up*up),uFade)*(1.+uTop*smoothstep(.35,.9,rel.y));
  }
  vec3 dir=uComb-n*dot(uComb,n);
  if(uMode>.5) dir=vec3(rel.x*.1,-1.,.25);
  dir-=n*dot(dir,n);
  float t=uH; vec3 p=aPos+(n*(t-.35*uLay*t*t)+dir*uLay*t*t)*uLen*l;
  vec4 w=uModel*vec4(p,1.); vPos=w.xyz; vNor=mat3(uModel)*normalize(n-dir*uLay*.4*t); vUv=aUv; vAo=aAux.x; vObj=p-uHead.xyz; vL=l;
  gl_Position=uVP*w;
}`;

export const SHELL_FS = `${HEAD}
in vec3 vPos; in vec3 vNor; in vec2 vUv; in float vAo; in vec3 vObj; in float vL;
uniform vec3 uHair; uniform float uH; uniform float uMode; uniform sampler2D uPilo, uDetail, uNoise, uRoots;
uniform vec3 uBeard; uniform float uScale; uniform float uCurl; uniform float uDense; uniform float uDither;
out vec4 o;
${LIGHTS}
float curlN(vec3 p){ return texture(uNoise,p.xy*.9+p.z*.37).b*.36+texture(uNoise,p.yz*.9+p.x*.41+.3).b*.34+texture(uNoise,p.zx*.9+p.y*.29+.6).b*.30; }
void main(){
  if(vUv.x<0.) discard;
  vec3 pilo=texture(uPilo,vUv).rgb; vec2 px=vUv*vec2(.36,.68);
  float m;
  if(uMode<.5) m=smoothstep(.36,.60,pilo.r);
  else m=smoothstep(.12,.95,max(max(pilo.g*uBeard.x,pilo.b*uBeard.y),texture(uDetail,vUv).b*uBeard.z));
  if(m<.04) discard;
  float k; float shade;
  if(uCurl<.5){                                    // brins droits
    vec2 q=px*uScale; vec3 r=texture(uRoots,q).rgb;
    float len=mix(.55,1.,r.g)*smoothstep(.0,.85,m+(r.b-.5)*.3);
    if(uH>len) discard;
    k=r.r-mix(.06,.62,uH/len); if(k<0.) discard;
    shade=.75+.5*r.b;
  } else {                                         // boucles serrées : relief en volume
    float n=curlN(vObj*uScale); float n2=curlN(vObj*uScale*2.3+3.1);
    float hs=(fract(sin(dot(gl_FragCoord.xy,vec2(41.3,17.7))+uH*91.)*9731.3)-.5)*uDither; float v=n*.62+n2*.38+hs*.5-(1.-smoothstep(.12,.7,vL))*.16; float th=mix(.18,.66,pow(uH,1.6))+(1.-m)*.6-uDense*.12;
    if(v<th) discard;
    k=v-th; shade=.45+1.9*clamp(k*2.4,0.,1.)*(.3+.7*n2);
  }
  vec3 N=normalize(vNor), V=normalize(uEye-vPos);
  float depth=mix(.22,1.,pow(uH,.8)); float sh=mix(.35,1.,shadow(vPos,N));
  vec3 T=normalize(vec3(N.y*.3,-N.x*.3+.2,.1)+N);
  float th1=dot(T,normalize(V+KEY)); float sp=pow(sqrt(max(1.-th1*th1,0.)),uCurl<.5?46.:18.)*(uCurl<.5?.16:.10*shade);
  float nk=clamp((dot(N,KEY)+.4)/1.4,0.,1.);
  vec3 c=uHair*shade*depth*(KEY_C*nk*sh+FILL_C*clamp(dot(N,FILL)*.6+.4,0.,1.)+RIM_C*.8*clamp(dot(N,RIM)*.7+.3,0.,1.)+ambient(N)*1.1);
  c+=(vec3(.6)+uHair)*sp*depth*sh*KEY_C*.35;
  o=vec4(tone(c),1.);
}`;

/** Mèches, tresses et chignons. */
export const HAIR_VS = `${HEAD}
in vec3 aPos; in vec3 aNor; in vec4 aUv; in vec3 aTan;
uniform mat4 uVP; uniform mat4 uModel; uniform float uTime;
out vec3 vPos; out vec3 vNor; out vec4 vUv; out vec3 vTan;
void main(){ vec4 w=uModel*vec4(aPos,1.); w.x+=sin(uTime*1.1+aPos.y*1.4+aUv.z*3.)*.012*aUv.y*aUv.y; vPos=w.xyz; vNor=mat3(uModel)*aNor; vTan=mat3(uModel)*aTan; vUv=aUv; gl_Position=uVP*w; }`;

export const HAIR_FS = `${HEAD}
in vec3 vPos; in vec3 vNor; in vec3 vTan; in vec4 vUv; // u, v le long, hasard, occlusion/type
uniform vec3 uHair; uniform sampler2D uNoise; uniform float uSolid; out vec4 o;
${LIGHTS}
void main(){
  float u=vUv.x, v=vUv.y, rnd=vUv.z;
  float s=texture(uNoise,vec2(u*.16+rnd*7.31,v*.35+rnd*3.7)).g, s2=texture(uNoise,vec2(u*.42+rnd*2.1,v*.8+rnd)).g;
  float a;
  if(uSolid<.5){
    float edge=1.-pow(abs(u*2.-1.),2.6); float tip=1.-smoothstep(.62,1.,v);
    a=edge*1.15*mix(.25,1.,tip)*mix(.45,1.,smoothstep(0.,.10,v))+ (s-.5)*1.05 +.16; if(a<.5) discard;
  }
  vec3 N=normalize(vNor), V=normalize(uEye-vPos); if(uSolid<.5 && dot(N,V)<0.) N=-N;
  vec3 T=normalize(vTan);
  float shift=(s-.5)*.30;
  vec3 T1=normalize(T+N*(shift-.06)), T2=normalize(T+N*(shift+.14)); vec3 H=normalize(V+KEY), HR=normalize(V+RIM), HF=normalize(V+FILL);
  float a1=dot(T1,H), a2=dot(T2,H), a3=dot(T1,HR), a4=dot(T1,HF);
  float sp1=pow(sqrt(max(1.-a1*a1,0.)),110.), sp2=pow(sqrt(max(1.-a2*a2,0.)),26.), sp3=pow(sqrt(max(1.-a3*a3,0.)),40.), sp4=pow(sqrt(max(1.-a4*a4,0.)),60.);
  float ao=vUv.w; float sh=mix(.30,1.,shadow(vPos,N)); float nk=clamp((dot(N,KEY)+.45)/1.45,0.,1.);
  vec3 base=uHair*mix(.55,1.35,s*.6+s2*.4)*mix(.9,1.12,rnd);
  vec3 c=base*(KEY_C*nk*sh*.95+FILL_C*clamp(dot(N,FILL)*.6+.4,0.,1.)+RIM_C*.6*clamp(dot(N,RIM)*.7+.3,0.,1.)+ambient(N))*ao;
  float gl=uSolid<.5?1.:.55;
  c+=gl*ao*(KEY_C*sh*nk*(sp1*(vec3(.055)+uHair*.12)+sp2*uHair*.55*(.4+s))+RIM_C*sp3*(vec3(.02)+uHair*.25)+FILL_C*sp4*(vec3(.02)+uHair*.12));
  o=vec4(tone(c),1.);
}`;

export const DEPTH_FS = `${HEAD}
out vec4 o; void main(){ float d=gl_FragCoord.z; vec4 e=fract(d*vec4(1.,255.,65025.,16581375.)); e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.); o=e; }`;
export const DEPTH_VS = `${HEAD}
in vec3 aPos; uniform mat4 uVP; uniform mat4 uModel; void main(){ gl_Position=uVP*(uModel*vec4(aPos,1.)); }`;
export const DEPTH_HAIR_FS = `${HEAD}
in vec3 vPos; in vec3 vNor; in vec4 vUv; uniform sampler2D uNoise; uniform float uSolid; out vec4 o;
void main(){ if(uSolid<.5){ float s=texture(uNoise,vec2(vUv.x*.16+vUv.z*7.31,vUv.y*.35+vUv.z*3.7)).g; if((1.-pow(abs(vUv.x*2.-1.),2.6))*1.15*mix(.25,1.,1.-smoothstep(.62,1.,vUv.y))+(s-.5)*1.05+.16<.5) discard; }
  float d=gl_FragCoord.z; vec4 e=fract(d*vec4(1.,255.,65025.,16581375.)); e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.); o=e; }`;

/** Fond de studio et ombre au sol. */
export const BACK_VS = `${HEAD}
in vec2 aPos; out vec2 vP; void main(){ vP=aPos; gl_Position=vec4(aPos,.9999,1.); }`;
export const BACK_FS = `${HEAD}
in vec2 vP; out vec4 o; void main(){ float d=length(vP*vec2(.9,.75)-vec2(0.,.12)); vec3 c=mix(vec3(.985,.965,.925),vec3(.835,.775,.665),smoothstep(.05,1.35,d)); o=vec4(c,1.); }`;
export const FLOOR_VS = `${HEAD}
in vec2 aPos; uniform mat4 uVP; uniform float uFloor; out vec2 vP; void main(){ vP=aPos; gl_Position=uVP*vec4(aPos.x*4.2,uFloor,aPos.y*3.2,1.); }`;
export const FLOOR_FS = `${HEAD}
in vec2 vP; out vec4 o; void main(){ float a=1.-smoothstep(0.,1.,length(vP)); a=a*a*.42; o=vec4(vec3(.22,.17,.11)*a,a); }`;
export const COPY_FS = `${HEAD}
in vec2 vP; uniform sampler2D uImage; out vec4 o; void main(){ o=vec4(texture(uImage,vP*.5+.5).rgb,1.); }`;
