/* =====================================================================
   BATTLE DOCK v2 — LE MONDE DU SPAWN
   Tout est dessiné ici, pixel par pixel, une seule fois au chargement :
   - le SOL (eau, quais, place, pavés) dans une grande image ;
   - les ÉLÉMENTS (bâtiments, arbres, lampadaires...) chacun dans sa
     petite image, triés par profondeur avec les personnages ;
   - chaque image existe en version JOUR et en version NUIT. La nuit est
     calculée : couleur × lumière ambiante + lumière des lampadaires,
     et les fenêtres / néons « émissifs » gardent leur propre éclat.
   ===================================================================== */
(function(){
'use strict';
const W=720,H=1040;                 /* taille du monde, en pixels d'art */
const Q=new URLSearchParams(location.search);

/* ---------- hasard reproductible ---------- */
let graine=20261212;
const R=()=>(graine=(graine*16807)%2147483647)/2147483647;
const hs=(x,y)=>{let h=(x|0)*374761393+(y|0)*668265263;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
const vn=(x,y,s)=>{x/=s;y/=s;const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hs(xi,yi),b=hs(xi+1,yi),c=hs(xi,yi+1),d=hs(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;};
const q=v=>Math.round(v/.05)*.05;

/* ---------- couleurs (entiers 0xRRGGBB) ---------- */
const sh=(c,f)=>{const r=Math.min(255,Math.max(0,((c>>16)&255)*f)),g=Math.min(255,Math.max(0,((c>>8)&255)*f)),b=Math.min(255,Math.max(0,(c&255)*f));return (r<<16)|(g<<8)|b;};
const mix=(a,b,t)=>{const f=(s)=>Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t);return (f(16)<<16)|(f(8)<<8)|f(0);};

/* ---------- surfaces : couleur + couche émissive ---------- */
function Surf(x,y,w,h){this.ox=x;this.oy=y;this.w=w;this.h=h;this.c=new Uint8ClampedArray(w*h*4);this.e=new Uint8ClampedArray(w*h*4);}
let S=null;
function P(x,y,c){x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=S.w||y>=S.h)return;const i=(y*S.w+x)*4;S.c[i]=(c>>16)&255;S.c[i+1]=(c>>8)&255;S.c[i+2]=c&255;S.c[i+3]=255;S.e[i+3]=0;}
/* pixel émissif : jour = cj, nuit = cn (garde son éclat) */
function E(x,y,cj,cn){P(x,y,cj);x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=S.w||y>=S.h)return;const i=(y*S.w+x)*4;S.e[i]=(cn>>16)&255;S.e[i+1]=(cn>>8)&255;S.e[i+2]=cn&255;S.e[i+3]=255;}
function F(x,y,w,h,c){for(let j=Math.floor(y);j<y+h;j++)for(let i=Math.floor(x);i<x+w;i++)P(i,j,c);}
function FE(x,y,w,h,cj,cn){for(let j=Math.floor(y);j<y+h;j++)for(let i=Math.floor(x);i<x+w;i++)E(i,j,cj,cn);}
function lire(x,y){x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=S.w||y>=S.h)return -1;const i=(y*S.w+x)*4;if(!S.c[i+3])return -1;return (S.c[i]<<16)|(S.c[i+1]<<8)|S.c[i+2];}
function sombre(x,y,f){x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=S.w||y>=S.h)return;const i=(y*S.w+x)*4;if(!S.c[i+3])return;S.c[i]*=f;S.c[i+1]*=f;S.c[i+2]*=f;}
function ombre(cx,cy,rx,ry,f){f=f||.7;for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const d=((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2;if(d<=.6||(d<=1&&(x+y)%2))sombre(x,y,f);}}
function ombreR(x,y,w,h,f){for(let j=Math.floor(y);j<y+h;j++)for(let i=Math.floor(x);i<x+w;i++)sombre(i,j,f||.7);}
function disque(cx,cy,r,fn){for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++){const dx=x+.5-cx,dy=y+.5-cy,d=Math.sqrt(dx*dx+dy*dy);if(d<=r)fn(x,y,d,dx,dy);}}
function tex(x0,y0,w,h,base,amp,sc,jit,test){for(let y=Math.floor(y0);y<y0+h;y++)for(let x=Math.floor(x0);x<x0+w;x++){if(test&&!test(x,y))continue;
  const v=(vn(x+S.ox,y+S.oy,sc)-.5)*amp+(R()-.5)*jit;P(x,y,sh(base,1+q(v)));}}

/* ---------- police pixel 3×5 ---------- */
const FONTE={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',' ':'000000000000000','0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001110','-':'000000111000000','.':'000000000000010','&':'010101010101011',"'":'010010000000000'};
function largeurTxt(s,k){return s.length*4*k-k;}
function txt(cx,y,s,c,k,cn){k=k||1;s=s.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'');const x0=Math.round(cx-largeurTxt(s,k)/2);
  for(let n=0;n<s.length;n++){const gl=FONTE[s[n]]||FONTE[' '];for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(gl[j*3+i]==='1')for(let a=0;a<k;a++)for(let b=0;b<k;b++){const px=x0+n*4*k+i*k+a,py=y+j*k+b;if(cn!==undefined)E(px,py,c,cn);else P(px,py,c);}}}

/* =====================================================================
   COLLISIONS ET LUMIÈRES
   ===================================================================== */
const BLOQUE=new Uint8Array(W*H);
function bloque(x,y,w,h,v){for(let j=Math.max(0,y|0);j<Math.min(H,y+h);j++)for(let i=Math.max(0,x|0);i<Math.min(W,x+w);i++)BLOQUE[j*W+i]=v===undefined?1:v;}
function bloqueRond(cx,cy,r){for(let j=Math.floor(cy-r);j<=cy+r;j++)for(let i=Math.floor(cx-r);i<=cx+r;i++)if((i-cx)**2+((j-cy)*1.6)**2<=r*r&&i>=0&&j>=0&&i<W&&j<H)BLOQUE[j*W+i]=1;}
const LUMIERES=[];
function lumiere(x,y,r,c,f,halo){LUMIERES.push({x,y,r,c:c||0xffc878,f:f||1,halo:halo===undefined?1:halo});}

/* =====================================================================
   LES ÉLÉMENTS (props) : une petite surface posée dans le monde
   ===================================================================== */
const PROPS=[];
function prop(x,y,w,h,base,dessin){const s=new Surf(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));const avant=S;S=s;dessin(s);S=avant;PROPS.push({s,base:base});return s;}

/* =====================================================================
   PETITS OBJETS RÉUTILISÉS
   ===================================================================== */
function lampadaire(x,by){ /* x = pied, by = sol */
  prop(x-6,by-44,16,46,by,()=>{const l=6,b=44;F(l-1,b-40,3,40,0x2c3036);F(l,b-40,1,40,0x4c545c);F(l-3,b-3,7,4,0x22262c);F(l-2,b-4,5,1,0x3a4048);
    F(l-1,b-43,9,3,0x2c3036);FE(l+4,b-41,5,3,0xe8dcb0,0xfff4c8);E(l+5,b-41,0xfffbe8,0xffffff);F(l+3,b-44,7,1,0x1e2226);});
  ombre(x+7,by,8,2,.72);bloque(x-1,by-2,3,3);lumiere(x+7,by-40,62,0xffc070,1.15);}
function lanterneMurale(x,y){FE(x,y,3,4,0xd8c890,0xfff0b0);F(x,y-1,3,1,0x2a2a2a);F(x+1,y+4,1,1,0x2a2a2a);}
function bitte(x,y){ombre(x+1,y+3,4,2,.7);disque(x,y,3.2,(px,py,d,dx,dy)=>P(px,py,d>2.4?0x1c1e22:dx+dy<-1?0x6a7078:0x3a3e44));bloque(x-3,y-2,6,4);}
function banc(x,y){ombre(x+9,y+7,11,2,.72);F(x,y,18,6,0x8a5a32);F(x,y+2,18,1,0x6a4224);F(x,y+4,18,1,0x6a4224);F(x,y,18,1,0xa87444);F(x+1,y+6,2,2,0x2a2a2a);F(x+15,y+6,2,2,0x2a2a2a);bloque(x,y,18,7);}
function platane(cx,by,r){ /* tronc + houppier vus de 3/4 */
  ombre(cx+4,by,r*.95,r*.45,.68);bloque(cx-2,by-3,5,4);
  prop(cx-r-2,by-r*2-14,r*2+5,r*2+16,by,(s)=>{const ox=r+2,oy=r+2;
    F(ox-2,oy+r-4,5,r*.9+12,0x8a7a62);F(ox-2,oy+r-4,2,r*.9+12,0xb0a088);for(let j=0;j<r+10;j+=3)P(ox+1,oy+r+j-3,0x6a5a46);
    disque(ox,oy,r,(x,y,d,dx,dy)=>{const n=vn(x+s.ox,y+s.oy,3.2),n2=vn(x+s.ox+99,y+s.oy,7);const l=-(dx*.8+dy)/(r*1.3);
      let f=.62+n*.3+n2*.2+l*.38+(d>r-1.3?-.18:0);if(n>.78&&l>0)f+=.15;P(x,y,sh(0x5e8c3a,q(f)));});});}
function palmier(cx,by,r){
  ombre(cx+5,by-1,r*.8,r*.32,.7);bloque(cx-2,by-3,5,4);
  const hT=26;
  prop(cx-r-2,by-hT-r-4,r*2+5,hT+r+6,by,(s)=>{const ox=r+2,oy=r+2;
    for(let j=0;j<hT;j++){const bx=ox-1+Math.round(Math.sin(j/hT*1.3)*1.5);P(bx,oy+j+2,j%3?0x9a7a50:0x7a5a36);P(bx+1,oy+j+2,j%3?0x8a6a42:0x6a4a2a);P(bx+2,oy+j+2,0x6a4a2a);}
    for(let k=0;k<10;k++){const a=k/10*Math.PI*2+.2;for(let t=1;t<r;t+=.5){const tomb=(t/r)**2*r*.35;const x=ox+Math.cos(a)*t,y=oy+Math.sin(a)*t*.55+tomb;
      const lw=Math.max(.6,2.2*(1-t/r));for(let w=-lw;w<=lw;w+=.6)P(x-Math.sin(a)*w,y+Math.cos(a)*w*.6,sh(0x4a8a3a,q(.7+(w<0?.22:0)+(1-t/r)*.18+(Math.sin(a)<0?.12:-.05))));}}
    disque(ox,oy,2.4,(x,y)=>P(x,y,0x6a4a24));P(ox-1,oy+1,0x8a5a20);P(ox+1,oy+2,0x8a5a20);});}
function parasol(cx,cy,r,c1){
  prop(cx-r-1,cy-r-2,r*2+3,r*2+16,cy+12,()=>{const ox=r+1,oy=r+1;F(ox,oy,1,r+12,0x4a3a2a);
    disque(ox,oy,r,(x,y,d,dx,dy)=>{const a=Math.atan2(dy,dx);const seg=Math.floor((a+Math.PI)/(Math.PI/4))%2;const col=seg?0xf4efe4:c1;const l=.86+(-dx-dy)/(r*3)+(d>r-1?-.18:0);P(x,y,sh(col,q(l)));});P(ox,oy,0x6a5030);});
  ombre(cx+5,cy+13,r,r*.45,.68);}
function tableTerrasse(x,y){ombre(x+1,y+3,5,2,.7);disque(x,y,3.6,(px,py,d)=>P(px,py,d>2.8?0x9a9a9a:0xe8e4dc));F(x-8,y-1,3,4,0x2f5a7a);F(x+6,y-1,3,4,0x2f5a7a);F(x-8,y-2,3,1,0x4a7a9a);F(x+6,y-2,3,1,0x4a7a9a);bloque(x-8,y-2,17,5);}
function pot(x,y,r){ombre(x+2,y+3,r+1,r*.6,.66);disque(x,y,r,(px,py,d)=>P(px,py,d>r-1?0x8a4a2a:0xb8663a));
  disque(x,y-3,r+2,(px,py,d,dx,dy)=>P(px,py,sh(0x6a8a3a,q(.7+vn(px+S.ox,py+S.oy,2.5)*.35+(-dx-dy)/(r*4)))));bloque(x-r,y-2,r*2,4);}
function caisse(x,y){ombre(x+6,y+11,7,2,.7);F(x,y,11,10,0xa8794a);F(x,y,11,1,0xc8955e);F(x,y+4,11,1,0x7a5430);F(x+10,y,1,10,0x6a4628);F(x,y+9,11,1,0x5a3a20);bloque(x,y+4,11,6);}
function bouee(x,y){disque(x,y,4,(px,py,d)=>{if(d<1.8)return;const a=Math.atan2(py+.5-y,px+.5-x);P(px,py,Math.floor((a+3.2)/0.8)%2?0xf2efe6:0xe0402e);});}
function fleurs(x,y,w,h){F(x-1,y-1,w+2,h+2,0x9a8a70);F(x-1,y-1,w+2,1,0xc8b898);tex(x,y,w,h,0x4e7a30,.3,3,.12);
  const cols=[0xe86a8a,0xf4d03a,0xf4f0f4,0xb07ad8,0xf08040];for(let i=0;i<w*h/6;i++){const fx=x+R()*w,fy=y+R()*h,c=cols[R()*cols.length|0];P(fx,fy,c);P(fx+1,fy,sh(c,.8));}bloque(x-1,y-1,w+2,h+2);}

/* =====================================================================
   BÂTIMENTS (façades au sud, vues de 3/4)
   ===================================================================== */
function toitTuiles(x,y,w,h){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const col=(i+((j/5|0)%2)*3)%6,row=j%5;
  let f=.88+(col<2?.12:col>4?-.14:0)+(row===0?-.2:0)+(vn(i+x+S.ox,j+y+S.oy,9)-.5)*.2+(j<2?.1:0);P(x+i,y+j,sh(0xc2603e,q(f)));}
  F(x,y+h,w,2,0x7a3820);F(x,y+h+2,w,1,0x5a2814);}
function fenetre(x,y,w,h,volet,allumee){ /* fenêtre à volets ouverts, appui, jardinière */
  F(x-1,y-1,w+2,h+2,0xe8dcc0);F(x,y,w,h,0x3a3028);
  const cn=allumee?mix(0xffc060,0xffe0a0,R()*.6):-1;
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const v=sh(0x6a9ab8,q(.78+(1-j/h)*.35+(i<w/2?.06:0)));if(cn>=0)E(x+i,y+j,v,sh(cn,1-j/h*.25));else P(x+i,y+j,v);}
  F(x+(w>>1),y+1,1,h-2,0x3a3028);F(x+1,y+(h>>1),w-2,1,0x3a3028);
  if(volet>=0){for(let j=0;j<h;j++){P(x-4,y+j,j%2?volet:sh(volet,.82));P(x-3,y+j,j%2?sh(volet,1.1):volet);P(x-2,y+j,sh(volet,.7));P(x+w+1,y+j,sh(volet,.85));P(x+w+2,y+j,j%2?volet:sh(volet,.82));P(x+w+3,y+j,sh(volet,.7));}}
  F(x-2,y+h+1,w+4,2,0xd8ccb0);F(x-2,y+h+3,w+4,1,0x8a7e6a);}
function balcon(x,y,w){F(x,y,w,1,0x2a2a2a);for(let i=0;i<w;i+=2)F(x+i,y,1,6,0x2a2a2a);F(x,y+6,w,1,0x2a2a2a);F(x,y+7,w,2,0xc8bca4);}
function store(x,y,w,c1){for(let j=0;j<8;j++)for(let i=0;i<w;i++){const st=Math.floor(i/4)%2?0xf4efe4:c1;P(x+i,y+j,sh(st,j<1?1.1:j>6?.8:1));}
  for(let i=0;i<w;i+=4)F(x+i,y+8,4,2,Math.floor(i/4)%2?0xf4efe4:c1);ombreR(x,y+10,w,2,.75);}
function vitrine(x,y,w,h,cj,cn){F(x-1,y-1,w+2,h+1,0x3a2a20);for(let j=0;j<h;j++)for(let i=0;i<w;i++)E(x+i,y+j,sh(cj,q(.75+(1-j/h)*.35)),sh(cn,1-j/h*.3));F(x,y+h,w,2,0x5a4a3a);}
function porte(x,y,w,h,c){F(x-1,y-1,w+2,h+1,0x3a2a20);for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x+i,y+j,sh(c,q(.85+(i%5===0?-.15:0)+(j<2?.1:0))));P(x+w-3,y+(h>>1),0xd8b040);}

/* Maison provençale générique */
function maison(x,yb,w,etages,o){o=o||{};
  const toitH=18,etH=24,murH=etages*etH+8,y=yb-murH-toitH;
  bloque(x,y+6,w,toitH+murH-6);
  prop(x,y,w,toitH+murH,yb,()=>{
    toitTuiles(0,0,w,toitH-3);
    const mur=o.mur||0xf0c890;
    for(let j=toitH;j<toitH+murH;j++)for(let i=0;i<w;i++)P(i,j,sh(mur,q(.96+(vn(i+S.ox,j+S.oy,6)-.5)*.12+(R()-.5)*.04+(j<toitH+3?-.12:0))));
    F(0,toitH+murH-10,w,10,sh(mur,.82));F(0,toitH+murH-11,w,1,sh(mur,1.08));
    /* étages */
    const nb=Math.max(1,Math.floor((w-8)/22));const pas=(w)/nb;
    for(let e=1;e<etages;e++){const fy=toitH+4+(e-1)*etH;for(let k=0;k<nb;k++){const fx=Math.round(k*pas+pas/2-5);fenetre(fx,fy,10,13,o.volet===undefined?0x3a7a5a:o.volet,R()<.62);
      if(o.balcons&&e===1)balcon(fx-4,fy+9,18);else if(R()<.5){for(let i=0;i<8;i++)P(fx+1+i,fy+14,[0xe84a5a,0xf4d03a,0x5aa046][R()*3|0]);}}}
    /* rez-de-chaussée : boutique */
    const ry=toitH+murH-etH+2;
    if(o.boutique){store(2,ry-1,w-4,o.store||0xd9443a);
      vitrine(5,ry+11,Math.floor(w/2)-10,etH-14,0x8ab4cc,o.lumBout||0xffd890);porte(Math.floor(w/2)-4,ry+9,9,etH-10,o.porte||0x5a3a20);
      vitrine(Math.floor(w/2)+9,ry+11,w-Math.floor(w/2)-14,etH-14,0x8ab4cc,o.lumBout||0xffd890);
      /* enseigne */
      const lw=largeurTxt(o.boutique,1)+8;F((w-lw)>>1,ry-11,lw,9,0x2a2420);F(((w-lw)>>1)+1,ry-10,lw-2,7,o.enseigne||0x3a3028);txt(w/2,ry-9,o.boutique,0xf4e6c0,1,0xfff0c8);}
    else{porte(Math.floor(w/2)-5,ry+6,10,etH-7,o.porte||0x5a3a20);}
    lanterneMurale(3,ry+4);lanterneMurale(w-6,ry+4);
    ombreR(0,toitH-1,w,2,.65);
  });
  lumiere(x+4,yb-14,26,0xffc070,.6,0);lumiere(x+w-4,yb-14,26,0xffc070,.6,0);
  if(o.boutique)lumiere(x+w/2,yb+6,42,0xffd090,.75,0);
}

/* =====================================================================
   1. LE SOL
   ===================================================================== */
const SOL=new Surf(0,0,W,H);S=SOL;
const QUAI=238;              /* bord du quai nord */
/* ---- la mer ---- */
for(let y=0;y<QUAI;y++)for(let x=0;x<W;x++){const n=vn(x,y*2.4,10),n2=vn(x+50,y,26);let f=.74+n2*.26+(n>.74?.2:n<.24?-.07:0)+(y>QUAI-14?-.1*(1-(QUAI-y)/14):0);P(x,y,sh(0x2a7888,q(f)));}
for(let i=0;i<420;i++){const x=R()*W|0,y=R()*(QUAI-6)|0,l=2+R()*5|0;F(x,y,l,1,0x88c8cc);F(x+1,y+1,l,1,0x1e5a68);}
/* ---- jetée du phare (est) ---- */
F(622,64,30,QUAI-64,0xb8ae98);tex(624,66,26,QUAI-66,0xcfc4aa,.14,4,.06);for(let y=66;y<QUAI;y+=12)F(624,y,26,1,0x9a8e78);F(622,64,2,QUAI-64,0x8a7e68);F(650,64,2,QUAI-64,0x6a604e);
ombreR(652,66,3,QUAI-66,.7);
/* ---- pontons en bois ---- */
const PONTONS=[60,150,240,330];
PONTONS.forEach(px=>{for(let y=120;y<QUAI;y++){for(let i=0;i<12;i++)P(px+i,y,sh(0x9c6a3e,q(.88+((y>>2)%2?.08:-.04)+(i===0||i===11?-.25:0)+(R()-.5)*.06)));if(y%4===0)F(px,y,12,1,0x6a4424);}
  ombreR(px+12,122,2,QUAI-122,.72);[124,160,200].forEach(y=>{F(px-1,y,2,3,0x4a2e18);F(px+11,y,2,3,0x4a2e18);});});
/* ---- barques (pointus) ---- */
function pointu(x,y,L,Wd,coque,bande){ombre(x+Wd/2+3,y+L/2+3,Wd/2+2,L/2,.62);
  for(let j=0;j<L;j++){const t=j/L;const hw=Wd/2*(t<.35?Math.sqrt(t/.35):1-Math.pow((t-.35)/.65,3)*.35);
    for(let i=-Math.ceil(hw);i<=hw;i++){const px=x+Wd/2+i,py=y+j,ai=Math.abs(i);
      P(px,py,ai>hw-.6?0x1e1a18:ai>hw-1.3?bande:ai>hw-2.4?coque:sh(0xb8834e,.92+((i+40)%3===0?-.1:0)+((j%13)<2?-.2:0)));}}
  F(x+Wd/2-3,y+L*.55,6,4,0x8a5a30);F(x+Wd/2-1,y+3,2,4,0xe9e1d0);}
const BQ=[[0x2f6fd6],[0xd9443a],[0x2f9e5c],[0xe8a21c],[0x6a4cb8],[0x1e8aa0]];
PONTONS.forEach((px,k)=>{pointu(px-20,140+(k%2)*10,52+(k*7%11),16,0xf2ede2,BQ[k][0]);pointu(px+15,132+((k+1)%2)*12,58-(k*5%9),17,k%2?0xf6e9c8:0xf2ede2,BQ[(k+3)%6][0]);});
pointu(392,150,60,18,0xf2ede2,0xd9443a);pointu(560,160,50,15,0xf2ede2,0x2f6fd6);
/* ---- le ferry « BATTLE DOCK » amarré à la jetée ---- */
(function(){const x0=410,y0=46,L=208,Hh=58;ombre(x0+L/2+6,y0+Hh/2+8,L/2+4,Hh/2,.6);
  for(let j=0;j<Hh;j++)for(let i=0;i<L;i++){const t=i/L;const hh=Hh/2*(t<.18?Math.sqrt(t/.18)*.9+.1:1);const d=Math.abs(j-Hh/2);if(d>hh)continue;
    const bord=d>hh-1.2,coque=d>hh-4;P(x0+i,y0+j,bord?0x14181e:coque?(d>hh-2?0xc8302a:0x1e2a44):sh(0xeef0ee,q(.95+(vn(i,j,8)-.5)*.06)));}
  /* superstructure */
  F(x0+70,y0+12,104,Hh-24,0xf8f8f4);F(x0+70,y0+12,104,2,0xffffff);F(x0+70,y0+Hh-14,104,2,0xb8bcc0);
  for(let i=0;i<24;i++){FE(x0+74+i*4,y0+16,2,2,0x3a5068,0xffe0a0);FE(x0+74+i*4,y0+Hh-19,2,2,0x3a5068,0xffd890);}
  F(x0+150,y0+22,22,Hh-44,0xdfe2e4);FE(x0+152,y0+24,4,Hh-48,0x2a4058,0xbfe0ff);
  /* cheminée */
  disque(x0+120,y0+Hh/2,8,(x,y,d)=>P(x,y,d>7?0x14181e:d>4.5?0x2f5fa8:0xd9443a));
  /* canots */
  [[90,8],[130,8],[90,Hh-12],[130,Hh-12]].forEach(([a,b])=>{F(x0+a,y0+b,18,4,0xf08a1c);F(x0+a,y0+b,18,1,0xffb050);});
  txt(x0+40,y0+Hh/2-2,'BATTLE DOCK',0x1e2a44,1);
  /* feux de navigation */
  E(x0+3,y0+Hh/2,0xffffff,0xffffff);lumiere(x0+3,y0+Hh/2,30,0xfff0d0,.7);E(x0+L-6,y0+6,0x30d050,0x40ff70);E(x0+L-6,y0+Hh-7,0xd03030,0xff4040);
  lumiere(x0+120,y0+Hh/2,70,0xffd8a0,.55,0);
  /* amarres */
  for(let t=0;t<=1;t+=.02){P(x0+L-10+t*14,y0+10+Math.sin(t*3)*2,0xcbb68a);P(x0+L-10+t*14,y0+Hh-10-Math.sin(t*3)*2,0xcbb68a);}})();
/* ---- quai : margelle ---- */
for(let x=0;x<W;x+=16){tex(x,QUAI,16,8,0xd6cbb2,.15,4,.06);F(x,QUAI,16,1,0xece3cc);F(x+15,QUAI,1,8,0x9a8e78);}F(0,QUAI+8,W,1,0x8a7e68);
for(let x=0;x<W;x+=3)P(x+(R()*2|0),QUAI-2,0xcfeef0);F(0,QUAI-1,W,1,0x1e4a56);
/* ---- dalles (promenade et place) ---- */
function dalles(x0,y0,w,h,base,joint,rowH,minW,maxW){for(let y=y0;y<y0+h;y+=rowH){let x=x0-(((y-y0)/rowH)%2)*(minW>>1);while(x<x0+w){const sw=minW+Math.floor(R()*(maxW-minW));const f=.93+R()*.12;
  const bx=Math.max(x,x0),bw=Math.min(x+sw,x0+w)-bx,bh=Math.min(rowH,y0+h-y);if(bw>0){tex(bx,y,bw,bh,sh(base,f),.12,6,.05);F(bx,y,bw,1,sh(base,f*1.07));F(bx,y+bh-1,bw,1,joint);F(bx+bw-1,y,1,bh,joint);}x+=sw;}}}
dalles(0,QUAI+9,500,440-QUAI-9,0xd6ccb8,0x9e9280,12,16,30);
/* place : grandes dalles en damier + motif autour de la fontaine */
const FX=250,FY=590;
for(let y=440;y<720;y++)for(let x=0;x<500;x++){const gx=Math.floor(x/16),gy=Math.floor((y-440)/16);const j=x%16===0||(y-440)%16===0;
  const dd=Math.sqrt((x-FX)**2+((y-FY)*1.25)**2);let base=(gx+gy)%2?0xddd2bc:0xd2c6ae;
  if(dd<92&&dd>86)base=0xa89270;else if(dd<86&&dd>48){const a=Math.atan2(y-FY,x-FX);base=(Math.floor(a/(Math.PI/12)+24)%2)?0xe8dfca:0xc9b48e;}
  P(x,y,j&&dd>92?0xb3a68c:sh(base,q(.97+(vn(x,y,9)-.5)*.1+(R()-.5)*.04)));}
/* ---- docks (est) : pavés + rails, puis béton ---- */
for(let y=QUAI+9;y<H;y++)for(let x=500;x<540;x++){const r=Math.floor(y/5),off=(r%2)*3,cx=(x+off)%6,cy=y%5;const e=cx===0||cy===4;P(x,y,e?0x4e4a44:sh(0x8a8478,q(.9+(hs((x+off)/6|0,r)-.5)*.25+(cy===0?.12:0)+(cx===5?-.1:0))));}
for(let y=QUAI+9;y<H;y+=7)F(508,y,24,4,0x5a4434);[512,527].forEach(x=>{F(x-1,QUAI+9,3,H,0x4a4e54);F(x-1,QUAI+9,1,H,0xb8c0c8);});
for(let y=QUAI+9;y<H;y++)for(let x=540;x<W;x++)P(x,y,sh(0xb4aea2,q(.95+(vn(x,y,10)-.5)*.16+(R()-.5)*.06+((y%40===0||(x-540)%45===0)?-.12:0))));
for(let y=QUAI+20;y<H;y+=20)F(546,y,3,10,0xe8c22a);
[[600,470,9],[660,700,6],[580,900,7]].forEach(([cx,cy,r])=>ombre(cx,cy,r,r*.5,.82));
/* ---- avenue des palmiers (sud de la place) ---- */
dalles(0,720,500,192,0xcfc3aa,0x9a8e78,10,14,24);
/* ---- boulevard des lumières ---- */
dalles(0,912,500,30,0xc9bda4,0x948872,10,14,24);F(0,941,500,2,0xe0d8c8);F(0,943,500,2,0x7a7468);
tex(0,945,500,58,0x44474c,.16,6,.1);for(let x=10;x<500;x+=30)F(x,973,16,2,0xe8e4d8);
F(0,1003,500,2,0x7a7468);F(0,1005,500,2,0xe0d8c8);dalles(0,1007,500,H-1007,0xc9bda4,0x948872,10,14,24);
[[60,946],[300,946]].forEach(([x])=>{for(let i=0;i<8;i++)F(x+i*7,947,4,54,0xe8e4d8);});

/* =====================================================================
   2. LES ÉLÉMENTS
   ===================================================================== */
/* ---- le phare ---- */
bloque(626,60,22,40);
prop(618,-6,38,108,100,()=>{const cx=19;
  disque(cx,94,14,(x,y,d,dx)=>{if(y<88)return;P(x,y,d>13?0x6a604e:sh(0xc8bca4,q(.9+(dx<0?.08:-.06))));});
  for(let j=24;j<94;j++){const hw=8-(j-24)*.03*1.4;for(let i=-Math.ceil(hw);i<=hw;i++){const band=Math.floor((j-24)/12)%2;let c=band?0xd9443a:0xf4f0e8;P(cx+i,j,sh(c,q(.86+(i<0?.16:0)+(Math.abs(i)>hw-1?-.2:0))));}}
  F(cx-10,22,21,3,0x2a3038);F(cx-7,10,15,12,0x2a3038);FE(cx-5,12,11,8,0xfff0b0,0xffffd0);F(cx-1,12,2,8,0x2a3038);
  for(let i=-6;i<=6;i++)P(cx+i,9-Math.round(Math.sqrt(36-i*i)*.5),0x3a4048);F(cx-9,24,19,1,0x2a3038);for(let i=-9;i<=9;i+=3)F(cx+i,21,1,3,0x2a3038);
  F(cx-2,80,5,10,0x5a3a20);});
lumiere(637,10,120,0xfff0c0,1.2);
[[628,120],[628,180],[646,150],[646,210]].forEach(([x,y])=>bitte(x,y));
/* ---- quai : bittes, cordes, bancs, étals, lampadaires ---- */
PONTONS.forEach(px=>{bitte(px-6,QUAI+5);bitte(px+18,QUAI+5);});
[110,200,290,380,470].forEach(x=>banc(x,QUAI+14));
/* étal de poisson */
function etal(x,y,c){ombre(x+27,y+30,28,6,.68);bloque(x,y,54,28);
  prop(x-2,y-12,58,42,y+28,()=>{const ox=2,oy=12;F(ox,oy,54,26,0x6a4a2c);F(ox,oy,54,2,0x8a6440);F(ox+2,oy+3,50,19,0xd8e8ee);
    for(let i=0;i<14;i++){const fx=ox+4+(i%7)*7,fy=oy+5+(i/7|0)*8;for(let k=0;k<6;k++)P(fx+k,fy+(k===0||k===5?1:0),k<4?0xa8b8c4:0x7a8a96);F(fx+1,fy+1,4,1,0xc8d6de);P(fx+1,fy,0x1e2a30);}
    F(ox,oy+22,54,4,0x4a3420);F(ox+2,oy-12,2,14,0x4a3a2a);F(ox+50,oy-12,2,14,0x4a3a2a);
    for(let k=0;k<28;k++)F(ox-2+k*2,oy-12,2,6,k%2?c:0xf2ede2);F(ox-2,oy-6,58,1,sh(c,.6));});}
etal(26,262,0x2f6fd6);etal(392,262,0xd9443a);
caisse(84,272);caisse(84,284);caisse(96,284);caisse(450,272);caisse(450,284);
[45,135,225,315,405,480].forEach(x=>lampadaire(x,QUAI+82));
bouee(140,QUAI+60);
/* ---- rangée nord : Café du Port, Capitainerie, Vestiaire ---- */
maison(10,440,120,2,{mur:0xf2c48a,boutique:'Cafe du Port',store:0xd9443a,volet:0x2f6f8f,balcons:true});
maison(410,440,92,2,{mur:0xe8a77a,boutique:'Le Vestiaire',store:0x2e6fb8,volet:0x2f5f2f,enseigne:0x1e3050});
/* la CAPITAINERIE : le monument du port (objectif : en devenir le directeur) */
(function(){const x=160,yb=440,w=220,murH=96,toitH=16,y=yb-murH-toitH;bloque(x,y+6,w,toitH+murH-6);bloque(x+90,y-70,40,80);
  prop(x,y-96,w,toitH+murH+96,yb,()=>{const oy=96;
    /* toit zinc */
    for(let j=0;j<toitH;j++)for(let i=0;i<w;i++)P(i,oy+j,sh(0x7e8a96,q(.86+(i%7<1?-.15:0)+(j<2?.15:0)+(vn(i,j,9)-.5)*.12)));
    /* pierre de taille */
    for(let j=oy+toitH;j<oy+toitH+murH;j++)for(let i=0;i<w;i++){const r=Math.floor((j-oy-toitH)/8),off=(r%2)*12;const jt=(j-oy-toitH)%8===7||((i+off)%24===23);
      P(i,j,jt?0xb8a888:sh(0xece2c8,q(.96+(vn(i+S.ox,j,7)-.5)*.12+(R()-.5)*.04)));}
    F(0,oy+toitH,w,4,0xf8f0dc);F(0,oy+toitH+4,w,1,0xa89878);F(0,oy+toitH+42,w,3,0xf8f0dc);F(0,oy+toitH+45,w,1,0xa89878);
    /* fenêtres en arc */
    function arche(ax,ay,aw,ah,lum){for(let j=0;j<ah;j++)for(let i=0;i<aw;i++){const top=j<aw/2?(Math.sqrt(Math.max(0,(aw/2)**2-(aw/2-i-.5)**2))>=aw/2-j):true;if(!top)continue;
      const fr=i<1||i>=aw-1||j>=ah-1||Math.abs(i-aw/2+.5)<.6||(j%8===0&&j>aw/2);const v=sh(0x7fb0cc,q(.78+(1-j/ah)*.35+(i<aw/2?.06:0)));
      if(fr)P(ax+i,ay+j,0x3a3028);else if(lum)E(ax+i,ay+j,v,sh(0xffd080,1-j/ah*.3));else P(ax+i,ay+j,v);}
      F(ax-1,ay+ah,aw+2,2,0xd8ccb0);}
    for(let k=0;k<8;k++){if(k===3||k===4)continue;const ax=10+k*27;arche(ax,oy+toitH+10,12,24,R()<.7);arche(ax,oy+toitH+52,12,30,R()<.8);}
    /* porche */
    arche(84,oy+toitH+46,52,50,true);F(109,oy+toitH+70,2,26,0x3a3028);
    F(78,oy+toitH+38,64,9,0x2a2420);txt(110,oy+toitH+40,'CAPITAINERIE',0xe8c868,1,0xffe080);
    /* la tour de l'horloge */
    const tx=90,tw=40;for(let j=8;j<oy+toitH;j++)for(let i=0;i<tw;i++){const jt=(j%8===7)||((i+(Math.floor(j/8)%2)*10)%20===19);P(tx+i,j,jt?0xb8a888:sh(0xe6dcc0,q(.95+(i<4?.08:i>tw-5?-.12:0)+(R()-.5)*.04)));}
    for(let i=0;i<tw+6;i++){P(tx-3+i,8,0x6a7480);P(tx-3+i,9,0x9aa4ae);}for(let j=0;j<8;j++){const hw=(tw/2+3)*(j/8);F(tx+tw/2-hw,j,hw*2,1,sh(0x5e6a76,1+(j%2)*.1));}
    F(tx+tw/2,-0,1,0,0);
    /* horloge (s'éclaire la nuit) */
    disque(tx+tw/2,36,13,(px,py,d)=>{if(d>12)P(px,py,0x2a2420);else if(d>10.6)P(px,py,0xc8a040);else E(px,py,sh(0xf8f2e2,.95+R()*.05),0xfff4d0);});
    for(let k=0;k<12;k++){const a=k/12*Math.PI*2;P(tx+tw/2+Math.cos(a)*8.5,36+Math.sin(a)*8.5,0x2a2420);}for(let t=0;t<7;t++)P(tx+tw/2,36-t,0x2a2420);for(let t=0;t<5;t++)P(tx+tw/2+t,36+t*.4,0x2a2420);
    arche(tx+14,58,12,22,true);
    /* drapeau */
    F(tx+tw/2,-0,1,1,0);
    /* lanternes du porche */
    lanterneMurale(76,oy+toitH+56);lanterneMurale(141,oy+toitH+56);
    ombreR(0,oy+toitH-1,w,2,.65);
  });
  /* drapeau au sommet */
  prop(x+109,y-120,16,30,yb+1,()=>{F(0,0,1,30,0x4a4a4a);for(let j=0;j<9;j++)for(let i=0;i<12;i++)P(1+i,1+j+Math.round(Math.sin(i/3)*.8),i<4?0x2f4fa8:i<8?0xf4f0e6:0xd9443a);});
  lumiere(x+110,yb+4,70,0xffd080,1.1,0);lumiere(x+110,y-60,40,0xfff0c0,.6);
  for(let k=0;k<5;k++)lumiere(x+20+k*45,yb-50,30,0xffc070,.45,0);})();
/* ---- la place ---- */
/* terrasse du café */
[[26,460],[60,466],[94,460]].forEach(([x,y])=>tableTerrasse(x,y));parasol(26,452,13,0xd9443a);parasol(94,452,13,0xd9443a);parasol(60,458,13,0xf4efe4);
/* la fontaine */
(function(){bloqueRond(FX,FY,40);ombre(FX+5,FY+6,44,20,.7);
  prop(FX-46,FY-62,92,90,FY+20,()=>{const cx=46,cy=62;
    for(let y=-24;y<=26;y++)for(let x=-44;x<=44;x++){const d=Math.sqrt(x*x+(y*1.75)**2);if(d>44)continue;const px=cx+x,py=cy+y;
      if(d>40){P(px,py,sh(0xd8ccb2,q(.9+(y>0?-.1:.08))));if(d>43)P(px,py,0x8a7e68);}
      else if(d>37)P(px,py,y>8?0xb0a488:0xe8dfca);
      else{const n=vn(px*1.4,py*3,6);E(px,py,sh(0x3e9ac0,q(.82+n*.3+(y<0?.08:0))),sh(0x50c8ff,q(.55+n*.4)));}}
    /* vasque centrale */
    for(let y=-9;y<=9;y++)for(let x=-16;x<=16;x++){const d=Math.sqrt(x*x+(y*1.75)**2);if(d>16)continue;P(cx+x,cy-14+y,d>14?0xc8bca4:d>12?0xe8dfca:sh(0x5ab0d8,.95));}
    F(cx-3,cy-14,6,14,0xd8ccb2);F(cx-3,cy-14,2,14,0xece4d0);
    /* jets */
    for(let k=0;k<14;k++){const a=k/14*Math.PI*2;for(let t=0;t<1;t+=.04){const r=t*18,x=cx+Math.cos(a)*r,y=cy-14+Math.sin(a)*r*.57-Math.sin(t*Math.PI)*10;E(x,y,0xe8f8ff,0xb8ecff);}}
    for(let j=0;j<16;j++)E(cx+(j%2?0:1)-0,cy-30+j,0xffffff,0xd8f4ff);E(cx-1,cy-31,0xffffff,0xffffff);E(cx+1,cy-31,0xffffff,0xffffff);});
  lumiere(FX,FY,58,0x60d0ff,.8,0);})();
[[196,548],[304,548],[196,646],[304,646]].forEach(([x,y])=>lampadaire(x,y));
[[124,568],[358,568]].forEach(([x,y])=>banc(x,y));[[124,630],[358,630]].forEach(([x,y])=>banc(x,y));
/* le kiosque à journaux */
(function(){const x=420,y=500;bloque(x,y+12,44,22);ombre(x+24,y+36,26,5,.68);
  prop(x-4,y-14,52,52,y+34,()=>{const ox=4,oy=14;
    F(ox+2,oy+8,40,26,0x2f6a4a);for(let j=0;j<26;j+=2)F(ox+2,oy+8+j,40,1,0x285e40);
    for(let k=0;k<4;k++){F(ox+5+k*9,oy+14,7,9,[0xf4f0e6,0xe8d870,0xf4f0e6,0xd9a0a0][k]);F(ox+6+k*9,oy+16,5,1,0x3a3a3a);F(ox+6+k*9,oy+18,4,1,0x8a8a8a);}
    FE(ox+12,oy+26,20,8,0x8ab4cc,0xffd890);
    for(let j=0;j<10;j++){const hw=24-j*.3;F(ox+22-hw,oy-2+j-12+12,hw*2,1,j<2?0x3a8a5e:sh(0x2f6a4a,1-j*.03));}
    F(ox-2,oy+6,48,3,0x1e4a30);txt(ox+22,oy+1,'JOURNAL',0xf4e6a0,1,0xfff0b0);
    disque(ox+22,oy-12,3,(px,py)=>P(px,py,0x2f6a4a));});
  lumiere(x+22,y+34,34,0xffd090,.7,0);})();
pot(150,452,4);pot(358,452,4);pot(150,710,4);pot(358,710,4);
fleurs(8,520,40,24);fleurs(8,600,40,24);fleurs(452,580,40,24);fleurs(452,650,40,24);
platane(40,700,18);platane(130,720,16);platane(370,720,16);platane(462,712,18);platane(76,560,15);platane(466,474,14);
/* ---- docks : hangars, conteneurs, portique ---- */
function hangar(x,yb,w,n){const toitH=22,murH=92,y=yb-murH-toitH;bloque(x,y+6,w,toitH+murH-6);
  prop(x,y,w,toitH+murH,yb,()=>{for(let j=0;j<toitH;j++)for(let i=0;i<w;i++)P(i,j,sh(0x7a8288,q(.82+(i%6<2?.16:0)+(j<2?.12:0)+(vn(i+S.ox,j+S.oy,9)-.5)*.2)));F(0,toitH-2,w,2,0x3a3e42);
    for(let j=toitH;j<toitH+murH;j++)for(let i=0;i<w;i++){const r=(j-toitH)>>2,off=(r%2)*4;const jt=(j-toitH)%4===3||((i+off)%8===7);P(i,j,jt?0x7a5a48:sh(0xa8523a,q(.92+(hs((i+off)>>3,r+S.oy)-.5)*.22+(vn(i+S.ox,j+S.oy,14)-.5)*.2)));}
    const dw=w-60,dx=30;F(dx-2,toitH+24,dw+4,murH-24,0x5a4a3e);
    for(let j=toitH+26;j<toitH+murH;j++)for(let i=0;i<dw;i++)P(dx+i,j,sh(0x4f7a6a,q(.85+(i%4<1?-.2:i%4===1?.12:0)+(vn(i,j,12)-.5)*.25)));F(dx+dw/2,toitH+26,1,murH-26,0x2a3a34);
    [[8],[w-22]].forEach(([fx])=>{F(fx,toitH+8,14,10,0x2a3038);FE(fx+1,toitH+9,12,8,0x6a90a8,0xffe0a0);F(fx+7,toitH+9,1,8,0x2a3038);});
    const lw=largeurTxt('HANGAR '+n,2)+10;F((w-lw)>>1,toitH+6,lw,14,0xf2ead6);F((w-lw)>>1,toitH+19,lw,1,0x8a7e6a);txt(w/2,toitH+8,'HANGAR '+n,0x3a2a20,2);
    lanterneMurale(dx-8,toitH+30);lanterneMurale(dx+dw+5,toitH+30);ombreR(0,toitH,w,2,.65);});
  lumiere(x+22,yb-6,40,0xffd8a0,.8,0);lumiere(x+w-22,yb-6,40,0xffd8a0,.8,0);}
hangar(548,420,160,1);hangar(548,860,160,2);
function conteneur(x,y,c,etage){const w=46,top=14,face=12;bloque(x,y+top-4-etage*0,w,face+4);
  prop(x,y-etage*face,w,top+face*(etage+1),y+top+face,()=>{for(let e=0;e<=etage;e++){const fy=top+e*face;for(let j=0;j<face;j++)for(let i=0;i<w;i++)P(i,fy+j,sh(c[e%c.length],q(.78+(i%4<1?-.18:i%4===1?.1:0)+(j===0?.15:0)+(vn(i+S.ox,j,8)-.5)*.15)));F(0,fy+face-1,w,1,0x2a2a2a);}
    for(let j=0;j<top;j++)for(let i=0;i<w;i++)P(i,j,sh(c[etage%c.length],q(1+(j%3===0?-.12:0)+(i<1||j<1?.15:0)+(i>=w-1?-.2:0))));});
  ombreR(x+w,y+top-2,4,face+2,.7);}
conteneur(560,450,[0xc8452f,0x2e6fb8],1);conteneur(610,450,[0x2f8a54],0);conteneur(658,446,[0xe0861c,0x6a4cb8,0xc8452f],2);
conteneur(570,500,[0x2e6fb8],0);conteneur(640,520,[0x8a8a8a,0x2f8a54],1);
/* le portique (grue sur rails) */
(function(){const x1=556,x2=700,yb=690,h=120;[x1,x2].forEach(x=>{bloque(x-4,yb-6,10,8);ombre(x+4,yb,10,3,.7);});
  ombreR(x1,yb-40,x2-x1+8,10,.85);
  prop(x1-6,yb-h-10,x2-x1+18,h+12,yb,()=>{const o=6;
    [o,x2-x1+o].forEach(lx=>{for(let j=10;j<h+8;j++){P(lx-2,j,0x8a6a10);P(lx-1,j,0xe8a21c);P(lx,j,0xffc840);P(lx+1,j,0xe8a21c);P(lx+2,j,0xa87810);if(j%10===0)F(lx-2,j,5,1,0x6a5010);}
      F(lx-5,h+6,11,4,0x3a3a3a);F(lx-5,h+6,11,1,0x5a5a5a);});
    for(let i=0;i<x2-x1+6;i++){const yy=10;F(o-3+i,yy,1,8,(i%8<4)?0xe8a21c:0xc88a10);P(o-3+i,yy,0xffd060);P(o-3+i,yy+7,0x6a5010);}
    for(let i=0;i<x2-x1;i+=8){for(let t=0;t<8;t++)P(o+i+t,18+t*.0,0x8a6a10);}
    F(70,4,26,16,0x2a3038);FE(73,7,20,6,0x6a90a8,0xffe0a0);F(70,4,26,1,0x4a5058);
    for(let j=20;j<70;j++)P(83,j,0x2a2a2a);F(76,70,16,6,0x3a3a3a);F(77,76,14,2,0xe8a21c);
    E(o,8,0xd03030,0xff3030);E(x2-x1+o,8,0xd03030,0xff3030);});
  lumiere(x1+70,yb-40,60,0xffe0b0,.6,0);lumiere(x1,yb-h,24,0xff4030,.5);lumiere(x2,yb-h,24,0xff4030,.5);})();
[[600,600],[690,770],[600,1000],[700,470],[620,560],[612,730],[660,900]].forEach(([x,y])=>lampadaire(x,y));
[[560,560],[574,560],[560,572]].forEach(([x,y])=>caisse(x,y));
/* ---- avenue : palmiers ---- */
[20,100,180,260,340,420,490].forEach(x=>palmier(x,756,15));
/* ---- boulevard : Casino, Arcade, Club ---- */
function neon(x,y,s,k,cj,cn){txt(x,y,s,cj,k,cn);}
(function(){/* CASINO art déco */const x=14,yb=912,w=196,toitH=14,murH=110,y=yb-murH-toitH;bloque(x,y+6,w,toitH+murH-6);
  prop(x,y-20,w,toitH+murH+20,yb,()=>{const oy=20;
    for(let j=0;j<toitH;j++)for(let i=0;i<w;i++)P(i,oy+j,sh(0x8a7a6a,q(.9+(j<2?.12:0)+(vn(i,j,7)-.5)*.1)));
    for(let j=oy+toitH;j<oy+toitH+murH;j++)for(let i=0;i<w;i++)P(i,j,sh(0xf4ecdc,q(.96+(vn(i+S.ox,j,8)-.5)*.08+((i%28)<2?-.08:0))));
    /* fronton à gradins */
    for(let k=0;k<4;k++){F(60+k*8,oy-4-k*5+toitH-10,w-120-k*16,6,sh(0xf4ecdc,1-k*.03));F(60+k*8,oy-4-k*5+toitH-10,w-120-k*16,1,0xffffff);}
    /* pilastres or */
    for(let i=0;i<w;i+=28){F(i,oy+toitH,2,murH,0xc8a040);P(i,oy+toitH,0xf0d070);}
    F(0,oy+toitH+50,w,3,0xc8a040);
    /* grande enseigne néon */
    F(40,oy+toitH+8,w-80,24,0x2a1418);F(41,oy+toitH+9,w-82,22,0x3a1a20);
    neon(w/2,oy+toitH+11,'CASINO',3,0xd8b040,0xffd040);
    for(let i=44;i<w-44;i+=4){E(i,oy+toitH+10,0xc8a040,i%8?0xffe080:0xffffff);E(i,oy+toitH+29,0xc8a040,i%8?0xffffff:0xffe080);}
    /* fenêtres hautes cintrées */
    for(let k=0;k<7;k++){const fx=6+k*28;if(fx>36&&fx<w-50)continue;FE(fx+4,oy+toitH+10,16,32,0x8ab4cc,0xffd080);F(fx+11,oy+toitH+10,1,32,0x3a3028);}
    /* marquise lumineuse */
    F(30,oy+toitH+58,w-60,8,0x2a1418);for(let i=32;i<w-32;i+=3)E(i,oy+toitH+59,0xd8c8a0,(i%6)?0xfff0b0:0xffd040);for(let i=32;i<w-32;i+=3)E(i,oy+toitH+64,0xd8c8a0,(i%6)?0xffd040:0xfff0b0);
    ombreR(30,oy+toitH+66,w-60,3,.7);
    /* portes vitrées */
    for(let k=0;k<3;k++){vitrine(54+k*30,oy+toitH+72,24,36,0xa8c4d4,0xffe0a0);F(66+k*30,oy+toitH+72,1,36,0xc8a040);}
    vitrine(8,oy+toitH+72,36,30,0x8ab4cc,0xffc870);vitrine(w-44,oy+toitH+72,36,30,0x8ab4cc,0xffc870);
    /* tapis rouge */
    ombreR(0,oy+toitH-1,w,2,.65);});
  /* tapis rouge + cordons */
  F(x+60,yb,76,10,0x9a1e24);for(let i=0;i<76;i+=2)P(x+60+i,yb,0xb82a30);
  [x+56,x+140].forEach(px=>{F(px,yb+1,3,8,0xc8a040);});
  lumiere(x+w/2,yb-60,90,0xffc860,1.1,0);lumiere(x+w/2,yb+8,70,0xffd070,1,0);lumiere(x+20,yb,40,0xffc870,.6,0);lumiere(x+w-20,yb,40,0xffc870,.6,0);})();
(function(){/* ARCADE */const x=230,yb=912,w=124,toitH=16,murH=96,y=yb-murH-toitH;bloque(x,y+6,w,toitH+murH-6);
  prop(x,y,w,toitH+murH,yb,()=>{for(let j=0;j<toitH;j++)for(let i=0;i<w;i++)P(i,j,sh(0x4a4e6a,q(.9+(j<2?.15:0)+(i%8<1?-.1:0))));
    for(let j=toitH;j<toitH+murH;j++)for(let i=0;i<w;i++)P(i,j,sh(0x3a3c78,q(.95+(vn(i+S.ox,j,6)-.5)*.12+(R()-.5)*.04)));
    for(let j=toitH;j<toitH+murH;j+=12)F(0,j,w,1,0x2e3060);
    F(10,toitH+8,w-20,22,0x14142a);neon(w/2,toitH+12,'ARCADE',2,0x6ad0ff,0x40e0ff);
    for(let i=12;i<w-12;i++){E(i,toitH+9,0xc060d0,0xff50ff);E(i,toitH+28,0xc060d0,0xff50ff);}
    /* écrans de bornes dans la vitrine */
    vitrine(8,toitH+40,w-16,30,0x6a7aa8,0x5a40c0);
    for(let k=0;k<5;k++){const bx=14+k*21;F(bx,toitH+50,14,20,0x1a1a2a);FE(bx+2,toitH+52,10,8,0x40a0c0,[0x40ffa0,0xff6060,0x60c0ff,0xffe040,0xff60ff][k]);}
    porte(w/2-8,toitH+72,16,24,0x2a2a4a);
    /* étoiles néon */
    [[8,toitH+76],[w-14,toitH+76]].forEach(([sx,sy])=>{for(let i=-3;i<=3;i++){E(sx+i,sy,0xf0e070,0xffff60);E(sx,sy+i,0xf0e070,0xffff60);}});
    ombreR(0,toitH-1,w,2,.65);});
  lumiere(x+w/2,yb-70,70,0x60b0ff,1,0);lumiere(x+w/2,yb+6,60,0xb060ff,.9,0);})();
(function(){/* LE CLUB */const x=372,yb=912,w=124,toitH=16,murH=96,y=yb-murH-toitH;bloque(x,y+6,w,toitH+murH-6);
  prop(x,y,w,toitH+murH,yb,()=>{for(let j=0;j<toitH;j++)for(let i=0;i<w;i++)P(i,j,sh(0x3a2a2e,q(.9+(j<2?.15:0))));
    for(let j=toitH;j<toitH+murH;j++)for(let i=0;i<w;i++){const r=(j-toitH)>>2,off=(r%2)*4;const jt=(j-toitH)%4===3||((i+off)%8===7);P(i,j,jt?0x2a1c1e:sh(0x5a2e34,q(.92+(hs((i+off)>>3,r)-.5)*.2)));}
    F(14,toitH+10,w-28,24,0x140a10);neon(w/2,toitH+15,'LE CLUB',2,0xe070b0,0xff5ac8);
    for(let i=16;i<w-16;i++){if(i%3)continue;E(i,toitH+11,0x9060c0,0xb070ff);E(i,toitH+32,0x9060c0,0xb070ff);}
    for(let k=0;k<4;k++){if(k===1||k===2)continue;const fx=12+k*28;FE(fx,toitH+42,16,20,0x6a5a8a,0xff70c0);F(fx+8,toitH+42,1,20,0x2a1c1e);}
    porte(w/2-10,toitH+60,20,36,0x1a1014);F(w/2-14,toitH+56,28,3,0x9a7a40);
    /* corde rouge + videur absent */
    ombreR(0,toitH-1,w,2,.65);});
  F(x+w/2-20,yb+2,3,8,0xc8a040);F(x+w/2+18,yb+2,3,8,0xc8a040);for(let i=0;i<38;i++)P(x+w/2-18+i,yb+4+Math.sin(i/38*Math.PI)*2,0xb02030);
  lumiere(x+w/2,yb-70,70,0xff50c0,1,0);lumiere(x+w/2,yb+6,50,0xc060ff,.8,0);})();
[40,140,250,360,470].forEach(x=>lampadaire(x,938));
[[90,1020],[200,1020],[320,1020],[430,1020]].forEach(([x,y])=>palmier(x,y,14));
/* voitures garées */
function voiture(x,y,c){ombre(x+16,y+14,18,4,.62);bloque(x,y+2,32,12);
  prop(x,y-4,32,20,y+14,()=>{const oy=4;for(let j=0;j<14;j++)for(let i=0;i<32;i++){const e=(i<2||i>29)&&(j<2||j>11);if(e)continue;P(i,oy+j,sh(c,q(.9+(j<3?.15:j>10?-.2:0))));}
    F(8,oy+2,14,10,0x2a3a48);F(9,oy+3,12,3,0x6a8aa0);F(11,oy+3,8,8,sh(c,1.05));FE(0,oy+3,2,2,0xfff2c0,0xffffe0);FE(0,oy+9,2,2,0xfff2c0,0xffffe0);FE(30,oy+3,2,2,0xd03030,0xff4040);FE(30,oy+9,2,2,0xd03030,0xff4040);
    F(4,oy-1,6,2,0x1a1a1a);F(22,oy-1,6,2,0x1a1a1a);F(4,oy+13,6,2,0x1a1a1a);F(22,oy+13,6,2,0x1a1a1a);});}
voiture(140,950,0xd9443a);voiture(196,950,0x2e6fb8);voiture(380,950,0xf0c020);voiture(240,984,0xe8e4dc);voiture(420,984,0x2f8a54);
/* limites du monde : la mer et les bords */
bloque(0,0,W,QUAI+2);PONTONS.forEach(px=>bloque(px,110,12,QUAI-108,0));bloque(624,64,26,QUAI-62,0);bloque(0,H-2,W,2);bloque(0,0,2,H);bloque(W-2,0,2,H);
bloque(626,60,22,40);[[628,120],[628,180],[646,150],[646,210]].forEach(([x,y])=>bloque(x-3,y-2,6,4));

/* =====================================================================
   3. NUIT : carte de lumière + conversion des surfaces
   ===================================================================== */
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>v/16);
const LR=new Float32Array(W*H),LG=new Float32Array(W*H),LB=new Float32Array(W*H);
LUMIERES.forEach(l=>{const r=l.r,cr=((l.c>>16)&255)/255,cg=((l.c>>8)&255)/255,cb=(l.c&255)/255;
  for(let y=Math.max(0,Math.floor(l.y-r));y<Math.min(H,l.y+r);y++)for(let x=Math.max(0,Math.floor(l.x-r));x<Math.min(W,l.x+r);x++){
    const d=Math.sqrt((x-l.x)**2+((y-l.y)*1.35)**2)/r;if(d>=1)continue;let v=(1-d)**1.7*l.f;
    v=Math.floor(v*11+BAYER[(y&3)*4+(x&3)])/11;              /* paliers tramés : lumière « pixel art » */
    const i=y*W+x;LR[i]+=v*cr;LG[i]+=v*cg;LB[i]+=v*cb;}});
const AMB=[.2,.25,.44];
function versCanvas(s,nuit){const cv=document.createElement('canvas');cv.width=s.w;cv.height=s.h;const cx=cv.getContext('2d');const id=cx.createImageData(s.w,s.h),d=id.data;
  for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){const i=(y*s.w+x)*4;if(!s.c[i+3])continue;d[i+3]=255;
    if(!nuit){d[i]=s.c[i];d[i+1]=s.c[i+1];d[i+2]=s.c[i+2];continue;}
    if(s.e[i+3]){d[i]=s.e[i];d[i+1]=s.e[i+1];d[i+2]=s.e[i+2];continue;}
    const wx=Math.min(W-1,Math.max(0,s.ox+x)),wy=Math.min(H-1,Math.max(0,s.oy+Math.min(y,s.h-1))),k=wy*W+wx;
    d[i]=s.c[i]*(AMB[0]+LR[k]*1.05);d[i+1]=s.c[i+1]*(AMB[1]+LG[k]);d[i+2]=s.c[i+2]*(AMB[2]+LB[k]*.9);}
  cx.putImageData(id,0,0);return cv;}
/* étalonnage de jour : lumière chaude */
function etalonneJour(s){for(let i=0;i<s.c.length;i+=4){if(!s.c[i+3])continue;s.c[i]=Math.min(255,s.c[i]*1.04);s.c[i+2]=s.c[i+2]*.95;}}
etalonneJour(SOL);PROPS.forEach(p=>etalonneJour(p.s));
const SOL_J=versCanvas(SOL,false),SOL_N=versCanvas(SOL,true);
PROPS.forEach(p=>{p.j=versCanvas(p.s,false);p.n=versCanvas(p.s,true);p.x=p.s.ox;p.y=p.s.oy;p.s=null;});

/* =====================================================================
   4. PERSONNAGES
   ===================================================================== */
const SPR_FACE=["......oooooo......","....ooHHHhhhoo....","...oHHHhhhhhhho...","..ohHhhhhhhhhhdo..","..ohhhhhhhhhhhdo..",".ohhhhhhhhhhhhhdo.",".ohhdslllsshhhddo.",".ohdsllssssssShdo.",".ohsswesssswesSho.",".odsseesssseesSdo.","..osbssssssssbSo..","..oSssssmmsssSSo..","...oSSsssssSSSo...","....ooSSSSSSoo....",".......oSSo.......","....oovvvttvvvoo..","...otvvvvttvvvvTo.","..ottvvvvvvvvvVTTo","..ottrrrrrrrrrrTTo","..olsvvvvvvvvvVSSo","..olsvvvvvvvvvVSSo","..osSrrrrrrrrrrSSo","...oovvvvvvvvVVoo.","...oppppppppPPPo..","...opppPoopppPPo..","...opppPo.oppPPo..","...orrrPo.orrPPo..","...opppPo.oppPPo..","...okkkko.okkkKo..","...ooooo..ooooo..."];
const SPR_DOS=SPR_FACE.map((r,j)=>{if(j>=6&&j<=11)return j<11?r.replace(/[slSwemb]/g,'h').replace(/^(\.o)h/,'$1h'):"..ohhhhhhhhhhhdo..";if(j===12)return "...oSSsssssSSSo...";if(j===15||j===16)return r.replace(/t/g,'v').replace('T','T');return r;});
const PAL0={o:0x2b1d1a,h:0x6b3e26,H:0x9a6038,d:0x4a2818,s:0xf3c7a0,S:0xd99a74,l:0xfde0c4,w:0xffffff,e:0x2b1d1a,b:0xf0a090,m:0x9a4a3a,t:0x2c4a7a,T:0x1e3458,v:0xf5cf2a,V:0xcc9e14,r:0xeef4f6,p:0x2c3e64,P:0x1e2c48,k:0x2a2420,K:0x5a4e44};
const TEINTS={clair:{},mat:{s:0xc98a5e,S:0xa06840,l:0xdda07a,b:0xc87060},fonce:{s:0x8a5636,S:0x6a3e24,l:0xa06a48,b:0x9a5040}};
const CHEV={brun:{},noir:{h:0x2a1c18,H:0x4a3428,d:0x16100c},blond:{h:0xd8a848,H:0xf0cc70,d:0xa87a28},roux:{h:0xb8582a,H:0xdc7c44,d:0x843a18}};
const TENUE={jaune:{},orange:{v:0xf07a1e,V:0xc05810},blanc:{v:0xf2efe6,V:0xc8c2b6,r:0x2f6fd6,t:0x2f6fd6,T:0x1e4a9a},vert:{v:0x3aa860,V:0x267a44},rouge:{v:0xd9443a,V:0xa42e26,r:0xf2efe6,p:0x3a3a3a,P:0x262626},bleu:{v:0x2f6fd6,V:0x1e4a9a,r:0xf2efe6}};
/* 4 directions × 3 poses (repos, pas gauche, pas droit), jour et nuit */
function feuille(pal){const P0=Object.assign({},PAL0,pal);const out={};
  ['bas','haut','gauche','droite'].forEach(dir=>{out[dir]=[0,1,2].map(pose=>{const base=dir==='haut'?SPR_DOS:SPR_FACE;
    const cv=document.createElement('canvas');cv.width=18;cv.height=31;const c=cv.getContext('2d');
    base.forEach((row,j)=>{for(let i=0;i<18;i++){let ch=row[i];if(ch==='.')continue;
      if(j===8&&dir==='gauche')ch=ch==='w'?'e':ch==='e'?'w':ch;
      let yy=j;const gaucheJambe=i<9;
      if(j>=23&&pose){if((pose===1&&gaucheJambe)||(pose===2&&!gaucheJambe))yy=j-1;}
      if(j<23&&pose)yy=j+0;
      c.fillStyle='#'+P0[ch].toString(16).padStart(6,'0');c.fillRect(i,yy+(pose&&j<23?0:0)+1,1,1);}});
    return cv;});});
  return out;}
function teinteNuit(cv){const n=document.createElement('canvas');n.width=cv.width;n.height=cv.height;const c=n.getContext('2d');c.drawImage(cv,0,0);
  const id=c.getImageData(0,0,n.width,n.height),d=id.data;for(let i=0;i<d.length;i+=4){d[i]*=.55;d[i+1]*=.58;d[i+2]*=.72;}c.putImageData(id,0,0);return n;}
function creerPerso(pal,x,y){const f=feuille(pal);const fn={};Object.keys(f).forEach(k=>fn[k]=f[k].map(teinteNuit));
  return {x,y,dir:'bas',pas:0,t:0,f,fn,vx:0,vy:0,cible:null,attente:R()*3};}
const pnj=(t,c,v)=>Object.assign({},TEINTS[t],CHEV[c],TENUE[v]);

/* =====================================================================
   5. LE JEU : boucle, caméra, commandes tactiles
   ===================================================================== */
const ecran=document.getElementById('ecran'),ctx=ecran.getContext('2d');
let DPR=1,VW=0,VH=0,ECH=2;
function taille(){DPR=Math.min(3,window.devicePixelRatio||1);VW=innerWidth;VH=innerHeight;ecran.width=Math.round(VW*DPR);ecran.height=Math.round(VH*DPR);
  ECH=Math.max(2,Math.round(Math.min(VW,VH)/200));}
addEventListener('resize',taille);taille();

const SPAWN={x:250,y:676};
const moi=creerPerso({},+Q.get('x')||SPAWN.x,+Q.get('y')||SPAWN.y);
try{const sv=JSON.parse(localStorage.getItem('bdl.pix.v2')||'{}');if(sv.pseudo)document.getElementById('pseudo').textContent=sv.pseudo;}catch(e){}
const PNJ=[
  creerPerso(pnj('clair','noir','rouge'),130,320),creerPerso(pnj('clair','blond','blanc'),300,300),creerPerso(pnj('fonce','noir','vert'),210,500),
  creerPerso(pnj('mat','roux','orange'),330,690),creerPerso(pnj('fonce','noir','jaune'),600,640),creerPerso(pnj('mat','noir','bleu'),120,940),
  creerPerso(pnj('clair','roux','vert'),400,930),creerPerso(pnj('mat','blond','rouge'),60,600),creerPerso(pnj('fonce','blond','blanc'),620,760),creerPerso(pnj('clair','brun','orange'),450,320)];
PNJ.forEach(p=>p.zone={x:p.x-70,y:p.y-50,w:140,h:100});

function libre(x,y){/* pieds : petite boîte 8×3 */for(let j=-2;j<=0;j++)for(let i=-4;i<=4;i+=2){const px=Math.round(x+i),py=Math.round(y+j);if(px<0||py<0||px>=W||py>=H||BLOQUE[py*W+px])return false;}return true;}
function bouger(p,dx,dy){if(dx&&libre(p.x+dx,p.y))p.x+=dx;if(dy&&libre(p.x,p.y+dy))p.y+=dy;}

/* commandes : joystick flottant au pouce + clavier */
const joy=document.getElementById('joy'),joyI=joy.firstElementChild;let doigt=null,jx=0,jy=0;const CLAV={};
ecran.addEventListener('pointerdown',e=>{if(doigt!==null)return;doigt={id:e.pointerId,x:e.clientX,y:e.clientY};joy.style.display='block';joy.style.left=e.clientX+'px';joy.style.top=e.clientY+'px';jx=jy=0;ecran.setPointerCapture(e.pointerId);});
ecran.addEventListener('pointermove',e=>{if(!doigt||e.pointerId!==doigt.id)return;let dx=e.clientX-doigt.x,dy=e.clientY-doigt.y;const d=Math.hypot(dx,dy),m=44;if(d>m){dx*=m/d;dy*=m/d;}jx=dx/m;jy=dy/m;joyI.style.transform='translate('+dx+'px,'+dy+'px)';});
const lacher=e=>{if(!doigt||e.pointerId!==doigt.id)return;doigt=null;jx=jy=0;joy.style.display='none';joyI.style.transform='';};
ecran.addEventListener('pointerup',lacher);ecran.addEventListener('pointercancel',lacher);
addEventListener('keydown',e=>{CLAV[e.key]=1;});addEventListener('keyup',e=>{CLAV[e.key]=0;});

/* jour / nuit : heure de Paris, ou forcé avec le bouton */
let force=Q.get('nuit')==='1'?1:Q.get('nuit')==='0'?0:null;
function nuitDuMoment(){if(force!==null)return force;const h=new Date().getHours()+new Date().getMinutes()/60;
  if(h>=21||h<6)return 1;if(h>=19)return (h-19)/2;if(h<8)return 1-(h-6)/2;return 0;}
let NUIT=nuitDuMoment(),nuitCible=NUIT;
const btH=document.getElementById('heure');function majBt(){btH.textContent=nuitCible>.5?'☀':'☾';}majBt();
btH.addEventListener('click',()=>{force=nuitCible>.5?0:1;nuitCible=force;majBt();});

/* étincelles sur l'eau, mouettes */
const ETINC=[];for(let i=0;i<260;i++){const x=R()*W,y=R()*(QUAI-8);let ok=true;PONTONS.forEach(px=>{if(x>px-24&&x<px+36&&y>120)ok=false;});if(x>405&&x<656&&y>40&&y<108)ok=false;if(x>618&&x<656)ok=false;if(ok)ETINC.push({x:x|0,y:y|0,p:R()*6.28});}
const MOUETTES=[];for(let i=0;i<6;i++)MOUETTES.push({x:R()*W,y:R()*200,vx:(R()<.5?-1:1)*(8+R()*10),ph:R()*6});

/* noms des lieux */
const LIEUX=[{n:'Le Vieux Port',t:y=>y<QUAI+80},{n:'Les Docks',t:(y,x)=>x>500},{n:'Boulevard des Lumières',t:y=>y>780},{n:'La Place du Port',t:()=>true}];
let lieuCourant='',lieuT=0;const elLieu=document.getElementById('lieu'),elNom=document.getElementById('lieuNom');

let cam={x:moi.x,y:moi.y},avant=performance.now();
function boucle(t){const dt=Math.min(.05,(t-avant)/1000);avant=t;
  /* déplacement du joueur */
  let mx=jx,my=jy;if(CLAV.ArrowLeft||CLAV.q||CLAV.a)mx=-1;if(CLAV.ArrowRight||CLAV.d)mx=1;if(CLAV.ArrowUp||CLAV.z||CLAV.w)my=-1;if(CLAV.ArrowDown||CLAV.s)my=1;
  const mg=Math.hypot(mx,my);const vit=58;
  if(mg>.15){const k=Math.min(1,mg)/mg;bouger(moi,mx*k*vit*dt,my*k*vit*dt);moi.dir=Math.abs(mx)>Math.abs(my)?(mx<0?'gauche':'droite'):(my<0?'haut':'bas');moi.t+=dt*Math.min(1,mg)*8;moi.pas=1+Math.floor(moi.t)%2;}else{moi.pas=0;}
  /* PNJ : flânerie */
  PNJ.forEach(p=>{if(!p.cible){p.attente-=dt;p.pas=0;if(p.attente<=0){p.cible={x:p.zone.x+R()*p.zone.w,y:p.zone.y+R()*p.zone.h};p.attente=1+R()*4;}return;}
    const dx=p.cible.x-p.x,dy=p.cible.y-p.y,d=Math.hypot(dx,dy);if(d<2){p.cible=null;return;}
    const ox=p.x,oy=p.y;bouger(p,dx/d*28*dt,dy/d*28*dt);if(Math.abs(p.x-ox)+Math.abs(p.y-oy)<.05){p.cible=null;return;}
    p.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?'gauche':'droite'):(dy<0?'haut':'bas');p.t+=dt*5;p.pas=1+Math.floor(p.t)%2;});
  /* nuit progressive */
  nuitCible=nuitDuMoment();NUIT+=(nuitCible-NUIT)*Math.min(1,dt*2.5);
  /* caméra */
  const vwA=VW/ECH,vhA=VH/ECH;cam.x+=(moi.x-cam.x)*Math.min(1,dt*6);cam.y+=(moi.y-12-cam.y)*Math.min(1,dt*6);
  let cx=Math.max(0,Math.min(W-vwA,cam.x-vwA/2)),cy=Math.max(-40,Math.min(H-vhA,cam.y-vhA/2));
  const pxD=1/(ECH*DPR);cx=Math.round(cx/pxD)*pxD;cy=Math.round(cy/pxD)*pxD;
  /* dessin */
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=NUIT>.5?'#0a1422':'#2a7888';ctx.fillRect(0,0,ecran.width,ecran.height);
  ctx.setTransform(ECH*DPR,0,0,ECH*DPR,-cx*ECH*DPR,-cy*ECH*DPR);ctx.imageSmoothingEnabled=false;
  const vx0=cx-4,vy0=cy-4,vx1=cx+vwA+4,vy1=cy+vhA+4;
  const sx=Math.max(0,Math.floor(vx0)),sy=Math.max(0,Math.floor(vy0)),sw=Math.min(W,Math.ceil(vx1))-sx,shh=Math.min(H,Math.ceil(vy1))-sy;
  if(NUIT<.999)ctx.drawImage(SOL_J,sx,sy,sw,shh,sx,sy,sw,shh);
  if(NUIT>.001){ctx.globalAlpha=NUIT;ctx.drawImage(SOL_N,sx,sy,sw,shh,sx,sy,sw,shh);ctx.globalAlpha=1;}
  /* étincelles */
  const tt=t/1000;ETINC.forEach(e=>{if(e.x<vx0||e.x>vx1||e.y<vy0||e.y>vy1)return;const v=Math.sin(tt*2.2+e.p);if(v>.82){ctx.fillStyle=NUIT>.5?'rgba(255,220,150,.75)':'#ffffff';ctx.fillRect(e.x,e.y,v>.95?2:1,1);}});
  /* tri par profondeur */
  const liste=[];PROPS.forEach(p=>{if(p.x>vx1||p.y>vy1||p.x+p.j.width<vx0||p.y+p.j.height<vy0)return;liste.push({b:p.base,p});});
  [moi].concat(PNJ).forEach(c=>{if(c.x<vx0-20||c.x>vx1+20||c.y<vy0||c.y>vy1+40)return;liste.push({b:c.y,c});});
  liste.sort((a,b)=>a.b-b.b);
  liste.forEach(o=>{if(o.p){const p=o.p;if(NUIT<.999)ctx.drawImage(p.j,p.x,p.y);if(NUIT>.001){ctx.globalAlpha=NUIT;ctx.drawImage(p.n,p.x,p.y);ctx.globalAlpha=1;}}
    else{const c=o.c,fr=c.f[c.dir][c.pas],frn=c.fn[c.dir][c.pas],bob=c.pas?0:0;
      ctx.fillStyle='rgba(0,0,0,'+(.28-NUIT*.1)+')';ctx.fillRect(Math.round(c.x)-6,Math.round(c.y)-1,13,2);ctx.fillRect(Math.round(c.x)-5,Math.round(c.y)-2,11,4);
      const X=Math.round(c.x)-9,Y=Math.round(c.y)-31+bob;if(NUIT<.999)ctx.drawImage(fr,X,Y);if(NUIT>.001){ctx.globalAlpha=NUIT;ctx.drawImage(frn,X,Y);ctx.globalAlpha=1;}}});
  /* mouettes */
  MOUETTES.forEach(m=>{m.x+=m.vx*dt;if(m.x<-20)m.x=W+20;if(m.x>W+20)m.x=-20;const a=Math.sin(tt*6+m.ph)>0?-1:0;ctx.fillStyle=NUIT>.5?'#9aa4b8':'#f6f6f2';const x=Math.round(m.x),y=Math.round(m.y+Math.sin(tt+m.ph)*4);
    ctx.fillRect(x,y,1,1);ctx.fillRect(x+1,y+a,2,1);ctx.fillRect(x+3,y,2,1);ctx.fillRect(x+5,y+a,2,1);ctx.fillRect(x+7,y,1,1);});
  /* halos de nuit */
  if(NUIT>.02){ctx.globalCompositeOperation='lighter';LUMIERES.forEach(l=>{if(!l.halo||l.x<vx0-80||l.x>vx1+80||l.y<vy0-80||l.y>vy1+80)return;const r=l.r*.45;const gr=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,r);
      const c='rgba('+((l.c>>16)&255)+','+((l.c>>8)&255)+','+(l.c&255)+',';gr.addColorStop(0,c+(.42*NUIT*l.halo)+')');gr.addColorStop(.35,c+(.12*NUIT*l.halo)+')');gr.addColorStop(1,c+'0)');ctx.fillStyle=gr;ctx.fillRect(l.x-r,l.y-r,r*2,r*2);});
    ctx.globalCompositeOperation='source-over';}
  /* nom du lieu */
  const L=LIEUX.find(z=>z.t(moi.y,moi.x)).n;if(L!==lieuCourant){lieuCourant=L;elNom.textContent=L;elLieu.style.opacity=1;lieuT=t;}if(t-lieuT>2600)elLieu.style.opacity=0;
  requestAnimationFrame(boucle);}
document.body.dataset.pret='1';
requestAnimationFrame(boucle);
})();
