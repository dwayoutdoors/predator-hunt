/* Animals drawn as heat images. Units: 100 = shoulder height, facing +x, ground at y=0 (up is negative).
   Grey level = temperature. `size` is yards per 100 units. */
const Animals=(()=>{
let K=1;const BG=72,shade=v=>{v=BG+(v-BG)*K;return`rgb(${v|0},${v|0},${v|0})`};
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
function blob(c,p){const n=p.length;c.beginPath();c.moveTo((p[n-1][0]+p[0][0])/2,(p[n-1][1]+p[0][1])/2);for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}c.closePath()}
function poly(c,p,v){c.fillStyle=shade(v);c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fill()}
function oval(c,x,y,rx,ry,v,r=0){c.fillStyle=shade(v);c.beginPath();c.ellipse(x,y,rx,ry,r,0,TAU);c.fill()}
function limb(c,x0,y0,x1,y1,w0,w1,v){const a=Math.atan2(y1-y0,x1-x0),s=Math.sin(a)/2,k=Math.cos(a)/2;c.fillStyle=shade(v);c.beginPath();c.moveTo(x0+s*w0,y0-k*w0);c.lineTo(x1+s*w1,y1-k*w1);c.arc(x1,y1,w1/2,a-Math.PI/2,a+Math.PI/2);c.lineTo(x0-s*w0,y0+k*w0);c.arc(x0,y0,w0/2,a+Math.PI/2,a+Math.PI*1.5);c.fill()}
/* tapered chain through points [x,y,width] */
function chain(c,p,v){for(let i=1;i<p.length;i++)limb(c,p[i-1][0],p[i-1][1],p[i][0],p[i][1],p[i-1][2],p[i][2],typeof v=='function'?v(i):v)}
function curl(p,n){const o=[];for(let i=0;i<=n;i++){const t=i/n*(p.length-1),k=Math.min(p.length-2,t|0),u=t-k,a=p[Math.max(0,k-1)],b=p[k],d=p[k+1],e=p[Math.min(p.length-1,k+2)];o.push([0,1,2].map(j=>.5*(2*b[j]+(d[j]-a[j])*u+(2*a[j]-5*b[j]+4*d[j]-e[j])*u*u+(3*b[j]-a[j]-3*d[j]+e[j])*u*u*u)))}return o}

const S={
coyote:{name:'Coyote',pts:100,good:true,size:.0068,walk:2.4,trot:5.5,run:12.5,A:30,lift:16,
 body:[[62,-86],[46,-104],[5,-97],[-45,-101],[-68,-90],[-62,-58],[-28,-54],[12,-46],[46,-44],[62,-62]],back:142,belly:216,
 legs:{f:[44,-60,17,9],b:[-50,-66,23,8],knee:8},pivot:[50,-86],down:.95,
 hit:[-2,-76,70,30],vit:[34,-70,15],head:[88,-122,24],
 tail(c,w,run){const u=run*34;chain(c,curl([[-62,-88,12],[-80,-74-u*.6,20],[-96,-48-u*1.4,19],[-104,-28-u*1.7,5]],9),i=>i>7?95:150)},
 face(c){chain(c,[[-6,4,40],[18,-20,32],[34,-32,26]],i=>i==1?172:190);poly(c,[[26,-42],[20,-72],[37,-48]],205);oval(c,36,-36,16,14,205);chain(c,[[42,-33,20],[58,-27,12],[71,-24,8]],222);poly(c,[[34,-44],[33,-77],[49,-46]],238);oval(c,47,-39,3.4,3,255);oval(c,73,-25,3.4,3,90)},
 look:'Long legs, slim muzzle, tall pointed ears. Bushy tail hangs low.',move:'Trots along steadily, then stops to look.'},
hog:{name:'Feral hog',pts:75,good:true,size:.0088,walk:1.3,trot:4.5,run:8.5,A:17,lift:9,
 body:[[66,-84],[42,-112],[8,-108],[-36,-100],[-72,-84],[-80,-58],[-62,-36],[-20,-28],[30,-28],[62,-36]],back:158,belly:206,
 legs:{f:[40,-44,18,9],b:[-56,-50,24,9],knee:4},pivot:[52,-72],down:.32,
 hit:[-4,-68,80,40],vit:[36,-62,16],head:[88,-62,26],
 tail(c,w){chain(c,curl([[-76,-72,4],[-88,-60,3],[-90+Math.sin(w*3)*4,-38,3]],5),175);oval(c,-90+Math.sin(w*3)*4,-34,3,6,130)},
 face(c){c.beginPath();c.moveTo(-14,-34);c.quadraticCurveTo(22,-34,36,-12);c.quadraticCurveTo(50,2,72,8);c.lineTo(71,21);c.quadraticCurveTo(40,30,12,32);c.quadraticCurveTo(-8,32,-14,10);c.fillStyle=shade(196);c.fill();oval(c,70,14,5,8,222);poly(c,[[8,-24],[22,-46],[34,-20],[24,-8]],232);oval(c,38,-3,3,2.6,255);limb(c,56,20,58,11,4,2,105)},
 look:'Big wedge of a body on short legs. Head carried low, no neck.',move:'Travels in a group, nose down and rooting.'},
bobcat:{name:'Bobcat',pts:150,good:true,size:.0062,walk:1.3,trot:4.5,run:11.5,A:25,lift:14,
 body:[[56,-82],[36,-98],[-4,-90],[-42,-104],[-68,-96],[-70,-62],[-36,-54],[6,-46],[42,-46],[58,-60]],back:152,belly:214,
 legs:{f:[40,-60,21,14],b:[-50,-70,30,13],knee:7},pivot:[50,-84],down:.6,
 hit:[-4,-76,68,30],vit:[32,-70,15],head:[74,-98,25],
 tail(c,w){chain(c,curl([[-64,-94,12],[-78,-100,12],[-86,-112+Math.sin(w*2)*4,8]],4),i=>i>3?100:170)},
 face(c){limb(c,-6,2,18,-14,42,36,184);poly(c,[[8,-28],[9,-47],[24,-34]],205);poly(c,[[8,-22],[4,6],[20,12],[36,4],[40,-14]],190);oval(c,24,-17,20,18,212);oval(c,38,-11,9,8,236);poly(c,[[20,-32],[25,-51],[36,-30]],242);oval(c,33,-20,3.6,3,255);oval(c,46,-14,2.6,2.4,110)},
 look:'Round head and short face. Rump sits higher than the shoulders, stub tail.',move:'Slow, careful stalk with long pauses. Alone.'},
raccoon:{name:'Raccoon',pts:-75,good:false,size:.0037,walk:1,trot:2.4,run:5,A:20,lift:9,
 body:[[56,-58],[30,-86],[-10,-110],[-50,-102],[-78,-66],[-66,-28],[-10,-20],[44,-22],[60,-40]],back:132,belly:192,
 legs:{f:[40,-34,16,12],b:[-50,-40,24,14],knee:4},pivot:[48,-56],down:.35,
 hit:[-8,-62,70,40],vit:[24,-54,18],head:[74,-54,24],
 tail(c,w){chain(c,curl([[-70,-68,18],[-96,-62,27],[-124,-42,26],[-142,-24+Math.sin(w*2)*4,10]],12),i=>i%4<2?170:92)},
 face(c){limb(c,-8,0,14,-2,42,34,160);oval(c,10,-22,9,10,205);oval(c,22,-3,21,18,176);oval(c,26,-21,8,9,236);chain(c,[[34,2,20],[52,8,8]],216);oval(c,33,-3,10,6,248);oval(c,54,8,3.4,3,95)},
 look:'Hunched back and low head. Fat tail with rings, hot eye mask.',move:'Rolling waddle close to the ground.'},
opossum:{name:'Opossum',pts:-75,good:false,size:.0031,walk:.7,trot:1.4,run:2,A:18,lift:7,
 body:[[56,-50],[22,-80],[-24,-92],[-64,-74],[-78,-42],[-50,-14],[14,-12],[56,-24]],back:120,belly:170,
 legs:{f:[36,-26,12,8],b:[-52,-30,16,9],knee:3},pivot:[48,-46],down:.2,
 hit:[-8,-52,70,36],vit:[22,-44,18],head:[84,-42,24],
 tail(c,w){chain(c,curl([[-72,-40,9],[-104,-20,7],[-136,-22+Math.sin(w*1.5)*5,5],[-164,-48,3]],10),200)},
 face(c){oval(c,14,-20,9,9,245);poly(c,[[-6,-24],[26,-18],[66,10],[64,16],[20,20],[-6,18]],226);oval(c,8,-1,18,19,215);oval(c,26,-17,8,9,250);oval(c,34,-4,4,3,255);oval(c,66,12,3.4,3.4,130)},
 look:'Long cone of a face, round body, thin bare tail.',move:'Slowest thing out there. Shuffles and hardly runs.'},
rabbit:{name:'Rabbit',pts:-50,good:false,size:.0029,walk:2,trot:4,run:9.5,hop:true,A:24,lift:10,
 body:[[44,-58],[18,-82],[-24,-94],[-62,-72],[-72,-34],[-50,-6],[20,-6],[48,-28]],back:150,belly:205,
 legs:{f:[32,-26,12,8],b:[-40,-34,34,11],knee:3},pivot:[40,-56],down:.4,
 hit:[-10,-48,58,42],vit:[18,-42,18],head:[56,-72,22],
 tail(c){oval(c,-70,-34,11,11,225)},
 face(c){chain(c,[[4,-24,9],[-10,-58,13],[-15,-74,7]],225);chain(c,[[10,-26,9],[2,-62,13],[-1,-78,7]],250);oval(c,12,-13,20,16,206);oval(c,28,-7,10,9,222);oval(c,18,-17,4,4,255)},
 look:'Small and round with two tall, hot ears.',move:'Short hops, then sits dead still.'}};

/* pose: {ph gait phase, move 0..1, run 0..1, head 0..1 down, drop 0..1, t seconds, heat 0..1} */
function draw(c,kind,p){const s=S[kind],L=s.legs,A=s.A*(1+.75*p.run)*p.move,d=p.drop||0;K=p.heat??1;
 const gallop=p.run>.5||s.hop,off=gallop?[.08,0,.56,.5]:[.5,0,.25,.75],wave=Math.sin(p.ph*TAU);
 const bob=s.hop?-Math.max(0,wave)*(24+26*p.run)*p.move:Math.sin(p.ph*TAU*(gallop?1:2))*(gallop?7:1.6)*p.move,pitch=gallop?Math.cos(p.ph*TAU)*.11*p.move:0;
 const by=bob+d*Math.min(-L.f[1],-L.b[1])*.72;
 const leg=(l,i,far)=>{const q=(p.ph+off[i])%1,st=gallop?.4:.6;let fx,fy=0;if(q<st)fx=lerp(A,-A,q/st);else{const u=(q-st)/(1-st);fx=lerp(-A,A,u*u*(3-2*u));fy=-s.lift*(1+p.run*.8)*Math.sin(u*Math.PI)*p.move}
  const front=l===L.f,hx=l[0]+(far?7:0),hy=l[1]+by;fx+=hx+(front?2:-4);if(s.hop)fy+=bob;if(d){fx=lerp(fx,hx+(front?46:-34),d);fy*=1-d}
  const len=-l[1]*1.06,l1=len*.5,D=clamp(Math.hypot(fx-hx,fy-hy),1,len-.1),a=Math.atan2(fy-hy,fx-hx),k=Math.sqrt(Math.max(0,l1*l1-D*D/4)),dir=front?-1:1;
  const kx=(hx+fx)/2+Math.sin(a)*k*dir,ky=(hy+fy)/2-Math.cos(a)*k*dir,v=far?168:212;
  limb(c,hx,hy,kx,ky,l[2],l[3]*1.2,v);limb(c,kx,ky,fx,fy-3,l[3]*1.15,l[3]*.8,v-8);limb(c,fx-1,fy-3,fx+l[3]*(s.hop&&!front?1.6:.7),fy-3,l[3]*.8,l[3]*.6,v-22)};
 leg(L.b,2,1);leg(L.f,0,1);
 c.save();c.translate(0,by);c.rotate(pitch*(1-d));s.tail(c,p.t,p.run);
 let g=c.createLinearGradient(0,-105,0,-25);g.addColorStop(0,shade(s.back));g.addColorStop(.55,shade((s.back+s.belly)/2+6));g.addColorStop(1,shade(s.belly));c.fillStyle=g;blob(c,s.body);c.fill();
 if(kind=='hog'){c.lineWidth=5;c.strokeStyle=shade(118);c.beginPath();c.moveTo(-52,-93);c.quadraticCurveTo(10,-112,58,-96);c.stroke()}
 if(kind=='bobcat')for(const q of[[-46,-84],[-30,-74],[-14,-82],[4,-72],[-52,-68],[18,-82],[-22,-62]])oval(c,q[0],q[1],4.5,3.5,140);
 c.restore();leg(L.b,3,0);leg(L.f,1,0);
 c.save();c.translate(s.pivot[0],s.pivot[1]+by);c.rotate(pitch*.5+lerp((p.head||0)*s.down+Math.sin(p.t*1.7)*.03,.5,d));s.face(c);c.restore()}
return{S,draw}})();
