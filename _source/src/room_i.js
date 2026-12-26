// ---- 部屋の絵と、呪いの品。絵柄はどれもこの部屋のために考えたもので、実在の作品の写しではない
const pickS=(a,rn)=>a[Math.floor(rn()*a.length)];
const pen=x=>(c,a,b,i,j)=>{x.fillStyle=c;x.fillRect(Math.round(a),Math.round(b),Math.round(i),Math.round(j))};
// 間取り。画面の大きさから決める（単位はドット）
function madori(w,h){const ft=Math.round(h*.6),sh=Math.round(cl(ft*.2,30,46)),sw=Math.min(62,Math.round(w*.27)),y0=ft+3,py=Math.max(40,Math.round(ft*.3)),px=w-41,c0=w-58,t2=Math.round(cl(ft-py-46,40,132)),t1=Math.round(t2*.5);
 const wx=12,ww=Math.round(Math.min(w*.52,w-116)),wy=11,wh=Math.round(cl(ft*.5,50,130)),yb=wy+wh+7,ey=ft+(h-ft)*.5,M={w,h,ft,sh,sw,y0,py,px,c0,t1,t2,wx,ww,wy,wh,ex:w*.5,ey};
 // 乗れる台。via=そこへ行くまでに踏む台
 M.pf={hon:{l:30,r:sw-4,y:y0,z:sh},dai:{l:c0-2,r:c0+22,y:y0,z:t1},ue:{l:w-30,r:w-6,y:y0,z:t2,via:'dai'},mado:{l:wx+24,r:wx+ww-14,y:y0-1,z:y0-1-(wy+wh+3),via:'hon'},su:{l:px-30,r:px-12,y:y0,z:y0-py,via:'ue'}};
 // 机。窓がよく見える所に置く。となりにテレビ。大事件のとき、ミミがコタをここへ避難させる
 const wide=c0-sw>200,fr=c0-6-sw-3,dw=wide?50:Math.min(50,fr-47),dl=wide?sw+42:sw+3,dh=26;M.dk={x:dl,w:dw,h:dh};M.pf.tsukue={l:dl+2,r:dl+dw-2,y:y0,z:dh};
 // 品物の場所
 const g=ft-12-yb,iy=yb+Math.max(2,Math.round((g-28)*.42)),x0=sw+8,x1=c0-8,n=x1-x0,I={};I.san={x:x0+Math.round(n*.02),y:iy,w:24,h:28};I.kagami={x:x0+Math.round(n*.5)-8,y:iy+1,w:17,h:27};I.moe={x:x1-Math.round(n*.02)-24,y:iy,w:24,h:28};
 if(n<72){I.kagami={x:x0+n/2-6,y:iy+2,w:13,h:24};I.san={...I.san,w:21,x:x0};I.moe={...I.moe,w:21,x:x1-21}}
 if(y0-sh-yb>30)I.men={x:14,y:yb+Math.round((y0-sh-yb-20)*.4),w:16,h:19};else if(n>150)I.men={x:x0+Math.round(n*.25)+6,y:iy+4,w:16,h:19};
 // テレビ。背の低い部屋では、台をなくして床に置く
 {const low=ft-yb<78,bh=33,sth=low?3:12,tw=43,tx=wide?Math.round(cl(I.kagami.x+30,dl+60,c0-50)):Math.round(dl+dw+3+Math.max(0,(c0-6-dl-dw-3-tw)*.55)),ty=y0-sth-bh;M.tv={x:tx,y:ty,w:tw,h:bh+sth,bh,sx:tx+4,sy:ty+4,sw:29,sh:22};if(!wide){const t=Math.max(yb+2,Math.min(iy,ty-8-29));for(const k of['san','kagami','moe'])I[k].y+=t-iy}}
 I.tokei={x:px-43,y:py+10,w:15,h:15};
 I.hako={x:17,y:y0-sh-8,w:12,h:8};I.ningyo={x:sw-20,y:y0-15,w:12,h:14};I.ita={x:6,y:y0-13,w:13,h:10};M.I=I;return M}
function heya(M){const cv=$('canvas');cv.width=M.w;cv.height=M.h;const x=cv.getContext('2d'),r=pen(x),{w,h,ft,sh,sw,y0,py,px,c0,t1,t2,wx,ww,wy,wh,ex,ey}=M,rn=rnd(7);
 // 壁と床（明るいときの色で描き、あとで時間と天気の色を重ねる）
 r('#4b5270',0,0,w,ft);for(let i=0;i<w;i+=14){r('#535b7b',i,0,1,ft);r('#454b67',i+1,0,1,ft)}r('#434963',0,ft-22,w,22);r('#5f6788',0,ft-23,w,1);for(let i=5;i<w;i+=24){r('#4d5472',i,ft-18,16,13);r('#5a6283',i,ft-18,16,1)}r('#7d5f58',0,ft,w,h-ft);r('#3a2e35',0,ft,w,1);r('#8a7078',0,ft-2,w,2);
 for(let j=ft+6,k=0;j<h;j+=6+k*2,k++){r('#6a4f4b',0,j,w,1);for(let i=(k%2)*22-rn()*10;i<w;i+=48+k*8)r('#6a4f4b',i,j-6-k*2+2,1,5+k*2);for(let i=0;i<w/16;i++)r(rn()<.5?'#86675f':'#745752',rn()*w,j-2-rn()*(3+k),4+rn()*8,1)}
 // 窓わく（ガラスの所は、あとで抜く）
 r('#6e5a63',wx-4,wy-4,ww+8,wh+8);r('#87707a',wx-4,wy-4,ww+8,1);r('#4f4049',wx-1,wy-1,ww+2,wh+2);r('#8d7681',wx-7,wy+wh+4,ww+14,3);r('#5d4c55',wx-6,wy+wh+7,ww+12,1);
 // ミミの棚
 const bl=px-47,br=w-3,by=py;r('#96735a',bl,by-1,br-bl,3);r('#b08a6d',bl,by-1,br-bl,1);r('#664b3c',bl,by+2,br-bl,1);r('#664b3c',bl+5,by+3,2,5);r('#664b3c',br-7,by+3,2,5);
 const bk=['#a5555a','#5a7f97','#b8974f','#6c679c','#7b9164','#b58268'];for(let i=px+13;i<br-3;){const a=3+Math.floor(rn()*3),q=11+Math.floor(rn()*6);if(i+a>br)break;r(pickS(bk,rn),i,by-1-q,a,q);r('#0003',i+a-1,by-1-q,1,q);r('#e6bd70',i+1,by-q+2,a-2,1);i+=a+(rn()<.2?2:0)}
 // 低い本棚
 r('#7d5e50',0,y0-sh,sw,sh);r('#a07b66',0,y0-sh,sw,2);const hf=Math.round(sh/2);r('#3b2c30',2,y0-sh+4,sw-5,hf-6);r('#3b2c30',2,y0-hf+1,sw-5,hf-4);for(const k of[0,1]){const q0=k?y0-3:y0-hf-2,a0=k?21:3,a1=k?sw-23:sw-5;for(let i=a0;i<a1-3;){const a=3+Math.floor(rn()*3),q=Math.min(hf-8,8+Math.floor(rn()*6));r(pickS(bk,rn),i,q0-q,a,q);r('#0003',i+a-1,q0-q,1,q);i+=a+(rn()<.2?2:0)}}
 // ランプ
 const lx=8,ly=y0-sh;r('#b89458',lx-3,ly-1,7,1);r('#b89458',lx,ly-7,1,6);r('#d8a45a',lx-4,ly-14,9,7);r('#f0cd8a',lx-3,ly-14,7,1);r('#b9803f',lx-5,ly-8,11,1);
 // 猫の台。柱では爪とぎができる
 const g='#8f7788',g2='#b59dae',po='#b89670';r(po,c0+9,y0-t1,5,t1);r('#92764f',c0+13,y0-t1,1,t1);r(po,w-17,y0-t2,5,t2);r('#92764f',w-13,y0-t2,1,t2);for(let j=y0-t2+5;j<y0;j+=4)r('#d3b189',w-17,j,4,1);for(let j=y0-t1+5;j<y0;j+=4)r('#d3b189',c0+9,j,4,1);r(g,c0-4,y0-t1,28,5);r(g2,c0-4,y0-t1,28,2);r(g,w-32,y0-t2,32,5);r(g2,w-32,y0-t2,32,2);r(g,c0,y0,w-c0,4);r(g2,c0,y0,w-c0,1);
 // 机
 {const d=M.dk,a=d.x,b=y0-d.h;r('#0003',a+2,y0,d.w-2,2);r('#5a4034',a+3,b+3,4,d.h-3);r('#5a4034',a+d.w-7,b+3,4,d.h-3);r('#72523f',a+3,b+3,1,d.h-3);r('#72523f',a+d.w-7,b+3,1,d.h-3);r('#6b4a3a',a+5,b+3,d.w-10,7);r('#7f5a46',a+d.w/2-10,b+4,20,5);r('#d9ac5c',a+d.w/2-1,b+6,2,1);r('#a07355',a,b,d.w,3);r('#bd8d6a',a,b,d.w,1);r('#5a4034',a+7,y0-6,d.w-14,2)}
 // テレビ
 {const T=M.tv,a=T.x,b=T.y,c=b+T.bh;r('#0003',a-1,y0,T.w+2,2);if(T.h-T.bh>4){r('#5a4034',a-2,c+2,T.w+4,2);r('#a07355',a-2,c,T.w+4,2);r('#4d362c',a,c+4,3,y0-c-4);r('#4d362c',a+T.w-3,c+4,3,y0-c-4);r('#3b2a26',a+3,y0-3,T.w-6,2)}else{r('#4d362c',a+3,c,4,y0-c);r('#4d362c',a+T.w-7,c,4,y0-c)}for(let i=0;i<8;i++){r('#9aa0b4',a+T.w/2-2-i*1.100,b-1-i,1,1);r('#9aa0b4',a+T.w/2+1+i*1.300,b-1-i*.8,1,1)}r('#6b4a3a',a+T.w/2-4,b-2,8,2);r('#6e4a38',a,b,T.w,T.bh);r('#8f6349',a,b,T.w,2);r('#57392b',a,c-2,T.w,2);r('#57392b',a+T.w-1,b,1,T.bh);r('#2a2430',a+2,b+2,T.w-11,T.bh-6);r('#3a3342',a+3,b+3,T.w-13,T.bh-8);r('#0c0e16',T.sx,T.sy,T.sw,T.sh);const p=a+T.w-8;r('#8f7a5a',p,b+4,6,T.bh-9);r('#d9c79b',p+1,b+5,4,4);r('#5a4632',p+3,b+5,1,2);r('#d9c79b',p+1,b+11,4,4);r('#5a4632',p+1,b+13,2,1);for(let j=0;j<4;j++)r('#5a4a3a',p+1,b+17+j*2,4,1)}
 // 敷物と座ぶとん
 const ell=(c,a,b)=>{for(let j=-b;j<=b;j++){const q=Math.round(a*Math.sqrt(1-j*j/(b*b||1)));r(c,ex-q,ey+1+j,q*2,1)}},ra=Math.min(w*.4,96),rb=Math.min((h-ft)*.36,26);ell('#74608a',ra,rb);ell('#5e4c73',ra-3,rb-2);ell('#866f9f',ra-8,rb-5);ell('#65527c',ra-10,rb-6);ell('#8a4a52',24,6);ell('#c26a6c',23,5);ell('#d98683',18,3);
 for(const k in M.I)shina(r,k,M.I[k],0);x.clearRect(wx,wy,ww,wh);r('#6e5a63',wx+Math.round(ww/2)-1,wy,2,wh);r('#6e5a63',wx,wy+Math.round(wh*.48),ww,2);return cv}
// 品物。s=ようす（0 ふだん）
function gaku(r,o,a,b){r(b,o.x-2,o.y-2,o.w+4,o.h+4);r(a,o.x-2,o.y-2,o.w+4,1);r(a,o.x-2,o.y-2,1,o.h+4);r('#0005',o.x-1,o.y-1,o.w+2,1);r('#7c7f95',o.x+o.w/2-1,o.y-5,1,3)}
function shina(r,k,o,s,t=0){const{x,y,w,h}=o;
 if(k==='san'){ // 三度目の絵：赤い野原に、とびらだけが立っている
  gaku(r,o,'#8f7a4e','#5d4a30');for(let j=0;j<h;j++)r(mixc('#2a1220',j<h*.62?'#a8432f':'#4a1c1c',j<h*.62?j/(h*.62):(j-h*.62)/(h*.38)),x,y+j,w,1);r('#d9764a',x,y+h*.6,w,1);r('#f2c27a',x+w*.72,y+h*.42,3,3);const dx=x+Math.round(w/2)-3;r('#120a10',dx-1,y+h*.36-1,8,h*.42+1);r('#4b3a3a',dx,y+h*.36,6,h*.42);r('#6d5650',dx,y+h*.36,1,h*.42);r('#d9ac5c',dx+4,y+h*.57,1,1);r('#1a0c10',dx-2,y+h*.78,9,1);for(let j=0;j<h*.2;j++)r('#2b1015',dx-j*.6,y+h*.79+j,6,1);if(s){const q=Math.min(6,Math.round(s*6));r('#050306',dx+6-q,y+h*.36,q,h*.42);if(s>=1){r('#fff',dx+2,y+h*.47,1,1);r('#fff',dx+4,y+h*.47,1,1)}}}
 else if(k==='moe'){ // 焼け残る絵：窓辺のろうそくを見ている子の、うしろ姿
  gaku(r,o,'#c39a55','#7a5a30');r('#23304a',x,y,w,h);r('#2f4060',x+2,y+2,w-4,h*.5);r('#1a2338',x+w/2-1,y+2,1,h*.5);r('#1a2338',x+2,y+h*.27,w-4,1);r('#4a3528',x,y+h*.58,w,2);r('#e8dcc0',x+w*.7,y+h*.42,2,h*.16);r('#ffcf6a',x+w*.7,y+h*.35,2,2);r('#fff2c0',x+w*.7,y+h*.37,1,1);r('#7a4a34',x+w*.3,y+h*.42,8,7);r('#96603f',x+w*.3+1,y+h*.42,6,1);r('#b5654f',x+w*.24,y+h*.65,11,h*.35);r('#8f4b3d',x+w*.24,y+h*.65,2,h*.35);r('#caa07a',x+w*.3+3,y+h*.62,3,1)}
 else if(k==='kagami'){for(let j=0;j<h;j++){const v=(j+.5)/h*2-1,q=Math.sqrt(1-v*v)*w/2;r('#a88a52',x+w/2-q-1.5,y+j,q*2+3,1);r('#54452c',x+w/2-q-.5,y+j,q*2+1,1);if(q>1.5)r(mixc('#7f93b5','#3b4867',j/h),x+w/2-q+.8,y+j,q*2-1.6,1)}r('#c7d3ea',x+w*.3,y+h*.22,1,5);r('#c7d3ea',x+w*.3+1,y+h*.17,1,4);r('#e0c078',x+w/2-1,y-3,2,2)}
 else if(k==='men'){r('#c9b795',x+2,y,w-4,h-3);r('#c9b795',x,y+3,w,h-9);r('#a3906e',x+2,y+h-4,w-4,1);r('#c9b795',x+4,y+h-3,w-8,2);r('#8d2f2c',x+2,y+2,w-4,1);r('#8d2f2c',x+w/2-1,y,2,4);const e=s?'#ff4a35':'#191217';r('#191217',x+2,y+6,4,3);r('#191217',x+w-6,y+6,4,3);if(s){r(e,x+3+(t||0),y+7,2,1);r(e,x+w-5+(t||0),y+7,2,1)}r('#a3906e',x+w/2-1,y+8,2,4);r('#191217',x+4,y+h-6,w-8,1);r('#e9dfc6',x+5,y+h-6,1,1);r('#e9dfc6',x+w-6,y+h-6,1,1);r('#191217',x+3,y+h-7,1,1);r('#191217',x+w-4,y+h-7,1,1);r('#a5423b',x+1,y+10,2,2);r('#a5423b',x+w-3,y+10,2,2)}
 else if(k==='tokei'){const R=w/2;for(let j=0;j<h;j++){const v=j+.5-R,q=Math.sqrt(R*R-v*v),i=Math.sqrt(Math.max(0,(R-2)**2-v*v));r('#8a6844',x+R-q,y+j,q*2,1);if(Math.abs(v)<R-2)r('#e9dfc6',x+R-i,y+j,i*2,1)}for(let i=0;i<12;i+=3)r('#5a4632',x+R-.5+Math.sin(i/6*Math.PI)*(R-3.4),y+R-.5-Math.cos(i/6*Math.PI)*(R-3.4),1,1)}
 else if(k==='hako'){r('#7a4660',x,y+2,w,h-2);r('#9a5f7d',x,y+2,w,1);r('#e0bb6a',x+w/2-1,y+4,2,2);if(s){r('#5a3046',x,y-5,w,6);r('#c98ba9',x+1,y-4,w-2,4);r('#f3e6d2',x+w/2-1,y-2,2,4)}else r('#8d5270',x,y,w,2);r('#e0bb6a',x+w,y+4,2,1)}
 else if(k==='ningyo'){r('#2a2028',x+3,y,7,6);r('#ead9c4',x+4,y+2,5,4);r('#1a1218',x+4,y+1,5,1);const e=s?'#ff5a48':'#1b1420';r(e,x+5,y+3,1,1);r(e,x+7,y+3,1,1);r('#b4545a',x+6,y+5,1,1);r('#7d3a4c',x+2,y+6,9,6);r('#98506a',x+2,y+6,9,1);r('#e6c989',x+5,y+7,3,1);r('#ead9c4',x+3,y+12,2,2);r('#ead9c4',x+8,y+12,2,2)}
 else if(k==='ita'){r('#6f7684',x,y,w,h);r('#8d95a5',x,y,w,1);r('#565c69',x,y+h-1,w,1);const q=rnd(31);for(let j=2;j<h-1;j+=2)for(let i=1;i<w-1;i++)if(q()<.62)r(s?'#b6ffd0':'#474d59',x+i,y+j,1,1);r('#b98a55',x+w-4,y+1,2,2)}}
// カーテン。k=しめ具合（0 わきに寄せた形、1 しまった形）、yu=ゆれ、am=部屋の色
function kaaten(x,M,kl,kr,t,yu,am){const X0=M.wx-7,Y0=M.wy-6,H=M.wh+17,half=M.ww/2+7,base=8,ml=(a,b)=>{const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),u=p(a),v=p(b);return`rgb(${u.map((q,i)=>Math.round(q*(.25+.75*v[i]/255))).join()})`},P=['#5f2f45','#6c374f','#783f59','#824862'].map(c=>ml(c,am)),G=ml('#d8b06a',am),K=ml('#6e5130',am);
 // 1列ずつ、行き先の側から色を決める（ゆれてもすきまが空かない）。まん中では、左右のひだの山を合わせて、継ぎ目を見せない
 for(const s of[0,1]){const k=s?kr:kl,W=Math.round(base+(half-base)*k),n=Math.max(4,Math.round(half/13)),R0=X0+M.ww+14,fu=i=>Math.cos((1-i/W)*n*6.283),co=i=>{const f=fu(i);return P[f>.6?3:f>-.1?2:f>-.75?1:0]},hh=i=>Math.round(H+fu(i)*1.200+Math.sin(t*2.300+i/W*5)*yu*(k*.7+.3)*2),cut=Math.round(H*.6);
  for(let d=0;d<W;d++){x.fillStyle=co(d);x.fillRect(s?R0-1-d:X0+d,Y0+2,1,cut)}
  for(let d=-3;d<W+3;d++){const sx=Math.round(Math.sin(t*2.300+cl(d/W,0,1)*5)*yu*(k*.7+.3)*.8*(k>.98?Math.sin(cl(d/W,0,1)*3.1416):1)),q=d-sx;if(q<0||q>=W)continue;const X=s?R0-1-d:X0+d,h=hh(q);x.fillStyle=co(q);x.fillRect(X,Y0+2+cut,1,h-cut);x.fillStyle=G;x.fillRect(X,Y0+h-1,1,1)}
  if(k<.3){x.fillStyle=G;x.fillRect(s?R0-W:X0,Y0+Math.round(H*.58),W,2)}}
 x.fillStyle=K;x.fillRect(X0-2,Y0,M.ww+18,2);x.fillStyle=G;x.fillRect(X0-2,Y0,M.ww+18,1);x.fillRect(X0-4,Y0-1,3,4);x.fillRect(X0+M.ww+15,Y0-1,3,4)}
// 時計の針
function hari(r,o,t){const R=o.w/2,X=o.x+R-.5,Y=o.y+R-.5,l=(a,n,c)=>{for(let i=0;i<=n;i+=.5)r(c,X+Math.sin(a)*i,Y-Math.cos(a)*i,1,1)};l((t%12)/12*Math.PI*2,R-5,'#3a2c22');l((t%1)*Math.PI*2,R-3.2,'#6b4a34')}
// ぼんやり見えてくる、のぞきこむ二人の顔
function nozoki(w,h,st){const cv=$('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d'),e=(c,X,Y,a,b)=>{x.fillStyle=c;for(let j=-Math.ceil(b);j<=b;j++){const v=1-(j/b)**2;if(v<0)continue;const q=Math.round(a*Math.sqrt(v));x.fillRect(Math.round(X)-q,Math.round(Y)+j,q*2,1)}},tri=(c,p)=>{x.fillStyle=c;const ys=p.map(q=>q[1]),y0=Math.floor(Math.min(...ys)),y1=Math.ceil(Math.max(...ys));for(let y=y0;y<=y1;y++){const s=[];for(let i=0;i<3;i++){const a=p[i],b=p[(i+1)%3];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))s.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}if(s.length===2)x.fillRect(Math.round(Math.min(...s)),y,Math.round(Math.abs(s[1]-s[0]))+1,1)}};
 const g=x.createRadialGradient(w/2,h*.45,10,w/2,h*.45,Math.max(w,h)*.6);g.addColorStop(0,'#4a4660');g.addColorStop(1,'#0c0b16');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='#0004';for(let i=0;i<w;i+=16)x.fillRect(i,0,1,h);
 const u=Math.min(w/86,h/84,3.4),L=(c,X,Y,X1,Y1,q)=>{const n=Math.ceil(Math.hypot(X1-X,Y1-Y));x.fillStyle=c;for(let i=0;i<=n;i++)x.fillRect(Math.round(X+(X1-X)*i/n),Math.round(Y+(Y1-Y)*i/n),q,q)};
 {const X=w/2+19*u,Y=h*.5,O=(c,d)=>{e(c,X+3*u,Y+52*u,25*u+d,44*u+d);e(c,X,Y,18*u+d,16*u+d);for(const s of[-1,1])tri(c,[[X+s*(16*u+d),Y-6*u],[X+s*(17*u+d*1.6),Y-24*u-d*1.5],[X+s*(4*u-d),Y-12*u-d]])};O('#8a92bb',Math.max(1,u*.8));O('#24273d',0);e('#f4ead2',X,Y+24*u,11*u,13*u);x.fillStyle='#8a92bb';for(let j=0;j<4;j++)for(let i=-2;i<=2;i++)x.fillRect(Math.round(X+(i+(j%2)*.5)*4*u),Math.round(Y+(17+j*4)*u),Math.ceil(u*1.2),Math.ceil(u*.9));for(const s of[-1,1]){const q=X+s*8*u;e('#f4ead2',q,Y-1*u,9*u,9*u);if(st===1){L('#4a4e6c',q-5*u,Y-u,q,Y+u,Math.ceil(u));L('#4a4e6c',q,Y+u,q+5*u,Y-u,Math.ceil(u))}else{e('#d9ac5c',q,Y-1*u,6*u,6*u);e('#0c0d16',q-u,Y,3.9*u,3.9*u);e('#fff',q-2.4*u,Y-1.8*u,1.2*u,1.2*u)}}tri('#d9ac5c',[[X-2.6*u,Y+4*u],[X+2.6*u,Y+4*u],[X,Y+10*u]])}
 {const X=w/2-18*u,Y=h*.61,O=(c,d)=>{e(c,X-2*u,Y+46*u,24*u+d,36*u+d);e(c,X,Y,21*u+d,16.5*u+d);for(const s of[-1,1])tri(c,[[X+s*(20*u+d),Y-3*u],[X+s*(18*u+d),Y-28*u-d*1.7],[X+s*(3*u-d),Y-14*u-d]])};O('#8a92bb',Math.max(1,u*.8));O('#2b2e45',0);for(const s of[-1,1])tri('#7a5468',[[X+s*16.5*u,Y-9*u],[X+s*16*u,Y-22*u],[X+s*7.500*u,Y-14*u]]);for(const s of[-1,1]){const q=X+s*9*u;if(st===1){L('#8a92bb',q-4.500*u,Y-u,q,Y+1.4*u,Math.ceil(u));L('#8a92bb',q,Y+1.4*u,q+4.500*u,Y-u,Math.ceil(u))}else{e('#f2c95c',q,Y-1*u,5.8*u,6*u);e('#0c0d16',q+u*.8,Y-.6*u,3.9*u,4.9*u);e('#fff',q-.6*u,Y-3*u,1.4*u,1.4*u)}}tri('#e09a98',[[X-2*u,Y+6*u],[X+2*u,Y+6*u],[X,Y+8.6*u]]);L('#8a92bb',X,Y+8.6*u,X-3.4*u,Y+10.5*u,1);L('#8a92bb',X,Y+8.6*u,X+3.4*u,Y+10.5*u,1);for(const s of[-1,1])for(const k of[-1,1.5])L('#a9b0d2',X+s*12*u,Y+(6+k)*u,X+s*27*u,Y+(5+k*2.6)*u,1);e('#d9ac5c',X+1*u,Y+17*u,11*u,1.6*u);
  if(st===2){const q=X+21*u,z=Y+13*u;L('#8a92bb',X+13*u,Y+27*u,q,z,Math.ceil(8*u));L('#3a3e5a',X+13.500*u,Y+27.500*u,q+.5*u,z+.5*u,Math.ceil(7*u));e('#8a92bb',q+4*u,z+1*u,8*u,7*u);e('#3a3e5a',q+4*u,z+1*u,7*u,6*u);e('#e09a98',q+4*u,z+2.500*u,3*u,2.200*u);for(const i of[-4,0,4])e('#e09a98',q+(4+i)*u,z-2.200*u,1.4*u,1.3*u)}}
 return cv}
