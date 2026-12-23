{
const $=i=>document.getElementById(i),R=Math.random,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,pick=a=>a[R()*a.length|0];
const {S,draw}=Animals;
/* ===== Tuning: change these to make the game easier or harder ===== */
const TIME=90,VITAL=50,RUNNING=25,STRIKES=3,MAG=5;
const DIFF={easy:{sway:.0006,tol:.11,spook:.35,goal:.6},reg:{sway:.0015,tol:.035,spook:.6,goal:1},hard:{sway:.0023,tol:0,spook:.9,goal:1.3}};
/* near/far in yards. mix = how often each animal shows up on its own. */
const NIGHTS=[
{name:'The feeder',text:'Hogs are hitting the corn. Close shots, clear air.',goal:400,near:62,far:135,fog:0,feeder:1,bales:0,brush:16,trees:3,mix:{hog:4,coyote:2,raccoon:6,rabbit:2,opossum:2}},
{name:'Pond dam',text:'Everything comes to water. Check what it is first.',goal:550,near:75,far:160,fog:.08,pond:1,bales:0,brush:22,trees:6,mix:{coyote:3,hog:2,bobcat:1,raccoon:8,opossum:4,rabbit:2}},
{name:'Hay field',text:'Open ground and long looks. Lead the runners.',goal:700,near:85,far:200,fog:.05,bales:8,brush:8,trees:2,mix:{coyote:4,hog:2,bobcat:1,rabbit:8,opossum:2,raccoon:2}},
{name:'Creek bottom',text:'Thick brush and damp air. Bobcat country.',goal:800,near:65,far:165,fog:.3,pond:1,bales:0,brush:42,trees:14,mix:{bobcat:3,hog:3,coyote:2,raccoon:6,opossum:6,rabbit:4}},
{name:'The pipeline',text:'Far targets, light fog and jumpy animals.',goal:900,near:100,far:240,fog:.18,bales:3,brush:14,trees:5,mix:{coyote:4,hog:3,bobcat:2,rabbit:6,raccoon:4,opossum:4}}];
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('dway-'+k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('dway-'+k,JSON.stringify(v))}catch{}};
const opt=Object.assign({diff:'reg',night:0,pal:0,mute:false,seen:false},load('opt',{})),prog=load('prog',{});
const bestOf=(d,n)=>prog[d+n]??null,goalOf=n=>Math.round(NIGHTS[n].goal*DIFF[opt.diff].goal/25)*25,open=n=>n==0||(bestOf(opt.diff,n-1)??-1)>=goalOf(n-1);

/* ===== Sound ===== */
let ac;const wake=()=>{try{ac??=new(window.AudioContext||webkitAudioContext);if(ac.state!='running')ac.resume().catch(()=>{})}catch{}};
let nb;const noiseBuf=()=>{if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1}return nb};
const outTo=(pan)=>{if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=clamp(pan,-1,1);p.connect(ac.destination);return p}return ac.destination};
function tone(pts,v,type='sine',at=0,pan=0){if(!ac||opt.mute)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+at,end=pts[pts.length-1][0];o.type=type;pts.forEach(([t,f],i)=>i?o.frequency.linearRampToValueAtTime(f,n+t):o.frequency.setValueAtTime(f,n));
 g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(v,n+Math.min(.05,end*.2));g.gain.setValueAtTime(v,n+end*.6);g.gain.exponentialRampToValueAtTime(.0001,n+end);o.connect(g).connect(outTo(pan));o.start(n);o.stop(n+end+.02)}
function hiss(t,f,v,at=0,q=.7){if(!ac||opt.mute)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime+at;s.buffer=noiseBuf();s.loop=true;b.type='lowpass';b.Q.value=q;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(90,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0001,n+t);s.connect(b).connect(g).connect(ac.destination);s.start(n);s.stop(n+t)}
const snd={shot(){hiss(.16,7000,.8);hiss(1.1,900,.35,.03);tone([[0,130],[.18,38]],.6)},hit(){tone([[0,190],[.12,60]],.5,'triangle',.02)},click(){hiss(.04,3000,.2)},reload(){hiss(.05,4000,.25,.2);hiss(.05,2500,.3,1.1);hiss(.06,3500,.35,1.6)},
 good(){tone([[0,660],[.12,660]],.15,'triangle',.12);tone([[0,990],[.2,990]],.15,'triangle',.22)},bad(){tone([[0,220],[.35,120]],.18,'sawtooth',.1)},
 rabbit(){for(let i=0;i<9;i++){const f=1100+R()*350;tone([[0,f*.7],[.07,f*1.25],[.16,f],[.27,f*.6]],.07,'sawtooth',i*.31+R()*.06)}},
 howl(pan=0,v=.12,at=0){const f=430+R()*120;tone([[0,f*.8],[.35,f*1.45],[1.3,f*1.4],[1.9,f*1.1],[2.3,f*.75]],v,'triangle',at,pan);for(let i=0;i<4;i++)tone([[0,f*1.7],[.09,f*2.1],[.16,f*1.3]],v*.6,'triangle',at+2.2+i*.2,pan)},
 grunt(){for(let i=0;i<6;i++){const f=70+R()*35;tone([[0,f],[.08,f*1.5],[.2,f*.8]],.35,'sawtooth',i*.3+R()*.1)}},
 bug(){const f=3900+R()*500;for(let i=0;i<4;i++)tone([[0,f],[.03,f]],.006,'sine',i*.05,R()*2-1)}};

/* ===== Scenery sprites (grey = temperature) ===== */
const gray=v=>`rgb(${v|0},${v|0},${v|0})`;
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function sprite(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
const art=(()=>{const r=rng(7),pines=[],oaks=[],bush=[],grass=[];
 for(let k=0;k<6;k++)pines.push(sprite(170,400,(c,w,h)=>{const top=14+r()*30,lean=(r()-.5)*12;c.fillStyle=gray(100);c.beginPath();c.moveTo(w/2-6,h);c.lineTo(w/2-2+lean,top);c.lineTo(w/2+2+lean,top);c.lineTo(w/2+6,h);c.fill();
  for(let i=0;i<46;i++){const t=(i/46)**.9,y=top+t*h*.66,s=(16+t*56)*(.6+r()*.5),x=w/2+lean*(1-t)+(r()-.5)*s*1.5,v=54+r()*24;c.fillStyle=gray(v);c.beginPath();c.ellipse(x,y+r()*8,10+r()*15,6+r()*8,(r()-.5)*.8,0,TAU);c.fill();for(let j=0;j<5;j++){c.beginPath();c.ellipse(x+(r()-.5)*34,y+(r()-.5)*18,3+r()*5,2+r()*3,r(),0,TAU);c.fill()}}}));
 for(let k=0;k<4;k++)oaks.push(sprite(320,300,(c,w,h)=>{c.strokeStyle=gray(104);c.lineCap='round';const br=(x,y,a,l,t)=>{const X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l;c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();if(t>3)for(let i=0;i<3;i++)br(X,Y,a+(r()-.5)*1.5,l*.74,t*.62)};br(w/2,h,-1.57+(r()-.5)*.1,80,20);
  for(let i=0;i<120;i++){const a=r()*TAU,d=Math.sqrt(r());c.fillStyle=gray(56+r()*30);c.beginPath();c.ellipse(w/2+Math.cos(a)*d*132,112+Math.sin(a)*d*84,8+r()*15,6+r()*10,r(),0,TAU);c.fill()}}));
 for(let k=0;k<4;k++)bush.push(sprite(160,90,(c,w,h)=>{for(let i=0;i<70;i++){const x=w/2+(r()+r()-1)*66,m=1-Math.abs(x-w/2)/80;c.fillStyle=gray(62+r()*38);c.beginPath();c.ellipse(x,h-r()*70*m,4+r()*9,3+r()*7,r(),0,TAU);c.fill()}}));
 for(let k=0;k<5;k++)grass.push(sprite(90,50,(c,w,h)=>{for(let i=0;i<34;i++){const x=w/2+(r()+r()-1)*34,l=(12+r()*34);c.strokeStyle=gray(74+r()*36);c.lineWidth=1.2+r()*1.4;c.beginPath();c.moveTo(x,h);c.quadraticCurveTo(x+(r()-.5)*8,h-l*.6,x+(r()-.5)*26,h-l);c.stroke()}}));
 const spot=v=>sprite(64,64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,`rgba(${v},${v},${v},.55)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);c.fillStyle=g;c.fillRect(0,0,64,64)});
 return{pines,oaks,bush,grass,warm:spot(108),cool:spot(44),hot:spot(255)}})();

/* ===== World: x = yards right, z = yards out. The shooter sits EYE yards up. ===== */
const EYE=5,EDGE=.6,TREES=335,BASE=1700;let W;
function build(n){const N=NIGHTS[n],r=rng(100+n*17),o=[],far=[],patch=[],bales=[],brush=[];
 for(let i=0;i<175;i++){const z=338+r()*34;far.push({img:pickR(art.pines,r),x:(r()*1.5-.75)*z,z,h:17+r()*9,a:.425})}
 for(let i=0;i<70;i++){const z=334+r()*8;far.push({img:pickR(art.oaks,r),x:(r()*1.5-.75)*z,z,h:7+r()*6,a:1.067})}far.sort((a,b)=>b.z-a.z);
 const spot=(a,b)=>{const z=a+r()*(b-a);return{x:(r()*1.24-.62)*z,z}};
 for(let i=0;i<N.trees;i++){const s=spot(N.near+45,305),p=r()<.5;o.push({...s,img:pickR(p?art.pines:art.oaks,r),h:p?16+r()*8:8+r()*5,a:p?.425:1.067})}
 for(let i=0;i<N.brush;i++){const s=spot(N.near-8,300),b={...s,img:pickR(art.bush,r),h:.7+r()*1,a:1.78};o.push(b);brush.push(b)}
 for(let i=0;i<420;i++){const z=48+260*r()**1.5;o.push({x:(r()*1.3-.65)*z,z,img:pickR(art.grass,r),h:.2+r()*.3,a:1.8})}
 for(let i=0;i<N.bales;i++){const s=spot(N.near+15,N.far+50);o.push({...s,kind:'bale'});bales.push(s)}
 for(let i=0;i<90;i++){const z=45+290*r()**1.3;patch.push({x:(r()*1.3-.65)*z,z,s:6+r()*22,w:r()<.5})}
 if(N.feeder)o.push({x:6,z:104,kind:'feeder'});for(let i=-24;i<25;i++)o.push({x:i*8,z:262,kind:'post'});
 o.sort((a,b)=>b.z-a.z);return{n,N,o,far,patch,bales,brush,pond:N.pond?{x:-14,z:135,rx:19,rz:17}:null,feeder:N.feeder?{x:6,z:104}:null,list:[],shots:[],puffs:[],pops:[],t:0,spawn:4,called:[]}}
function pickR(a,r){return a[r()*a.length|0]}

/* ===== Animals ===== */
function weighted(m){let s=0;for(const k in m)s+=m[k];s*=R();for(const k in m)if((s-=m[k])<0)return k}
const inPond=(x,z)=>W.pond&&((x-W.pond.x)/W.pond.rx)**2+((z-W.pond.z)/W.pond.rz)**2<1.1;
function hiddenSpot(edge){const N=W.N,half=view.w/2/(BASE*cam.zoom);let s;for(let i=0;i<14;i++){const z=lerp(N.near,N.far,R());let x;if(edge){x=(R()<.5?-1:1)*z*(.42+R()*.14)}else{const b=pick(W.brush);x=b.x;s={x,z:b.z+1};if(b.z<N.near||b.z>N.far+15){s=null;continue}}s??={x,z};if(Math.abs(s.x/s.z)>.56||inPond(s.x,s.z)||Math.abs(s.x/s.z-cam.yaw)<half*1.05){const k=s;s=null;if(i<13)continue;s=k}break}return s||{x:N.near*.5,z:N.near+10}}
function add(kind,at,o={}){const s=S[kind],a={kind,s,x:at.x,z:at.z,size:s.size*(o.scale||1)*(.93+R()*.14),f:R()<.5?1:-1,dir:1,ph:R(),head:0,wait:0,move:0,speed:0,life:32+R()*28,run:0,mode:'walk',age:0,t:R()*9,...o};a.dir=a.f;W.list.push(a);wander(a);return a}
function group(kind,at,extra={}){if(kind=='hog'){const n=2+(R()*4|0),lead=add('hog',at,extra);for(let i=1;i<n;i++)add('hog',{x:at.x+(R()-.5)*7,z:at.z+(R()-.5)*7},{lead,ox:(R()-.5)*8,oz:(R()-.5)*7,scale:R()<.35?.6:1,life:lead.life,...extra})}
 else if(kind=='coyote'&&R()<.35){add(kind,at,extra);add(kind,{x:at.x+3+R()*3,z:at.z+2},extra)}else add(kind,at,extra)}
function wander(a){const N=W.N;if(a.lead&&!a.lead.dead&&W.list.includes(a.lead)){a.wx=a.lead.wx+a.ox;a.wz=a.lead.wz+a.oz;return}
 if(a.age>a.life){leave(a);return}
 for(let i=0;i<12;i++){const d=(12+R()*24)*(R()<.5?-1:1);a.wx=a.x+d;a.wz=clamp(a.z+(R()-.5)*16,N.near,N.far);
  if(a.kind=='hog'&&W.feeder&&R()<.6){a.wx=W.feeder.x+(R()-.5)*12;a.wz=W.feeder.z+(R()-.5)*7}
  if(Math.abs(a.wx/a.wz)<.46&&!inPond(a.wx,a.wz))return}a.wx=0;a.wz=(N.near+N.far)/2}
function leave(a){a.mode='leave';const k=a.x+(a.dir*5)>0?1:-1;a.wx=k*a.z*.7;a.wz=a.z+20*R()}
function spook(a,hard){if(a.dead)return;a.mode='run';a.wait=0;a.fear=2.5+R()*3;a.quit=hard||R()<.45;const k=R()<.75?a.dir:-a.dir;a.wx=a.x+k*(60+R()*60);a.wz=clamp(a.z+R()*45,W.N.near,320)}
function step(a,dt){a.age+=dt;a.t+=dt;if(a.dead){a.dead+=dt;a.drop=Math.min(1,a.dead/.35);a.heat=a.dead<4?1:Math.max(.25,1-(a.dead-4)/9);return}
 const s=a.s;let want=0;
 if(a.mode=='run'){want=s.run;a.fear-=dt;if(a.fear<0){if(a.quit)leave(a),a.mode='run',a.fear=99;else{a.mode='walk';a.wait=2+R()*2;a.look=1;wander(a)}}}
 else if(a.mode=='come')want=s.trot;else if(a.mode=='leave')want=s.walk*1.6;else if(a.wait>0){a.wait-=dt}else want=s.walk;
 const dx=a.wx-a.x,dz=a.wz-a.z,d=Math.hypot(dx,dz);
 if(d<1.2&&want){want=0;if(a.mode=='come'){a.mode='walk';a.wait=3+R()*4;a.look=1}else if(a.mode=='run'){a.fear=Math.min(a.fear,0);wander(a)}else{a.wait=(a.kind=='bobcat'?3.5:a.kind=='rabbit'?2.5:1.5)+R()*3.5;a.look=R()<(a.kind=='hog'?.15:.5)}wander(a);if(a.lead)a.wait*=.6}
 a.speed+=(want-a.speed)*Math.min(1,dt*4);
 if(d>.3){const v=a.speed*dt;a.x+=dx/d*v;a.z+=dz/d*v;if(want&&Math.abs(dx)>.8)a.dir=Math.sign(dx)}
 a.f+=clamp(a.dir-a.f,-dt*4.5,dt*4.5);
 a.run+=((a.speed>s.trot*1.15?1:0)-a.run)*Math.min(1,dt*6);a.move+=((a.speed>.25?1:0)-a.move)*Math.min(1,dt*7);
 const A=s.A*(1+.75*a.run);a.ph=(a.ph+a.speed*dt/(2*A/(a.run>.5||s.hop?.4:.6)*a.size))%1;
 a.head+=((a.wait>0&&!a.look?1:a.kind=='hog'&&a.run<.5?.45:0)-a.head)*Math.min(1,dt*3.5);
 if(Math.abs(a.x/a.z)>EDGE+.04)a.gone=true}

/* ===== Camera and drawing ===== */
const cv=$('cv'),cx=cv.getContext('2d'),low=document.createElement('canvas'),lx=low.getContext('2d',{willReadFrequently:true}),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const view={w:320,h:320,W:1,H:1,D:1},cam={yaw:0,pitch:.028,zoom:1,want:1,sx:0,sy:0,kick:0,kx:0};
let img,buf,px;const NOISE=new Int8Array(65536).map(()=>(R()+R()+R()-1.5)*17);
const pack=(r,g,b)=>(255<<24|b<<16|g<<8|r)>>>0;
const PAL=[['White hot',i=>{const v=8+i*.97;return pack(v,v,Math.min(255,v+3))}],['Black hot',i=>{const v=238-i*.93;return pack(v,v,v)}],['Color',i=>{const q=[[0,8,4,22],[.2,34,10,78],[.34,86,14,112],[.5,176,32,88],[.66,236,92,26],[.82,255,184,30],[1,255,252,214]],t=i/255;let k=0;while(t>q[k+1][0])k++;const a=q[k],b=q[k+1],u=(t-a[0])/(b[0]-a[0]);return pack(...[1,2,3].map(j=>a[j]+(b[j]-a[j])*u|0))}]].map(([n,f])=>({n,lut:Uint32Array.from({length:256},(_,i)=>f(i))}));
function fit(){const r=cv.getBoundingClientRect();if(r.width<20||r.height<20)return;view.W=r.width;view.H=r.height;view.D=Math.min(devicePixelRatio||1,2);cv.width=r.width*view.D;cv.height=r.height*view.D;view.s=Math.max(1,Math.sqrt(r.width*r.height)/370);view.w=low.width=Math.round(r.width/view.s);view.h=low.height=Math.round(r.height/view.s);img=lx.createImageData(view.w,view.h);px=new Uint32Array(img.data.buffer)}
new ResizeObserver(fit).observe(cv);
const lookYaw=()=>cam.yaw+cam.sx+cam.kx,lookPitch=()=>cam.pitch+cam.sy-cam.kick;
function render(palette){const c=lx,w=view.w,h=view.h,F=BASE*cam.zoom,Y=lookYaw(),P=lookPitch(),ox=w/2,oy=h/2,hz=oy+(EYE/372-P)*F;
 const X=(x,z)=>ox+(x/z-Y)*F,G=z=>oy+(EYE/z-P)*F;
 let g=c.createLinearGradient(0,hz-.16*F,0,hz);g.addColorStop(0,gray(12));g.addColorStop(1,gray(36));c.fillStyle=g;c.fillRect(0,0,w,h);
 if(hz<h){g=c.createLinearGradient(0,hz,0,hz+.09*F);g.addColorStop(0,gray(62));g.addColorStop(1,gray(84));c.fillStyle=g;c.fillRect(0,Math.max(0,hz),w,h)}
 const obj=o=>{const k=F/o.z,H=o.h*k,B=H*o.a,x=X(o.x,o.z)-B/2;if(x>w||x+B<0)return;const y=G(o.z)-H;if(y<h&&H>1)c.drawImage(o.img,x,y,B,H*1.02)};
 for(const o of W.far)obj(o);
 for(const p of W.patch){const k=F/p.z,x=X(p.x,p.z),r=p.s*k;if(x+r<0||x-r>w)continue;const ry=r*EYE/p.z*1.6;c.drawImage(p.w?art.warm:art.cool,x-r,G(p.z)-ry,r*2,ry*2)}
 if(W.pond){const p=W.pond,k=F/p.z,x=X(p.x,p.z),y0=G(p.z+p.rz),y1=G(p.z-p.rz);c.fillStyle=gray(124);c.beginPath();c.ellipse(x,(y0+y1)/2,p.rx*k,(y1-y0)/2,0,0,TAU);c.fill();c.fillStyle=gray(116);for(let i=0;i<5;i++){const q=.2+i*.15;c.beginPath();c.ellipse(x+Math.sin(W.t*.4+i*2)*p.rx*k*.3,lerp(y0,y1,q),p.rx*k*.35,(y1-y0)*.018,0,0,TAU);c.fill()}}
 const L=W.list.slice().sort((a,b)=>b.z-a.z);let i=0;
 const beast=a=>{const k=F/a.z*a.size,x=X(a.x,a.z);if(x<-200*k||x>w+200*k)return;c.save();c.translate(x,G(a.z));c.scale(k*(a.f<0?-1:1)*Math.max(.3,Math.abs(a.f)),k);if(a.age<.8)c.globalAlpha=a.age/.8;if(a.dead>11)c.globalAlpha=Math.max(0,1-(a.dead-11)/2);draw(c,a.kind,a);c.restore()};
 for(const o of W.o){while(i<L.length&&L[i].z>o.z)beast(L[i++]);if(o.img)obj(o);else{const k=F/o.z,x=X(o.x,o.z),y=G(o.z);if(x<-6*k||x>w+6*k)continue;
  if(o.kind=='bale'){c.fillStyle=gray(104);c.beginPath();c.ellipse(x,y-.8*k,.95*k,.85*k,0,0,TAU);c.fill();c.strokeStyle=gray(84);c.lineWidth=.06*k;for(const r of[.25,.45,.65]){c.beginPath();c.arc(x,y-.8*k,r*k,0,TAU);c.stroke()}}
  else if(o.kind=='post'){c.fillStyle=gray(94);c.fillRect(x-.06*k,y-1.5*k,.12*k,1.5*k);c.fillRect(x,y-1.35*k,8.1*k,Math.max(.4,.02*k));c.fillRect(x,y-.8*k,8.1*k,Math.max(.4,.02*k))}
  else{c.strokeStyle=gray(120);c.lineWidth=.09*k;c.beginPath();for(const l of[-1,.15,1]){c.moveTo(x+l*.35*k,y-2*k);c.lineTo(x+l*1.1*k,y)}c.stroke();c.fillStyle=gray(112);c.fillRect(x-.45*k,y-3.1*k,.9*k,1.1*k);c.fillStyle=gray(96);c.beginPath();c.moveTo(x-.55*k,y-3.1*k);c.lineTo(x,y-3.5*k);c.lineTo(x+.55*k,y-3.1*k);c.fill();c.fillStyle=gray(200);c.fillRect(x-.12*k,y-2*k,.24*k,.2*k)}}}
 while(i<L.length)beast(L[i++]);
 for(const p of W.puffs){const k=F/p.z,r=(.25+p.t*1.6)*k;c.globalAlpha=Math.max(0,1-p.t/.7);c.drawImage(art.hot,X(p.x,p.z)-r,oy+(p.a-P)*F-r-p.t*k,r*2,r*2)}c.globalAlpha=1;
 if(W.N.fog){c.fillStyle=`rgba(66,66,66,${W.N.fog})`;c.fillRect(0,0,w,h)}
 const d=c.getImageData(0,0,w,h).data,lut=PAL[palette].lut,n=w*h;let k=still?0:R()*65536|0;for(let i=0,j=0;i<n;i++,j+=4){let v=d[j]+NOISE[k=(k+1)&65535];px[i]=lut[v<0?0:v>255?255:v]}
 c.putImageData(img,0,0);cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';cx.drawImage(low,0,0,cv.width,cv.height)}
function reticle(){const c=cx,D=view.D,w=view.W,h=view.H,x=w/2,y=h/2;c.save();c.scale(D,D);
 const v=c.createRadialGradient(x,y,Math.min(w,h)*.46,x,y,Math.hypot(w,h)*.56);v.addColorStop(0,'#0000');v.addColorStop(1,'#000c');c.fillStyle=v;c.fillRect(0,0,w,h);
 const mil=.001*BASE*cam.zoom*view.s,every=mil<5?5:mil<10?2:1,L=Math.min(w,h)*.36;
 for(const[col,lw]of[['#000b',3.4],['#ff3b1f',1.5]]){c.strokeStyle=col;c.lineWidth=lw;c.beginPath();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){c.moveTo(x+a*9,y+b*9);c.lineTo(x+a*L,y+b*L);for(let i=every;i*mil<L;i+=every){const m=i%(every*5)==0?7:4,q=i*mil;if(q<14)continue;c.moveTo(x+a*q-b*m,y+b*q-a*m);c.lineTo(x+a*q+b*m,y+b*q+a*m)}}c.stroke()}
 c.fillStyle='#000';c.beginPath();c.arc(x,y,3.2,0,TAU);c.fill();c.fillStyle='#ff3b1f';c.beginPath();c.arc(x,y,2.1,0,TAU);c.fill();
 c.textAlign='center';c.lineJoin='round';for(const p of W.pops){const F=BASE*cam.zoom*view.s,X=clamp(x+(p.yaw-lookYaw())*F,95,w-95),Y=clamp(y+(p.pitch-lookPitch())*F-30-p.t*26,96,h-80);c.globalAlpha=clamp((2.2-p.t)*2,0,1);c.lineWidth=5;c.strokeStyle='#000c';
  p.lines.forEach((s,i)=>{c.font=(i?'700 19px':'italic 800 32px')+' "Barlow Condensed","Arial Narrow",sans-serif';c.fillStyle=i?'#fff':p.good?'#b4ee3c':'#ff8a55';c.strokeText(s,X,Y+i*22);c.fillText(s,X,Y+i*22)})}
 c.restore()}

/* ===== Hunt ===== */
const G={on:false,run:false};let last=0,sayT=0;
function say(t,bad){$('say').className='on'+(bad?' bad':'');$('say').lastElementChild.textContent=t;sayT=2.8}
function begin(n){opt.night=n;save('opt',opt);document.body.className='';for(const i of['home','done','paused','field','howto'])$(i).hidden=true;fit();
 Object.assign(cam,{yaw:0,pitch:.03+(n<2?.012:0),zoom:1,want:1,kick:0,kx:0});W=build(n);Object.assign(G,{on:true,run:true,t:TIME,score:0,strikes:0,mag:MAG,reload:0,cool:0,call:0,breath:1,holding:0,tired:0,shots:0,hits:0,kills:{},goal:goalOf(n),met:false,mark:0});
 const w=W.N;const fz=lerp(w.near,w.far,.6);group(n==3?'bobcat':n==0?'hog':'coyote',{x:(R()*.1-.05)*fz,z:fz});for(let i=0;i<4;i++)group(weighted(w.mix),hiddenSpot(i%2));$('sbox').hidden=opt.diff=='easy';$('goal').textContent='Need '+G.goal;$('map').querySelector('u').hidden=true;
 say(`${w.name}. Need ${G.goal} points. Good luck!`);fitHud();last=0}
function fitHud(){$('score').textContent=G.score;$('secs').textContent=Math.ceil(G.t);$('clock').className=G.t<=10?'low':'';[...$('strikes').children].forEach((e,i)=>e.className=i<G.strikes?'x':'');$('mag').innerHTML=Array.from({length:MAG},(_,i)=>`<i class="${i<G.mag?'':'e'}"></i>`).join('');$('fire').firstElementChild.textContent=G.reload?'Loading':'Fire';$('fire').style.fontSize=''}
function fire(){if(!G.run||G.cool>0||G.reload)return;wake();G.shots++;G.mag--;G.cool=.45;snd.shot();
 W.shots.push({yaw:lookYaw(),pitch:lookPitch(),r:0});const z=Math.sqrt(cam.zoom);if(!still){cam.kick+=.016/z;cam.kx+=(R()-.5)*.01/z}try{navigator.vibrate?.(35)}catch{}
 if(!G.mag){G.reload=2.1;snd.reload()}fitHud()}
function hitTest(a,yaw,pitch){const k=a.z/a.size,u=(yaw-a.x/a.z)*k*(a.f<0?-1:1)/Math.max(.3,Math.abs(a.f)),v=(pitch-EYE/a.z)*k,t=DIFF[opt.diff].tol/a.size,s=a.s,hop=s.hop?-Math.max(0,Math.sin(a.ph*TAU))*(24+26*a.run)*a.move:0,y=v-hop;
 if(Math.hypot(u-s.vit[0],y-s.vit[1])<s.vit[2]+t*.6)return 2;const h=s.hit,d=s.head;if(((u-h[0])/(h[2]+t))**2+((y-h[1])/(h[3]+t))**2<1||Math.hypot(u-d[0],y-lerp(d[1],s.pivot[1]*.6,a.head*s.down))<d[2]+t)return 1;return 0}
function bullets(dt){for(const b of W.shots){const r1=b.r+950*dt;for(const a of W.list.filter(a=>!a.dead&&a.z>=b.r&&a.z<r1).sort((p,q)=>p.z-q.z)){const h=hitTest(a,b.yaw,b.pitch);if(!h)continue;
   const bale=W.bales.find(q=>q.z<a.z&&Math.abs(b.yaw-q.x/q.z)*q.z<.9&&(EYE/q.z-b.pitch)*q.z<1.65&&(EYE/q.z-b.pitch)*q.z>0);if(bale)break;b.done=true;land(a,h);break}
  b.r=r1;if(!b.done&&b.r>380){b.done=true;const z=EYE/b.pitch;if(z>30&&z<336){W.puffs.push({x:b.yaw*z,z,a:b.pitch,t:0})}startle(b.yaw*z,z)}}
 W.shots=W.shots.filter(b=>!b.done)}
function startle(x,z){for(const a of W.list){if(a.dead)continue;const near=Math.hypot(a.x-x,a.z-z)<14;if(R()<(near?.9:DIFF[opt.diff].spook*.6))spook(a)}}
const GOOD=['Nice shootin\'!','That\'s how we do it!','Good shot!','One less predator.','Put \'em down!'],VIT=['Right in the boiler room!','Perfect shot placement!'];
function land(a,h){const s=a.s,yds=Math.round(a.z);let p=s.pts,ex=[];const mv=a.mode=='run'||a.speed>s.trot*.9;a.dead=.001;a.run=0;a.move=0;G.hits++;(G.kills[a.kind]??=0);G.kills[a.kind]++;snd.hit();
 if(s.good){if(h==2){p+=VITAL;ex.push('vitals +'+VITAL)}if(mv){p+=RUNNING;ex.push('running +'+RUNNING)}snd.good();say(pick(h==2?VIT:GOOD))}else{G.strikes++;snd.bad();say(`That was ${a.kind=='opossum'?'an':'a'} ${s.name.toLowerCase()}. Look closer next time!`,true)}
 G.score+=p;W.pops.push({yaw:a.x/a.z,pitch:(EYE-a.size*110)/a.z,t:0,good:s.good,lines:[(p>0?'+':'−')+Math.abs(p),s.name+', '+yds+' yd',...(ex.length?[ex.join(', ')]:[])]});
 startle(a.x,a.z);if(!G.met&&G.score>=G.goal){G.met=true;say('That\'s the goal! Keep stacking \'em up.')}fitHud();
 if(opt.diff!='easy'&&G.strikes>=STRIKES){G.run=false;setTimeout(()=>finish(true),1700)}}
const CALLS={rabbit:{cd:13,draws:{coyote:5,bobcat:3,raccoon:2,opossum:1},text:'Rabbit in distress. Watch the edges.'},howl:{cd:13,draws:{coyote:1},text:'Listen for an answer.'},grunt:{cd:13,draws:{hog:6,raccoon:1},text:'Talking to the hogs.'}};
function call(k){if(!G.run||G.call>0)return;wake();const c=CALLS[k];G.call=c.cd;snd[k]();say(c.text);
 const want=weighted(c.draws),alive=W.list.filter(a=>!a.dead).length;
 for(const a of W.list){if(a.dead||a.mode=='run')continue;if(c.draws[a.kind]&&R()<.6)come(a);else if(k=='howl'&&!a.s.good&&R()<.6)spook(a)}
 if(alive<16&&R()<.85){const at=hiddenSpot(true);W.called.push({t:2.5+R()*2,want,at,howl:k=='howl'})}}
function come(a){const N=W.N;a.mode='come';a.wait=0;a.life=a.age+28;a.wz=lerp(N.near,(N.near+N.far)/2,R());a.wx=(R()*.4-.2)*a.wz}
function finish(out){if(!G.on)return;G.on=G.run=false;const key=opt.diff+opt.night,old=prog[key]??null,win=G.score>=G.goal&&!out,score=G.score;if(!out&&(old===null||score>old)){prog[key]=score;save('prog',prog)}
 const lastN=opt.night==NIGHTS.length-1;$('dt').textContent=out?'Three bad shots':win?(lastN?'Season complete!':'Good hunt!'):'Came up short';$('ds').textContent=score;
 $('dm').textContent=out?'The hunt is over. Identify before you fire.':win?(old!==null&&score<=old?`Your best is ${old}.`:'New best for this night!'):`You needed ${G.goal} points for ${W.N.name.toLowerCase()}.`;
 const rows=Object.keys(S).filter(k=>G.kills[k]).map(k=>`<div class="${S[k].good?'':'bad'}"><span>${G.kills[k]} × ${S[k].name}</span><span>${S[k].pts*G.kills[k]>0?'+':'−'}${Math.abs(S[k].pts*G.kills[k])}</span></div>`);const base=Object.keys(G.kills).reduce((s,k)=>s+S[k].pts*G.kills[k],0);
 if(score-base)rows.push(`<div><span>Vitals and running bonus</span><span>+${score-base}</span></div>`);rows.push(`<div><span>Shots on target</span><span>${G.hits} of ${G.shots}</span></div>`);$('tally').innerHTML=rows.join('');
 $('next').textContent=win&&!lastN?'Next night':'Hunt again';$('next').onclick=()=>begin(win&&!lastN?opt.night+1:opt.night);$('done').hidden=false;$('done').scrollTop=0}
function tick(dt){W.t+=dt;for(const a of W.list)step(a,dt);W.list=W.list.filter(a=>!a.gone&&!(a.dead>13));for(const p of W.puffs)p.t+=dt;W.puffs=W.puffs.filter(p=>p.t<.7);for(const p of W.pops)p.t+=dt;W.pops=W.pops.filter(p=>p.t<2.2);
 if((W.spawn-=dt)<0){W.spawn=4+R()*4;if(W.list.filter(a=>!a.dead).length<11)group(weighted(W.N.mix),hiddenSpot(R()<.55))}
 for(const q of W.called){q.t-=dt;if(q.t<0&&!q.ok){q.ok=true;const m=W.list.length;group(q.want,q.at);W.list.slice(m).forEach(a=>come(a));if(q.howl){snd.howl(Math.sign(q.at.x)*.9,.06);say('He answered, off to the '+(q.at.x<cam.yaw*q.at.z?'left':'right')+'!');mark(q.at.x/q.at.z)}}}W.called=W.called.filter(q=>!q.ok);if(R()<dt*.6)snd.bug()}
function mark(y){const u=$('map').querySelector('u');u.hidden=false;u.style.left=(y/EDGE/2+.5)*100+'%';G.mark=6}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-(last||now))/1000);last=now;if(document.hidden)return;const home=document.body.className=='home';
 if(home){if(!$('field').hidden){guideDraw(now/1000);return}tick(dt);cam.zoom=2;cam.yaw=still?0:Math.sin(now/16000)*.1;cam.pitch=.036+(view.H>view.W?view.H*.35/view.s/(BASE*2):0);cam.sx=cam.sy=cam.kick=cam.kx=0;render(2);return}
 if(!G.on)return;const paused=!$('paused').hidden;if(paused)return;
 keysAim(dt);edgePan(dt);tick(dt);bullets(dt);
 if(G.run){G.t-=dt;G.cool-=dt;if(G.reload&&(G.reload-=dt)<=0){G.reload=0;G.mag=MAG;fitHud()}if(G.call>0)G.call-=dt;if(G.t<=0){G.t=0;G.run=false;fitHud();setTimeout(()=>finish(false),900)}}
 if(G.mark>0&&(G.mark-=dt)<=0)$('map').querySelector('u').hidden=true;
 if(G.holding){G.breath-=dt/4.5;if(G.breath<=0){G.breath=0;G.holding=0;G.tired=1.6}}else{G.tired=Math.max(0,G.tired-dt);G.breath=Math.min(1,G.breath+dt/5)}
 const am=DIFF[opt.diff].sway*(G.holding?.12:G.tired?1.7:1),t=W.t,k=Math.min(1,dt*6);cam.sx+=((Math.sin(t*.93)+.55*Math.sin(t*2.31+1))*am-cam.sx)*k;cam.sy+=((Math.sin(t*1.17+2)+.5*Math.sin(t*2.9))*am-cam.sy)*k;
 cam.kick*=Math.exp(-dt*7);cam.kx*=Math.exp(-dt*6);cam.zoom+=(cam.want-cam.zoom)*Math.min(1,dt*9);
 render(opt.pal);reticle();
 const sec=Math.ceil(G.t);if($('secs').textContent!=sec)fitHud();$('zx').textContent=(cam.zoom*2.5).toFixed(1)+'x';
 $('hold').style.setProperty('--f',1-G.breath);$('hold').firstElementChild.textContent=G.holding?'Holding steady':G.tired?'Catch your breath':'Hold breath';
 for(const b of document.querySelectorAll('[data-call]')){b.disabled=G.call>0;b.style.setProperty('--f',clamp(G.call/13,0,1))}
 const half=view.w/2/(BASE*cam.zoom)/EDGE/2*100,mb=$('map').querySelector('b');mb.style.left=clamp((cam.yaw/EDGE/2+.5)*100-half,0,100)+'%';mb.style.width=half*2+'%';
 if(sayT>0&&(sayT-=dt)<=0)$('say').className=''}

/* ===== Controls ===== */
const fingers=new Map;let pinch=0;const zoomTo=z=>{cam.want=clamp(z,1,5)};
function aim(dx,dy,g=1){const k=g*1.15/(view.s*BASE*cam.zoom);cam.yaw=clamp(cam.yaw+dx*k,-.52,.52);cam.pitch=clamp(cam.pitch+dy*k,-.03,.085)}
cv.addEventListener('pointerdown',e=>{e.preventDefault();wake();fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp,dir:0,from:e.clientX,tip:e.clientX,ramp:0});pinch=0;try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f||!G.run||!$('paused').hidden)return;const dx=e.clientX-f.x,dy=e.clientY-f.y,v=Math.hypot(dx,dy)/Math.max(4,e.timeStamp-f.t);f.x=e.clientX;f.y=e.clientY;f.t=e.timeStamp;
 /* remember which way this swipe is going; pulling back 10px or more turns it around */
 if((f.x-f.tip)*(f.dir||f.x-f.tip)>0){f.dir=Math.sign(f.x-f.tip);f.tip=f.x}else if(Math.abs(f.x-f.tip)>10){f.from=f.tip;f.dir=-f.dir;f.tip=f.x;f.ramp=0}
 if(fingers.size==2){const[a,b]=[...fingers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)zoomTo(cam.want*d/pinch);pinch=d}else aim(dx,dy,v>.9?1.9:v<.12?.7:1)});
for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{fingers.delete(e.pointerId);pinch=0});
cv.addEventListener('wheel',e=>{e.preventDefault();zoomTo(cam.want*Math.exp(-e.deltaY*.0015))},{passive:false});
const tap=(el,fn)=>{el.addEventListener('pointerdown',e=>{e.preventDefault();fn()});el.addEventListener('keydown',e=>{if(e.key=='Enter'&&!e.repeat)fn()})};
const steady=()=>{if(!G.run||G.tired)return;G.holding=G.holding?0:G.breath>.15?1:0};
const STEPS=[1,1.6,2.6,5],zstep=d=>{if(d>0)zoomTo(STEPS.find(z=>z>cam.want+.05)??5);else zoomTo(STEPS.findLast(z=>z<cam.want-.05)??1);snd.click()};
const setPal=()=>{opt.pal=(opt.pal+1)%3;save('opt',opt);$('pal').firstElementChild.textContent=PAL[opt.pal].n};$('pal').firstElementChild.textContent=PAL[opt.pal].n;
tap($('fire'),fire);tap($('hold'),steady);tap($('zi'),()=>zstep(1));tap($('zo'),()=>zstep(-1));tap($('pal'),setPal);for(const b of document.querySelectorAll('[data-call]'))tap(b,()=>call(b.dataset.call));
const keys=new Set;addEventListener('keydown',e=>{if(!G.on)return;const k=e.key.toLowerCase();if(k.startsWith('arrow')||k==' ')e.preventDefault();if(e.repeat)return;keys.add(k);if(k==' ')fire();if(k=='shift')steady();if(k=='1')call('rabbit');if(k=='2')call('howl');if(k=='3')call('grunt');if(k=='+'||k=='=')zstep(1);if(k=='-')zstep(-1);if(k=='c')setPal();if(k=='p'||k=='escape')pause()});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
/* Edge pan: a swipe that reaches the side of the scope keeps panning until the finger lifts or pulls back.
   EDGE_ZONE = share of the scope width that counts as the side; EDGE_SPEED = scope widths per second, slowest to fastest. */
const EDGE_ZONE=.17,EDGE_SPEED=[.35,1.1];
function edgePan(dt){if(fingers.size!=1||!G.run)return;const f=[...fingers.values()][0],b=cv.getBoundingClientRect(),z=b.width*EDGE_ZONE,deep=f.dir<0?b.left+z-f.x:f.x-(b.right-z);
 if(!f.dir||deep<=0||Math.abs(f.tip-f.from)<30){f.ramp=0;return}f.ramp=Math.min(1,f.ramp+dt/.35);
 cam.yaw=clamp(cam.yaw+f.dir*lerp(...EDGE_SPEED,Math.min(1,deep/(z*.8)))*f.ramp*dt*view.w/(BASE*cam.zoom),-.52,.52)}
function keysAim(dt){const v=330*dt;if(G.run)aim((keys.has('arrowright')-keys.has('arrowleft'))*v,(keys.has('arrowdown')-keys.has('arrowup'))*v)}
const pause=()=>{fingers.clear();if(G.run)$('paused').hidden=!$('paused').hidden};$('pause').onclick=pause;$('resume').onclick=()=>{wake();$('paused').hidden=true};
document.addEventListener('visibilitychange',()=>{fingers.clear();if(document.hidden&&G.run)$('paused').hidden=false;last=0});
const spk=()=>{$('mute').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${opt.mute?'<path d="M17 9l5 6M22 9l-5 6"/>':'<path d="M17 9q2 3 0 6M20 6q4 6 0 12"/>'}</svg>`};spk();$('mute').onclick=()=>{opt.mute=!opt.mute;save('opt',opt);spk()};
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());

/* ===== Menus ===== */
function menu(){if(!open(opt.night))opt.night=0;save('opt',opt);for(const b of document.querySelectorAll('[data-d]'))b.setAttribute('aria-pressed',b.dataset.d==opt.diff);
 $('nights').innerHTML=NIGHTS.map((n,i)=>{const b=bestOf(opt.diff,i);return`<button data-n="${i}" ${open(i)?'':'disabled'} aria-pressed="${i==opt.night}" aria-label="Night ${i+1}, ${n.name}${open(i)?'':', locked'}">${i+1}<small>${b!==null?b:open(i)?'Open':'Locked'}</small></button>`}).join('');
 const N=NIGHTS[opt.night];$('brief').textContent=`Night ${opt.night+1}, ${N.name.toLowerCase()}: ${N.text} Score ${goalOf(opt.night)} to move on.`}
function home(){G.on=G.run=false;document.body.className='home';for(const i of['done','paused','field','howto'])$(i).hidden=true;$('home').hidden=false;cam.zoom=2;W=build(0);W.N={...W.N,near:128,far:150};W.feeder=null;group('hog',{x:4,z:138},{life:999});group('coyote',{x:-14,z:142},{life:999});add('bobcat',{x:20,z:134},{life:999});menu();fit()}
$('diffs').onclick=e=>{const b=e.target.closest('button');if(b){opt.diff=b.dataset.d;menu()}};$('nights').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){opt.night=+b.dataset.n;menu()}};
let after=null;const guide=fn=>{after=fn;$('home').hidden=true;$('field').hidden=false;$('field').scrollTop=0;$('gotit').textContent=fn?'Start hunting':'Got it'};
$('play').onclick=()=>{wake();if(!opt.seen){opt.seen=true;save('opt',opt);guide(()=>begin(opt.night))}else begin(opt.night)};$('how').onclick=()=>{$('home').hidden=true;$('howto').hidden=false;$('howto').scrollTop=0};$('howok').onclick=()=>{$('howto').hidden=true;$('home').hidden=false};
{const li=k=>`<li class="${S[k].good?'g':'n'}">${S[k].name}<b>${S[k].good?'+':'−'}${Math.abs(S[k].pts)}</b></li>`,a=Object.keys(S).filter(k=>S[k].good).sort((p,q)=>S[q].pts-S[p].pts),b=Object.keys(S).filter(k=>!S[k].good);$('ptl').innerHTML=a.map((k,i)=>li(k)+li(b[i])).join('')}
$('know').onclick=()=>guide(null);$('gotit').onclick=()=>{wake();const f=after;after=null;f?f():home()};$('quit').onclick=$('menu').onclick=home;
$('cards').innerHTML=Object.entries(S).map(([k,s])=>`<article class="${s.good?'':'no'}"><canvas width="270" height="150" data-k="${k}"></canvas><div><h3>${s.name}<span>${s.good?'+':'−'}${Math.abs(s.pts)}</span></h3><p>${s.look} ${s.move}</p></div></article>`).join('');
const gc=[...document.querySelectorAll('#cards canvas')].map(c=>({c,x:c.getContext('2d',{willReadFrequently:true}),k:c.dataset.k}));
function guideDraw(t){for(const{x,k}of gc){const s=S[k],q=.98;x.fillStyle=gray(66);x.fillRect(0,0,270,150);x.fillStyle=gray(80);x.fillRect(0,118,270,32);x.save();x.translate(k=='opossum'||k=='raccoon'?155:137,134);const z=k=='coyote'?.76:k=='bobcat'?.86:q*.85;x.scale(z,z);const cyc=t%6,mv=cyc<4?1:0;draw(x,k,{ph:still?.15:t*(k=='coyote'?1.1:k=='rabbit'?1.2:k=='opossum'?.5:.75)%1,move:still?1:mv,run:0,head:k=='hog'?.45:mv?0:.8,t});x.restore();const im=x.getImageData(0,0,270,150),d=new Uint32Array(im.data.buffer),L=PAL[0].lut;for(let i=0,j=0;i<d.length;i++,j+=4)d[i]=L[clamp(im.data[j]+NOISE[(i*7+(still?0:t*60000|0))&65535]*.7,0,255)|0];x.putImageData(im,0,0)}}
home();requestAnimationFrame(frame);window.__hunt={G,cam,get W(){return W},S,EYE,fire,begin,finish,view};
}
