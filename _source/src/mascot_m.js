// ---- ここから動き。世界（World）は「ページ」と「コタの部屋」の2つで、猫・フクロウ・赤い点・ボールの動きは共通
const D=document,H=D.documentElement,$=(t,c,x)=>{const e=D.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const R=(a,b)=>a+Math.random()*(b-a),pickOf=a=>a[Math.floor(Math.random()*a.length)],cl=(v,a,b)=>Math.max(a,Math.min(b,v)),sg=v=>v<0?-1:1;
const DPR=()=>Math.max(1,window.devicePixelRatio||1),unit=()=>{const d=DPR();return Math.max(1,Math.round((innerWidth<700?1.55:2)*d))/d};
const still=matchMedia('(prefers-reduced-motion:reduce)'),store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const buzz=()=>{try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}};
Object.assign(C,{r:'#c9574a',R:'#8f3830',q:'#e58a78',x:'#ff3b30',y:'#ffd9c9'});for(const k of'rRqxy')RGB[k]=[1,3,5].map(i=>parseInt(C[k].slice(i,i+2),16));
// マウスで使っているとき（PC）は、右クリックでも遊べる
const PC=matchMedia('(hover:hover) and (pointer:fine)').matches,migite=e=>e.pointerType==='mouse'&&(e.button===2||e.button===0&&e.ctrlKey);
// 長押し・タップ・ドラッグを見分ける。h.right＝右クリック。長押しになる前に指が動いたら、ふつうのスクロールにゆずる
function press(el,h){let p=null;const end=(e,ok)=>{if(!p||e.pointerId!==p.id)return;clearTimeout(p.tm);const q=p;p=null;h.up&&h.up();if(q.long){h.drop&&h.drop(q.drag,e)}else if(ok&&!q.mv)h.tap&&h.tap(e)};
 el.addEventListener('pointerdown',e=>{if(migite(e)){e.preventDefault();e.stopPropagation();h.right&&h.right(e);kick();return}if(e.button||p)return;e.stopPropagation();p={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.pointerType};try{el.setPointerCapture(e.pointerId)}catch(_){}h.down&&h.down(e);p.tm=setTimeout(()=>{if(p&&!p.mv){p.long=1;buzz();h.long&&h.long(e)}},h.ms||480)});
 el.addEventListener('pointermove',e=>{if(!p||e.pointerId!==p.id)return;const far=Math.hypot(e.clientX-p.x,e.clientY-p.y)>9;if(!p.long){if(far&&!p.mv){p.mv=1;clearTimeout(p.tm);if(h.free&&(p.t==='mouse'||h.free())){p.long=1;p.drag=1;h.lift&&h.lift(e)}}if(!p.long)return}if(far&&!p.drag){p.drag=1;h.lift&&h.lift(e)}if(p.drag)h.drag&&h.drag(e)});
 // スマホでは、指を離したあとに「クリック」がもう一度届く。それが、出たばかりの説明の「とじる」を押さないように止める
 el.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});el.addEventListener('pointerup',e=>end(e,true));el.addEventListener('pointercancel',e=>end(e,false));
 el.addEventListener('touchmove',e=>{if(p&&(p.long||h.free&&h.free()))e.preventDefault()},{passive:false});el.addEventListener('contextmenu',e=>e.preventDefault());el.addEventListener('dragstart',e=>e.preventDefault())}
class Sprite{constructor(w,cls){this.w=w;this.el=$('div','mks '+cls);this.cv=$('canvas');this.hit=$('i');this.el.append(this.cv,this.hit);w.box.append(this.el);this.x=this.y=this.z=0;this.dir=1;this.key='';this.on=true}
 paint(key,make,flip){if(key===this.key)return;this.key=key;const m=make();m.put(this.cv,flip);this.m=m;const s=this.w.s;this.cv.style.width=m.w*s+'px';this.cv.style.height=m.h*s+'px';let a=99,b=-1,c=99,d=-1;for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++)if(m.a[j*m.w+i]){const k=flip?m.w-1-i:i;if(k<a)a=k;if(k>b)b=k;if(j<c)c=j;if(j>d)d=j}const h=this.hit.style;h.left=a*s-4+'px';h.top=c*s-4+'px';h.width=(b-a+1)*s+8+'px';h.height=(d-c+1)*s+8+'px'}
 place(ax,ay){const s=this.w.s,d=DPR(),q=v=>Math.round(v*d)/d;this.px=this.x-ax*s;this.py=this.y-this.z-ay*s;this.el.style.transform=`translate(${q(this.x-ax*s)}px,${q(this.y-this.z-ay*s)}px)`;if(this.w.room)this.el.style.zIndex=Math.round(this.zi||this.y)}
 show(v){this.on=v;this.el.style.display=v?'':'none'}}
// ---- コタ
const LOW=['loaf','sleep','side'],TALL=['sit','loaf','sleep','sit','side','loaf'];
const al=(a,n,x,y)=>Math.floor(a*n)%2?x:y,V0=k=>({...POSE.sit,e:k});
// くつろいでいる間のしぐさ。[長さ, 低い所でもできるか, 終わったあとの姿勢, コマの決め方]
const ACT={
 groom:[2.6,0,'sit',a=>al(a,3.4,POSE.groom,POSE.groom2)],yawn:[1.3,0,'sit',a=>a>.25&&a<1?POSE.yawn:V0('c')],str:[1.7,0,'stand',()=>POSE.str],strB:[1.5,0,'stand',()=>POSE.strB],
 look:[1.6,0,'sit',(a,c)=>{c.q.lx=a<.8?1:-1;return POSE.look}],tail:[1.2,1,0,(a,c)=>{c.q.tw=Math.round(Math.sin(a*11)*2);return POSE[c.rp]}],
 kaki:[2.2,0,'sit',a=>al(a,9,POSE.scrA,POSE.scrB)],kushami:[1.5,0,'sit',(a,c)=>{if(a>.75&&!c.pu){c.pu=1;c.w.puff&&c.w.puff(c,'くしゅん')}return a<.75?POSE.snzA:a<1.05?POSE.snzB:V0('o')}],
 onaka:[2.8,0,'sit',a=>al(a,3.1,POSE.belA,POSE.belB)],fumi:[3.4,0,'loaf',a=>al(a,2.6,POSE.knA,POSE.knB)],
 guru:[1.9,0,'sit',(a,c)=>{const d=Math.floor(a/.17);if(d!==c.sd){c.sd=d;if(a<1.6)c.dir*=-1}return a<1.6?POSE.spin:V0('h')}],
 goro:[2.6,0,'side',(a,c)=>{const d=Math.floor(a/.65);if(d!==c.sd){c.sd=d;if(d%2)c.dir*=-1}return al(a,2.3,POSE.roll,POSE.kick)}],
 mushi:[2.4,0,'sit',(a,c)=>{c.q.ly=1;c.q.lx=Math.sin(a*3)>0?1:-1;return a<1.1||a>1.9?POSE.look:al(a,6,POSE.bxA,POSE.bxB)}],
 naku:[1.1,0,'sit',(a,c)=>{if(a>.2&&!c.pu){c.pu=1;c.w.puff&&c.w.puff(c,'にゃー')}return a>.2&&a<.85?POSE.meow:POSE.sit}],
 yume:[1.4,1,'sleep',(a,c)=>{c.q.tw=al(a,7,1,0);return a<1.1?{...POSE.sleep,f:[[33+al(a,8,2,0),0],[31,0]]}:POSE.sleep}],
 mimi:[1,1,0,(a,c)=>{c.q.lx=a<.5?1:-1;return POSE[c.rp]}]},
 LA=['tail','mimi','yume','p','p'],TA=['groom','yawn','str','strB','look','tail','kaki','kushami','onaka','fumi','guru','goro','mushi','naku','p','p','tail'];
class Cat extends Sprite{constructor(w){super(w,'kota');this.cur=POSE.sit;this.ph=0;this.fr=0;this.base=0;this.vx=this.vy=0;this.bl=0;this.nb=2;this.go('rest');this.shadow=$('i','mksh');this.el.prepend(this.shadow)}
 go(st,o={}){this.st=st;this.pin=null;this.t=0;this.n=0;Object.assign(this,{o});this.sub=null}
 rest(low,first){this.low=low;this.go('rest');this.rp=first||pickOf(low?LOW:TALL);this.rt=R(7,15);this.act=null}
 moveTo(x,y,run,cb){this.go('move',{x,y,run,cb});this.vx=this.vx||0}
 leap(x,y,z,h,d,cb){this.dir=Math.abs(x-this.x)>4?sg(x-this.x):this.dir;this.go('leap',{x0:this.x,y0:this.y,z0:this.z,x,y,z:z||0,h,d,cb});this.base=z||0}
 step(dt){this.t+=dt;this.nb-=dt;if(this.nb<0){this.bl=.14;this.nb=R(2,6)}this.bl-=dt;const f=this['s_'+this.st];const p=f.call(this,dt);this.fr+=dt;if(this.fr>=.075||this.snap){const k=this.snap?1:Math.min(1,this.fr/.075*(this.quick?.75:.42));this.fr=0;this.snap=false;const g=lerpN(this.cur,p,k);this.cur=g;const q=this.q||{},qq={...q,bl:this.bl>0&&p.e!=='c'};if(this.st==='rest'){qq.br=Math.sin(this.t*1.7)>.2?1:0;qq.tw=q.tw}
   const key=JSON.stringify([g,qq,this.dir],(k,v)=>typeof v==='number'?Math.round(v*2)/2:v);this.paint(key,()=>kota(g,qq),this.dir<0)}
  this.place(PW/2,GY);const s=this.w.s;this.shadow.style.cssText=`left:${(PW/2-13)*s}px;top:${(GY-2)*s+this.z-this.base}px;width:${26*s}px;height:${3*s}px;opacity:${this.w.play||this.w.room?.5:0}`}
 busy(){return this.st!=='rest'&&this.st!=='gone'}
 s_gone(){return POSE.sit}
 doAct(n){this.act=n;this.at=0;this.pu=0;this.sd=0;if(ACT[n][2])this.rp=ACT[n][2]}
 s_rest(dt){this.quick=0;this.q={lx:this.look?this.look.x:0,ly:this.look?this.look.y:0,tw:0};const T=this.t;if(still.matches&&!this.w.room)return POSE[this.rp];
  if(this.pin){this.q.tw=Math.round(Math.sin(T*1.6)*1.6);if(this.pin==='sleep'&&this.w.zz)this.w.zz(this,dt);return POSE[this.pin]}
  if(this.act){this.at+=dt;const A=ACT[this.act];if(this.at<A[0]){this.quick=A[0]<2.7&&/kaki|guru|kushami|mushi|goro/.test(this.act);return A[3](this.at,this)}this.act=null}
  if(T>this.rt){this.t=0;this.rt=this.w.room?R(4,9):R(6,14);const a=pickOf(this.low?LA:TA);if(a==='p'||a==='yume'&&this.rp!=='sleep')this.rp=pickOf(this.low?LOW:TALL);else this.doAct(a)}
  if((this.rp==='sleep'||this.rp==='side')&&this.w.zz)this.w.zz(this,dt);return POSE[this.rp]}
 run(dt,tx,ty,max,acc=900){const dx=tx-this.x,dy=ty-this.y,d=Math.hypot(dx,dy)||1,v=Math.min(max,40+d*4.2),ax=dx/d*v,ay=dy/d*v,k=Math.min(1,acc/Math.max(120,max)*dt*2.2);this.vx+=(ax-this.vx)*k;this.vy+=(ay-this.vy)*k;this.x+=this.vx*dt;this.y+=this.vy*dt;const sp=Math.hypot(this.vx,this.vy);if(Math.abs(this.vx)>14)this.dir=sg(this.vx);const s=this.w.s;this.quick=1;if(sp>150*s/1.6){this.ph+=sp*dt/(46*s);return run(this.ph%1)}this.ph+=sp*dt/(17*s);return sp<6?POSE.stand:walk(this.ph%1)}
 s_move(dt){const o=this.o;this.q={};const p=this.run(dt,o.x,o.y,o.run||80);if(Math.hypot(o.x-this.x,o.y-this.y)<5){this.x=o.x;this.y=o.y;this.vx=this.vy=0;const c=o.cb;this.go('rest');this.rp='sit';this.rt=9;c&&c()}return p}
 s_leap(){const o=this.o,k=Math.min(1,this.t/o.d);this.x=o.x0+(o.x-o.x0)*k;this.y=o.y0+(o.y-o.y0)*k;this.z=o.z0+(o.z-o.z0)*k+o.h*4*k*(1-k);this.q={};this.quick=1;if(k===1){this.z=o.z;this.vx=this.vy=0;const c=o.cb;this.go('rest');this.rp='sit';c&&c()}return k<.3?POSE.leapA:k<.68?POSE.leapB:POSE.leapC}
 s_wait(){const o=this.o,f=typeof o.p==='function'?o.p(this.t):POSE[o.p];this.q=o.q||{};if(this.t>o.d){this.go('rest');this.rp='sit';o.cb&&o.cb()}return f}
 wait(p,d,cb,q){this.go('wait',{p,d,cb,q})}
 // さわられたら、びくっとして逃げる
 startle(cb){this.vx=this.vy=0;this.look=null;this.go('wait',{p:()=>{const k=Math.min(1,this.t/.26);this.z=this.base+Math.sin(k*Math.PI)*16;return POSE.fright},d:.3,cb:()=>{this.z=this.base;cb()}})}
 // 持ち上げ
 hold(){this.st!=='held'&&this.go('held');this.vx=this.vy=0;this.hv=0;this.act=null;this.base=0;this.quick=1}
 s_held(){const v=this.hv=(this.hv||0)*.86,a=cl(v*.05,-7,7)*this.dir,b=Math.sin(this.t*5)*.8;const p=POSE.held;this.q={ly:0};return{...p,h:[p.h[0]-a*.5,p.h[1],p.h[2]],r:[[27-a+b,1],[22-a-b,1]],f:[[31-a*.4,16+b],[24-a*.4,15-b]],t:[18-a*.6,6,16-a,2]}}
 dropTo(z,cb){this.go('fall',{v:0,z,cb});this.base=z}
 s_fall(dt){this.quick=1;this.q={};this.o.v+=1500*dt;this.z-=this.o.v*dt;if(this.z<=this.o.z){this.z=this.o.z;const c=this.o.cb;this.wait('land',.28,c)}return POSE.fall}
 // じゃれる。遠い→追う、近い→ふせて腰をふる→飛びつく、手もと→押さえる・猫パンチ・蹴る、高い→立ち上がる・跳ぶ
 hunt(){if(this.st!=='hunt'){this.go('hunt');this.sub='see';this.st0=0;this.act=null}}
 sb(n){this.sub=n;this.st0=0;this.k=0}
 s_hunt(dt){const w=this.w,T=w.toy,s=w.s,u=s*14;this.st0+=dt;const a=this.st0;this.quick=1;if(!T){this.go('rest');this.rp='sit';this.rt=4;return POSE.sit}
  const ty=w.floor(T.y),up=Math.max(0,T.z+(ty-T.y)),dx=T.x-this.x,dy=ty-this.y,adx=Math.abs(dx),sp=Math.hypot(T.vx,T.vy);this.q={lx:adx<8?0:sg(dx)*this.dir,ly:up>20?1:0};
  if(this.base>0&&this.sub!=='down'){this.sb('down');this.leap(cl(this.x+sg(dx)*34*s/1.6,w.b().l+20,w.b().r-20),w.floor(this.y+12),0,10,.34+this.base/520,()=>this.hunt());return POSE.leapA}
  const near=adx<u*2.1&&Math.abs(dy)<u*1.3,face=()=>{if(adx>7)this.dir=sg(dx)},hold=()=>{T.grab=0};
  if(T.idle>7&&!['kick','bat','catch','bored'].includes(this.sub)){this.sb('bored');this.bp=pickOf(['sit','loaf','groom','side'])}
  switch(this.sub){
  case'see':face();if(a>.28)this.sb('chase');return POSE.look;
  case'bored':if(T.idle<.3){this.sb('see');return POSE.look}if(a>9){this.st0=0;this.bp=pickOf(['sit','loaf','groom','sleep'])}if(near&&T.idle>2&&a%5>4.2){face();return Math.floor(a*6)%2?POSE.batU:POSE.batD}return this.bp==='groom'?(a<3?(Math.floor(a*3.4)%2?POSE.groom:POSE.groom2):POSE.sit):POSE[this.bp];
  case'chase':{if(up>26*s&&adx<u*2){this.vx*=.7;this.vy=0;this.sb('rear');return POSE.look}
   if(adx<u*6&&adx>u*1.9&&Math.abs(dy)<u*2.2&&sp<130&&a>.22&&up<26*s){this.vx=this.vy=0;this.sb('stalk');this.sl=R(.4,.95);face();return POSE.crouch}
   if(near&&up<26*s&&a>.12){face();this.vx*=.4;this.vy=0;this.sb(sp>230?'swat':pickOf(['catch','bat']));return POSE.crouch}
   if(Math.hypot(this.vx)>190*s/1.6&&sg(dx)!==sg(this.vx)&&adx>u){this.sb('skid');return POSE.skid}
   return this.run(dt,T.x-sg(dx)*u*1.05,ty,cl(150+adx*1.1+sp*.6,170,520)*s/1.6)}
  case'skid':this.vx*=1-Math.min(1,dt*7);this.x+=this.vx*dt;if(a>.24){this.vx=0;face();this.sb('chase')}return POSE.skid;
  case'stalk':face();if(adx>u*7.5||sp>420){this.sb('chase');return POSE.crouch}if(a>this.sl||a>.25&&adx<u*1.6){const px=T.x+T.vx*.16,py=w.floor(T.y+T.vy*.16);this.leap(cl(px-sg(dx)*u*.8,w.b().l+20,w.b().r-20),py,0,R(20,38)*s/1.6,.36,()=>{this.go('hunt');this.sb('hitchk')});return POSE.leapA}return a>.18&&Math.floor(a*9)%2?POSE.wig:POSE.crouch;
  case'hitchk':if(near&&up<26*s){this.sb('catch');if(T.kind==='ball'&&!T.held){T.vx*=.1;T.vy*=.1;T.vz=0}}else this.sb('chase');return POSE.catch;
  case'catch':face();if(!near||T.held&&sp>260){this.sb('chase');return POSE.catch}if(a>.5){this.nbt=Math.floor(R(3,7));this.sb(T.kind==='ball'&&!T.held&&Math.random()<.35?'kick':pickOf(['bat','bat','bat','roll','box','hop']))}return POSE.catch;
  case'swat':case'bat':{if(!near||up>26*s){this.sb('chase');return POSE.batU}const i=Math.floor(a*6.5);if(i!==this.k){this.k=i;if(adx>8)face();if(i%2===1&&T.kind==='ball'&&!T.held){T.vx+=this.dir*R(90,260);T.vy+=R(-60,60);T.vz=R(30,170);T.idle=0;if(Math.random()<.5){this.sb('see')}}if(i%2===1&&T.kind==='dot'&&!T.held&&Math.random()<.35){T.vx+=this.dir*R(120,330);T.vy+=R(-160,160);T.idle=0}if(i>(this.nbt||5)*2)this.sb(pickOf(['catch','stalk2','roll','box','hop']))}return i%2?POSE.batD:POSE.batU}
  case'stalk2':face();this.x-=this.dir*dt*30;if(a>.6){this.sl=.3;this.sb('stalk')}return POSE.crouch;
  case'roll':if(!near||a>1.6||sp>300){this.sb('chase');return POSE.crouch}return Math.floor(a*6)%2?POSE.roll:POSE.kick;
  case'box':if(!near||a>1.5||up>26*s){this.sb('chase');return POSE.bxA}face();if(Math.floor(a*7)!==this.k){this.k=Math.floor(a*7);if(T.kind==='ball'&&!T.held&&this.k%3===2){T.vx+=this.dir*R(60,160);T.vz=R(90,200);T.idle=0}}return al(a,7,POSE.bxA,POSE.bxB);
  case'hop':face();{const k=(a*3.2)%1;this.z=Math.sin(k*Math.PI)*9*s/1.6;this.x=cl(this.x-this.dir*dt*70*s/1.6,w.b().l+20,w.b().r-20);if(a>.94){this.z=0;this.sl=.35;this.sb('stalk')}return POSE.fright}
  case'kick':if(T.kind!=='ball'||T.held){this.sb('chase');return POSE.crouch}T.x=this.x+this.dir*8*s;T.y=this.y+1;T.z=9*s;T.vx=T.vy=T.vz=0;T.idle=0;if(a>1.5){T.vx=this.dir*R(180,340);T.vz=R(120,240);this.sb('see')}return Math.floor(a*9)%2?POSE.roll:POSE.kick;
  case'rear':face();if(up<=26*s||adx>u*2.6){this.sb('chase');return POSE.rear}if(a>R(.7,1.6)&&up>40*s){const h=Math.min(up-20*s,95*s);this.go('leap',{x0:this.x,y0:this.y,z0:0,x:cl(T.x-this.dir*u*.6,w.b().l+20,w.b().r-20),y:this.y,z:0,h,d:.36+h/600,cb:()=>{this.go('hunt');this.sb('chase')}});return POSE.leapA}return Math.floor(a*5)%2?POSE.rearB:POSE.rear}
  this.sb('chase');return POSE.stand}
}
const lerpN=(a,b,t)=>{const o={};for(const k in b){const x=a[k],y=b[k];o[k]=Array.isArray(y)&&Array.isArray(x)?y.map((v,i)=>Array.isArray(v)?v.map((q,j)=>x[i]&&x[i][j]!=null?x[i][j]+(q-x[i][j])*t:q):x[i]!=null?x[i]+(v-x[i])*t:v):typeof y==='number'&&typeof x==='number'&&!['hide','tf','up','pf','mo','puff'].includes(k)?x+(y-x)*t:y}return o};
// ---- ミミ
class Owl extends Sprite{constructor(w){super(w,'mimi');this.st='perch';this.t=0;this.nb=2;this.bl=0;this.act={};this.nx=3}
 fly(x,y,cb,o={}){const d=Math.hypot(x-this.x,y-this.y);this.st='fly';this.t=0;this.f={x0:this.x,y0:this.y,x,y,cb,d:o.d||cl(d/260,.7,1.9),h:o.h!=null?o.h:cl(d*.22,18,70),grab:o.grab}}
 step(dt){this.t+=dt;this.nb-=dt;if(this.nb<0){this.bl=.15;this.nb=R(2.5,7)}this.bl-=dt;let k='p',q={bl:this.bl>0};
  if(this.st==='fly'){const f=this.f,a=Math.min(1,this.t/f.d),e=a<.5?2*a*a:1-(2-2*a)**2/2;this.x=f.x0+(f.x-f.x0)*e;this.y=f.y0+(f.y-f.y0)*e-f.h*4*e*(1-e);const g='umdm'[Math.floor(this.t*11)%4];k=g;q={grab:f.grab||a>.86||a<.08,lx:sg(f.x-f.x0),dy:g==='d'?-1:0};if(a===1){this.st='perch';this.t=0;f.cb&&f.cb()}}
  else if(this.st==='hover'){k='umdm'[Math.floor(this.t*11)%4];q={grab:this.grab,ly:1,dy:k==='d'?-1:0};if(this.t>this.hd){this.st='perch';this.hc&&this.hc()}}
  else{if(!still.matches||this.w.room){this.nx-=dt;if(this.nx<0){this.nx=R(2,6);const n=pickOf(['','','','pr','st','kubi','uto','ashi','haba','hoo']);this.big=n;this.bt=0;this.act=pickOf([{},{},{lx:1},{lx:-1},{tl:1,hd:1,lx:1},{tl:-1,hd:1,lx:-1},{ly:1}])}}if(!this.hug&&!this.look)q={...q,...this.act};else if(this.look)q={...q,...this.look};
   if(this.big&&!this.hug){const a=this.bt+=dt,B={pr:[2.6,()=>({pr:1,st:a%.8<.4?-1:0})],st:[2.4,()=>a<1.2?{st:1}:{st:1,sd:1}],kubi:[2.4,()=>a<.4?{lx:1}:a<.6?{lx:1,tl:1}:a<1.5?{bk:1}:a<1.8?{lx:-1,tl:-1}:{lx:-1}],uto:[3.4,()=>a%1.7<1.2?{bl:1,hd:Math.min(1,Math.floor(a%1.7/.5))}:{hd:0}],ashi:[1.6,()=>({fo:a%.5<.25?1:-1})],haba:[.9,()=>({})],hoo:[1.5,()=>{if(a>.3&&!this.ho){this.ho=1;this.w.puff&&this.w.puff(this,'ホー')}return{pf:a>.3&&a<1.1?1:0,bl:a>.3&&a<1.1}}]}[this.big];if(a>B[0]){this.big='';this.ho=0}else{q={...q,...B[1]()};if(this.big==='haba')k='mdmu'[Math.floor(a*9)%4]}}
   if(this.hug){q={bl:this.hug>1||q.bl,hug:1,lx:-1,ly:1,...(this.hug<2&&this.look||{})};if(this.hug>1&&this.w.zz)this.w.zz(this,dt)}if(this.wv>0){this.wv-=dt;q.wv=Math.floor(this.wv*6)%2}}
  this.paint(k+JSON.stringify(q),()=>mimi(k,q));this.place(OW/2,31)}
 hover(d,cb,grab){this.st='hover';this.t=0;this.hd=d;this.hc=cb;this.grab=grab}}
// ---- 赤い点とボール
class Toy extends Sprite{constructor(w,kind,x,y){super(w,'toy '+kind);this.kind=kind;this.x=x;this.y=y;this.vx=this.vy=this.vz=0;this.idle=0;this.a=0;this.hit.remove()}
 to(x,y,dt){const w=this.w,g=w.room&&this.kind==='ball',ny=g?w.floor(y):y,nz=g?Math.max(0,w.b().t-y):0,k=dt>0?1/Math.max(.008,dt):0,vx=(x-this.x)*k,vy=(ny-nz-this.y+this.z)*k;if(Math.hypot(x-this.x,ny-this.y,nz-this.z)>2)this.idle=0;this.vx=this.vx*.5+vx*.5;this.vy=this.vy*.5+vy*.5;this.a+=(x-this.x)/(5*w.s);this.x=x;this.y=ny;this.z=nz}
 let(){this.held=0;const w=this.w;const m=this.kind==='dot'?900:1100,v=Math.hypot(this.vx,this.vy);if(v>m){this.vx*=m/v;this.vy*=m/v}if(performance.now()-this.mt>90)this.vx=this.vy=0;if(this.kind==='ball'){if(w.room){this.vz=Math.max(0,-this.vy*.8);this.vy=Math.max(-90,Math.min(220,this.vy*.35))}else this.vz=Math.min(240,v*.3)}}
 step(dt){this.idle+=dt;const w=this.w,b=w.b(),s=w.s,r=4*s;if(this.held){if(performance.now()-this.mt>60){this.vx*=.7;this.vy*=.7}}else{const B=this.kind==='ball';this.x+=this.vx*dt;this.y+=this.vy*dt;const air=this.z>1,f=Math.exp(-dt*(B?(air?.2:1.1):1.5));this.vx*=f;this.vy*=f;if(B){this.a+=this.vx*dt/(5*s);this.z+=this.vz*dt;this.vz-=1100*dt;if(this.z<=0){this.z=0;this.vz=this.vz<-70?-this.vz*.55:0}}
   if(Math.hypot(this.vx,this.vy)>30)this.idle=0;if(this.x<b.l+r&&this.vx<0||this.x>b.r-r&&this.vx>0)this.vx*=-.75;const t=B||!w.room?b.t+(B&&w.room?0:r):w.top()+r;if(this.y<t&&this.vy<0||this.y>b.b-r&&this.vy>0)this.vy*=-.75;this.x=cl(this.x,b.l+r,b.r-r);this.y=cl(this.y,t,b.b-r)}
  if(this.kind==='dot')this.paint('dot',()=>{const m=new Pix(7,7);m.disc(3,3,2.4,'x');m.p(2,2,'y');return m});else{const i=((Math.round(this.a*2)%8)+8)%8;this.paint('b'+i,()=>{const m=new Pix(13,13);m.disc(6,6,4.6,'r');const a=i*Math.PI/4,c=Math.cos(a),n=Math.sin(a);for(const o of[-2.6,0,2.6])for(let k=-4;k<=4;k+=.5){const x=6+c*k-n*o,y=6+n*k+c*o;if(m.g(Math.round(x),Math.round(y))==='r')m.p(x,y,'R')}m.p(4,3,'q');m.p(5,3,'q');m.p(4,4,'q');m.rim('o');return m})}
  this.zi=this.y+(this.kind==='dot'?500:2);this.place(this.m.w/2,this.kind==='dot'?3.5:11)}}
// ---- 動かす役
const worlds=new Set;let raf=0,tmr=0,last=0;
function tick(n){raf=0;tmr=0;if(D.hidden)return;const now=performance.now(),dt=Math.min(.05,(now-last)/1000||.016);last=now;let hot=false;for(const w of worlds)if(!w.pause)try{if(w.step(dt))hot=true}catch(e){if(window.__mk)console.error(e);w.cat.z=w.cat.base=0;w.cat.cur=POSE.sit;w.cat.rest(false,'sit')}kick(hot)}
function kick(hot=true){if(D.hidden||![...worlds].some(w=>!w.pause))return;if(hot){if(tmr){clearTimeout(tmr);tmr=0}if(!raf)raf=requestAnimationFrame(tick)}else if(!raf&&!tmr)tmr=setTimeout(()=>{last=performance.now()-60;tick()},90)}
D.addEventListener('visibilitychange',()=>{if(!D.hidden){last=performance.now();kick()}});
// 遊びの操作（赤い点・ボール・持ち上げ）。layer の上のタッチを受ける
function toys(w,layer,menu,right){let lt=0;const xy=e=>w.xy(e),mk=(k,p)=>{if(w.toy&&w.toy.kind!==k){w.toy.el.remove();w.toy=null}if(!w.toy)w.toy=new Toy(w,k,p.x,p.y);return w.toy};w.newToy=mk;
 const mv=e=>{const t=w.toy;if(!t||!t.held)return;const n=performance.now(),p=xy(e);t.to(p.x,p.y,(n-t.mt)/1000);t.mt=n};
 const dn=e=>{if(w.mode==='lift'||w.mode==='oya'||w.mode==='te')return;const p=xy(e),t=mk(w.mode==='ball'?'ball':'dot',p);t.held=1;t.idle=0;t.mt=performance.now()-16;t.vx=t.vy=t.vz=0;t.x=p.x;t.to(p.x,p.y,0);t.idle=0;w.awake();kick()},up=()=>{const t=w.toy;if(t&&t.held){t.let();kick()}};
 press(layer,{ms:650,down:dn,long:menu,right:right||menu,free:()=>true,up,tap:e=>w.mode==='oya'?w.oya&&w.oya(xy(e)):w.mode==='te'&&w.te&&w.te(xy(e))});layer.addEventListener('pointermove',mv)}
// コタの体にさわったとき
function petCat(w,h){const c=w.cat;press(c.hit,{right:h.right,free:()=>(w.play||w.room)&&w.mode==='lift',tap:()=>h.tap(),lift:e=>{const p=w.xy(e);c.hold();c.z=0;c.show(true);c.x=p.x;c.y=p.y+30*w.s;w.lifting=1;h.lift&&h.lift();kick()},drag:e=>{const p=w.xy(e);c.hv=(c.hv||0)+(p.x-c.x);if(Math.abs(p.x-c.x)>3)c.dir=sg(p.x-c.x);c.x=p.x;c.y=p.y+30*w.s;kick()},drop:(dragged)=>{w.lifting=0;if(dragged)h.drop();else h.long();kick()}})}
const puff=function(sp,t){if(still.matches&&!this.room)return;const i=$('i','mkz mkn',t),o=sp instanceof Owl;i.style.left=sp.x+(o?12:sp.dir*15)*this.s-(o?0:14)+'px';i.style.top=sp.y-sp.z-(o?32:44)*this.s+'px';this.box.append(i);setTimeout(()=>i.remove(),2100)};
const zz=function(c,dt){if(still.matches&&!this.room)return;c.zt=(c.zt||0)+dt;if(c.zt>2.4){c.zt=0;const i=$('i','mkz','z');i.style.left=c.x+(c.dir||.5)*14*this.s+'px';i.style.top=c.y-c.z-17*this.s+'px';this.box.append(i);setTimeout(()=>i.remove(),2100)}};
// ふきだし
// kp=1 のせりふ（さわった物の説明など）は、読み終わるまで、ほかのひとりごとで消さない。長い文ほど、長く出す
function say(w,sp,text,ms=3600,kp){const now=performance.now();if(!kp&&w.kp>now)return;ms=Math.max(ms,1500+text.length*(kp?150:95));w.kp=kp?now+ms:0;w.bub&&w.bub.remove();const b=$('div','mkb',text);w.box.append(b);w.bub=b;const s=w.s,bd=w.b(),wd=b.offsetWidth,up=sp instanceof Owl?26*s:34*s;b.style.left=cl(sp.x-wd/2,bd.l+8,bd.r-wd-8)+'px';let y=sp.y-sp.z-up-b.offsetHeight-4;if(y<(w.room?4:scrollY+62))y=sp.y+10;b.style.top=y+'px';clearTimeout(w.bt);w.bt=setTimeout(()=>b.remove(),ms)}
