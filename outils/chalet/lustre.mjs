#!/usr/bin/env node
/* =====================================================================
   lustre.mjs — lustre d'hiver de la salle commune (#403)
   ---------------------------------------------------------------------
   Échelle en bois flotté pendue à plat, vue un peu d'en dessous ; un seul
   cordage de marine s'y enroule sans régularité et passe d'un montant à
   l'autre à mi-chemin ; cinq fausses lampes de mineur luisantes, halo
   incandescent entre blanc chaud et jaune. Dessin original, 1000 × 350.
     node outils/chalet/lustre.mjs && node outils/chalet/matricer.mjs lustre
   ===================================================================== */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SORTIE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'medias', 'univers');
let g=71; const h=()=>{g=(g*16807)%2147483647;return g/2147483647}; const f=(x)=>+x.toFixed(1);
const W=1000,H=350,CX=500,HOR=620,U=290;                          // œil plus bas que le lustre : le dessous des poutres se voit
const P=(x,y,z)=>{const s=U/(1+z*0.17);return [CX+x*s,HOR-y*s]};  // x droite, y haut, z fond
const pt=(a)=>a.map(p=>`${f(p[0])} ${f(p[1])}`).join('L'); const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
let o='';

const rondin=(p,q,r,tn=[31,17,56],seg=26)=>{                        // bois flotté : bord irrégulier, bandes éclairées par le haut, gerces, nœuds
 const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,a1=h()*6,a2=h()*6,a3=h()*6,bout=(t)=>Math.min(1,0.55+Math.min(t,1-t)*l/r*0.4);
 const ax=(t)=>Math.sin(a1+t*l/70)*r*0.16+Math.sin(a2+t*l/27)*r*0.07, ra=(t)=>r*bout(t)*(1+0.1*Math.sin(a3+t*l/42)+0.05*Math.sin(a1+t*l/15));
 const at=(t,v)=>{const e=ax(t)+ra(t)*v;return [p[0]+dx*t+nx*e,p[1]+dy*t+ny*e]}; const S=ny>=0?1:-1;
 const ligne=(v,t0=0,t1=1)=>Array.from({length:seg+1},(_,i)=>at(t0+(t1-t0)*i/seg,v));
 let s=`<path d="M${pt([...ligne(-1),...ligne(1).reverse()])}Z" fill="hsl(${tn[0]} ${tn[1]}% ${tn[2]*0.55}%)" stroke="hsl(26 26% 16%)" stroke-width="2.2" stroke-linejoin="round"/>`;
 for(let k=0;k<15;k++){const v=-0.93+k*1.86/14,u=v*S,lum=tn[2]*(u<-0.35?1.12-(-0.35-u)*0.35:1.12-(u+0.35)*0.62);
  s+=`<path d="M${pt(ligne(v,0.004,0.996))}" fill="none" stroke="hsl(${tn[0]} ${tn[1]}% ${f(lum)}%)" stroke-width="${f(r*0.17)}" stroke-linejoin="round"/>`;}
 for(let k=0;k<l/9;k++){const v=h()*1.8-0.9,t0=h()*0.9,t1=Math.min(0.99,t0+(20+h()*110)/l),cl=h()<0.35;s+=`<path d="M${pt(ligne(v,t0,t1))}" fill="none" stroke="hsl(${cl?38:26} ${cl?22:28}% ${cl?80:24}% / ${f(0.25+h()*0.4)})" stroke-width="${f(0.6+h()*1.1)}" stroke-linecap="round"/>`;}
 for(let k=0;k<Math.max(1,l/260);k++){const t=0.08+h()*0.84,[x,y]=at(t,(h()-0.5)*0.8);s+=`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(Math.atan2(dy,dx)*57.3)})"><ellipse rx="${f(r*0.5)}" ry="${f(r*0.27)}" fill="none" stroke="hsl(26 26% 30% / .8)" stroke-width="1.3"/><ellipse rx="${f(r*0.28)}" ry="${f(r*0.15)}" fill="hsl(24 30% 19%)"/></g>`;}
 return s};
const chaine=(p,q,w=5)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(2,Math.round(l/(w*1.75))),r=Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI;let s='';for(let i=0;i<n;i++){const [x,y]=mix(p,q,(i+.5)/n);s+=i%2?`<path d="M${f(-w*1.1)} 0H${f(w*1.1)}" transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})" stroke="hsl(220 6% 16%)" stroke-width="${f(w*.5)}" stroke-linecap="round"/>`:`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><rect x="${f(-w*1.2)}" y="${f(-w*.62)}" width="${f(w*2.4)}" height="${f(w*1.24)}" rx="${f(w*.62)}" fill="none" stroke="hsl(220 8% 9%)" stroke-width="${f(w*.46)}"/><path d="M${f(-w*.6)} ${f(-w*.66)}H${f(w*.5)}" stroke="hsl(215 12% 48%)" stroke-width="${f(w*.16)}"/></g>`}return s};
let L=`<g id="lanterne"><ellipse cy="84" rx="128" ry="128" fill="url(#halo)"/>
<path d="M0 0a9 9 0 1 1 .1 0" transform="translate(0 16)" fill="none" stroke="hsl(24 14% 16%)" stroke-width="3.4"/>
<path d="M-27 62C-40 40-26 20 0 19S40 40 27 62" fill="none" stroke="hsl(24 14% 18%)" stroke-width="3"/>
<path d="M-8 20h16l3 10h-22Z" fill="url(#metal)" stroke="#1a1410" stroke-width="1.2"/><path d="M-19 42C-17 32-10 29 0 29s17 3 19 13Z" fill="url(#metal)" stroke="#1a1410" stroke-width="1.4"/>
<g fill="#140d08"><ellipse cx="-9" cy="37" rx="2" ry="2.6"/><ellipse cy="36" rx="2.3" ry="2.8"/><ellipse cx="9" cy="37" rx="2" ry="2.6"/></g>
<path d="M-29 51l8-9h42l8 9Z" fill="url(#metal)" stroke="#1a1410" stroke-width="1.4"/><rect x="-23" y="51" width="46" height="7" rx="1.5" fill="url(#metal)" stroke="#1a1410" stroke-width="1.2"/>
<path d="M-19 58C-25 74-25 92-19 106H19C25 92 25 74 19 58Z" fill="url(#verre)" stroke="hsl(36 60% 40%)" stroke-width="1"/>
<ellipse cy="86" rx="13" ry="18" fill="url(#feu)"/><path d="M0 66C7 77 9 84 8 91a8 8 0 0 1-16 0C-9 84-5 78 0 66Z" fill="hsl(46 100% 82%)"/><path d="M0 78c4 6 4.500 9 4 13a4 4 0 0 1-8 0c-.5-4 1-7 4-13Z" fill="#fff"/><path d="M-4 98h8v8h-8Z" fill="hsl(30 30% 20%)"/>
<path d="M-14 62C-19 76-19 90-14 103" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round"/>
<g fill="none" stroke="hsl(26 16% 19%)" stroke-width="2.4"><path d="M-23 57V108M23 57V108M-9 58C-12 76-12 90-9 107M9 58C12 76 12 90 9 107"/><path d="M-24 83H24" stroke-width="2.8"/></g>
<rect x="-25" y="105" width="50" height="7" rx="2" fill="url(#metal)" stroke="#1a1410" stroke-width="1.2"/><path d="M-27 112h54l2 8q0 5-6 5h-46q-6 0-6-5Z" fill="url(#metal)" stroke="#1a1410" stroke-width="1.5"/><path d="M-26 114.600h52" stroke="hsl(46 90% 88% / .7)" stroke-width="1.3"/><path d="M-20 49.500h40M-15 40c2-6 7-8 12-8.500" fill="none" stroke="hsl(46 90% 90% / .75)" stroke-width="1.5" stroke-linecap="round"/>
<circle cx="26" cy="118.500" r="3.400" fill="url(#metal)" stroke="#1a1410"/><ellipse cy="85" rx="44" ry="46" fill="url(#bloom)"/></g>`;
const def=`<defs><filter id="use" x="-2%" y="-10%" width="104%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="2" seed="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="5"/></filter>
<radialGradient id="halo"><stop offset="0" stop-color="hsl(48 100% 88% / .95)"/><stop offset="0.14" stop-color="hsl(47 100% 80% / .72)"/><stop offset="0.3" stop-color="hsl(45 100% 72% / .42)"/><stop offset="0.5" stop-color="hsl(43 100% 66% / .2)"/><stop offset="0.74" stop-color="hsl(41 100% 62% / .07)"/><stop offset="1" stop-color="hsl(40 100% 60% / 0)"/></radialGradient><radialGradient id="bloom"><stop offset="0" stop-color="hsl(50 100% 95% / .95)"/><stop offset="0.3" stop-color="hsl(48 100% 86% / .6)"/><stop offset="0.65" stop-color="hsl(46 100% 74% / .2)"/><stop offset="1" stop-color="hsl(44 100% 70% / 0)"/></radialGradient>
<radialGradient id="feu"><stop offset="0" stop-color="hsl(52 100% 94%)"/><stop offset="0.55" stop-color="hsl(47 100% 76% / .85)"/><stop offset="1" stop-color="hsl(44 100% 66% / 0)"/></radialGradient>
<linearGradient id="verre"><stop offset="0" stop-color="hsl(41 95% 62% / .85)"/><stop offset="0.5" stop-color="hsl(49 100% 86% / .92)"/><stop offset="1" stop-color="hsl(40 92% 58% / .85)"/></linearGradient>
<linearGradient id="metal"><stop offset="0" stop-color="hsl(26 22% 15%)"/><stop offset="0.14" stop-color="hsl(29 30% 36%)"/><stop offset="0.25" stop-color="hsl(38 48% 72%)"/><stop offset="0.31" stop-color="hsl(46 80% 93%)"/><stop offset="0.38" stop-color="hsl(37 44% 64%)"/><stop offset="0.56" stop-color="hsl(27 32% 32%)"/><stop offset="0.8" stop-color="hsl(22 28% 17%)"/><stop offset="0.92" stop-color="hsl(32 38% 46%)"/><stop offset="1" stop-color="hsl(24 24% 20%)"/></linearGradient>${L}</defs>`;
const Y=1.76,ZZ=0.42,L0=1.5,RF=13.5,RB=11.5; const xs=[-1.32,-0.79,-0.27,0.27,0.79,1.32];
const cordage=(p0,w)=>{                                              // cordage de marine : trois gros torons torsadés, bords bosselés, fibres
 const p=[p0[0]];for(const q of p0.slice(1)){const a=p[p.length-1],l=Math.hypot(q[0]-a[0],q[1]-a[1]),n=Math.ceil(l);for(let i=1;i<=n;i++)p.push(mix(a,q,i/n));}
 const N=(i)=>{const a=p[Math.max(0,i-3)],b=p[Math.min(p.length-1,i+3)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l]};
 const at=(i,v)=>{const k=Math.max(0,Math.min(p.length-1,Math.round(i))),n=N(k),e=i-k,r=Math.abs(e)>1?Math.sqrt(Math.max(0.12,1-(e/(w*0.62))**2)):1,z=Math.abs(e)>1?e:0;return [p[k][0]+n[0]*v*r*w/2+n[1]*z,p[k][1]+n[1]*v*r*w/2-n[0]*z]};
 const d=`M${pt(p)}`;let s=`<path d="${d}" stroke="hsl(27 48% 13%)" stroke-width="${w+2.6}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="hsl(35 37% 50%)" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
 const pas=w*0.56;
 for(let i=-w*0.5;i<p.length;i+=pas){if(i+w*0.35>p.length)continue;const a=at(i,-0.98),b=at(i+w*0.85,0.98),m1=at(i+w*0.1,-0.35),m2=at(i+w*0.75,0.35),lum=57+h()*9;
  s+=`<path d="M${pt([a])}C${pt([m1]).replace('L',' ')} ${pt([m2])} ${pt([b])}" stroke="hsl(27 50% 17%)" stroke-width="${f(pas*0.98)}" fill="none" stroke-linecap="round"/><path d="M${pt([a])}C${pt([m1])} ${pt([m2])} ${pt([b])}" stroke="hsl(${f(35+h()*5)} 38% ${f(lum)}%)" stroke-width="${f(pas*0.72)}" fill="none" stroke-linecap="round"/><path d="M${pt([at(i+w*0.16,-0.6),at(i+w*0.42,0),at(i+w*0.62,0.4)])}" stroke="hsl(42 55% ${f(lum+19)}% / .8)" stroke-width="${f(pas*0.2)}" fill="none" stroke-linecap="round"/>`;}
 for(let k=0;k<p.length/9;k++){const c=h()<0.5?-1:1,i=h()*p.length,a=at(i,c*0.9),b=at(i+(h()-0.3)*7,c*(1.15+h()*0.5));s+=`<path d="M${pt([a,b])}" stroke="hsl(40 45% 68% / .8)" stroke-width=".8" stroke-linecap="round"/>`;}
 return s};
const effiloche=(x,y,w,s)=>{let t='';for(let k=0;k<11;k++){const a=(k-5)*0.13+s*0.25;t+=`<path d="M${f(x+(k-5)*w*0.08)} ${f(y)}q${f(Math.sin(a)*5)} ${f(6)} ${f(Math.sin(a)*13+(h()-.5)*3)} ${f(11+h()*6)}" stroke="hsl(${f(34+h()*8)} 40% ${f(48+h()*26)}%)" stroke-width="1.3" fill="none" stroke-linecap="round"/>`}return t};
// Une spirale irrégulière autour d'un montant : noeuds = abscisses des tours, mou = affaissement sous le bois ; sens 1 : devant de bas en haut, -1 : de haut en bas
const spirale=(noeuds,mou,Yb,r,sens)=>{const dev=[],der=[];for(let k=0;k<noeuds.length-1;k++){const x0=noeuds[k],x1=noeuds[k+1],av=Math.min((x1-x0)*0.55,24+mou[k]*0.5);
 const q=(v)=>{const c=Math.cos(v*2*Math.PI)*sens,x=v<0.5?x0+av*(v*2):x0+av+(x1-x0-av)*(v-0.5)*2,m=sens>0?(v<0.5?mou[k]:mou[k+1]):mou[k];return [x,Yb(x)+c*r*1.2+Math.max(0,c)**2.4*m]};
 const arc=(a,b)=>Array.from({length:25},(_,i)=>q(a+(b-a)*i/24));dev.push(arc(0,0.5));der.push(arc(0.5,1));}return {dev,der}};
const lampe=(x,z,r)=>{const [a,b]=P(x,Y,z),k=0.8/(1+z*0.17),b2=b+r+13*k;let s='';
 for(const d of[-3.2,3.2])s+=`<path d="M${f(a+d)} ${f(b-r*1.06)}Q${f(a+d-1.5)} ${f(b)} ${f(a+d)} ${f(b+r*1.06)}" stroke="hsl(220 8% 12%)" stroke-width="3" fill="none"/>`;   // collier de fer
 return s+chaine([a,b+r-1],[a,b2+4],5*k)+`<use href="#lanterne" transform="translate(${f(a)} ${f(b2)}) scale(${f(k*100)/100})"/>`};
const plafond=(x)=>{const [a,b]=P(x,Y,-ZZ);return `<path d="M${f(a-17)} 0h34l-6 7h-22Z" fill="url(#metal)" stroke="#1a1410" stroke-width="1.2"/>`+chaine([a,6],[a,b-RF+2],5.4)};
const plafondB=(x)=>{const [a,b]=P(x,Y,ZZ);return chaine([a,6],[a,b-RB+2],4.6)};
for(const x of[-1.06,1.06])o+=plafondB(x);
for(const x of xs)o+=rondin(P(x+(h()-0.5)*0.03,Y+0.02,-ZZ-0.12),P(x+(h()-0.5)*0.03,Y+0.02,ZZ+0.16),9.5,[30,16,47],10);
const yF=(x)=>P(0,Y,-ZZ)[1],yB=(x)=>P(0,Y,ZZ)[1],WC=11;
const A=spirale([166,180,194,252,271,352,433,449,543],[1,1,8,20,4,25,11,3,6],yF,RF,1), B=spirale([600,676,691,757,778,866,880,893],[17,3,22,5,14,2,1,1],yB,RB,-1);
const quad=(a,b,c,d)=>Array.from({length:33},(_,i)=>{const t=i/32,u=1-t;return [0,1].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k])});
const passe=quad([543,yF()+RF*0.6],[548,yB()+4],[572,yB()-34],[600,yB()-RB*1.2]);   // le passage d'un montant à l'autre, à mi-chemin
const boisB=rondin(P(-L0,Y,ZZ),P(L0,Y+0.012,ZZ),RB,[31,16,50],60),boisF=rondin(P(-L0,Y+0.01,-ZZ),P(L0,Y,-ZZ),RF,[32,18,60],60);
for(const a of B.der)o+=cordage(a,WC-1);
o+=boisB;for(const a of B.dev.slice(1))o+=cordage(a,WC-1);o+=cordage([[893,yB()-RB],[897,yB()+RB*1.2],[899,yB()+RB+19]],WC-1)+effiloche(899,yB()+RB+20,WC,1);
for(const x of[-0.56,0.56])o+=lampe(x,ZZ,RB);
o+=cordage([...passe,...B.dev[0].slice(1)],WC);
for(const a of A.der)o+=cordage(a,WC);
o+=boisF+cordage([[160,yF()-RF*1.2],[156,yF()+RF],[153,yF()+RF+21]],WC)+effiloche(153,yF()+RF+22,WC,-1);
for(const a of A.dev)o+=cordage(a,WC);
for(const x of[-1.06,1.06])o+=plafond(x);
for(const x of[-1.06,0,1.06])o+=lampe(x,-ZZ,RF);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${def}${o}</svg>`;
writeFileSync(join(SORTIE, 'lustre.svg'), `${svg}\n`);
console.log('medias/univers/lustre.svg');
