/* よふかし図書館：ミミとコタ */(()=>{"use strict";
// ミミとコタのドット絵。骨組み（頭・胴・足・しっぽの位置）から1コマずつ点を打つので、動きを足すときは POSE に1行足すだけでよい
const PW=52,PH=44,GY=40;                        // コタ1コマの大きさと、足もとの高さ
const C={k:'#2b2e45',l:'#3a3e5a',d:'#1c1e30',o:'#8a92bb',e:'#f2c95c',p:'#0c0d16',n:'#e09a98',i:'#7a5468',g:'#d9ac5c',w:'#f4ead2',m:'#4a4e6c'};
const RGB={};for(const k in C)RGB[k]=[1,3,5].map(i=>parseInt(C[k].slice(i,i+2),16));
class Pix{constructor(w,h){this.w=w;this.h=h;this.a=new Array(w*h).fill('')}
 p(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<this.w&&y<this.h)this.a[y*this.w+x]=c}
 g(x,y){return x>=0&&y>=0&&x<this.w&&y<this.h?this.a[y*this.w+x]:''}
 disc(x,y,rx,c,ry=rx){for(let j=Math.floor(y-ry);j<=y+ry+1;j++)for(let i=Math.floor(x-rx);i<=x+rx+1;i++)if(((i-x)/(rx+.3))**2+((j-y)/(ry+.3))**2<=1)this.p(i,j,c)}
 seg(x0,y0,x1,y1,r0,r1,c){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)*2)+1;for(let i=0;i<=n;i++){const t=i/n;this.disc(x0+(x1-x0)*t,y0+(y1-y0)*t,r0+(r1-r0)*t,c)}}
 quad(x0,y0,x1,y1,x2,y2,r,c){let px=x0,py=y0;for(let i=1;i<=14;i++){const t=i/14,u=1-t,x=u*u*x0+2*u*t*x1+t*t*x2,y=u*u*y0+2*u*t*y1+t*t*y2;this.seg(px,py,x,y,r,r,c);px=x;py=y}}
 grid(x,y,rows,f){rows.forEach((s,j)=>[...s].forEach((c,i)=>{if(c!=='.')this.p(x+(f?s.length-1-i:i),y+j,c)}))}
 rim(c){const b=this.a.slice(),g=(x,y)=>x>=0&&y>=0&&x<this.w&&y<this.h&&b[y*this.w+x];for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)if(!b[y*this.w+x]&&(g(x-1,y)||g(x+1,y)||g(x,y-1)||g(x,y+1)))this.p(x,y,c)}
 put(cv,flip){if(cv.width!==this.w){cv.width=this.w;cv.height=this.h}const x=cv.getContext('2d'),im=x.createImageData(this.w,this.h);for(let j=0;j<this.h;j++)for(let i=0;i<this.w;i++){const c=this.a[j*this.w+(flip?this.w-1-i:i)];if(c){const r=RGB[c],q=(j*this.w+i)*4;im.data[q]=r[0];im.data[q+1]=r[1];im.data[q+2]=r[2];im.data[q+3]=255}}x.putImageData(im,0,0)}}
// ---- コタ。座標は「地面から何ドット上か」。右向きで描き、左向きは裏返す
const HEAD=['.kk.......kk.','.kik.....kik.','.kiik...kiik.','.kkkkkkkkkkk.','kkkkkkkkkkkkk','kkkkkkkkkkkkk','kkkkkkkkkkkkk','kkkkkkkkkkkkk','kkkkkkkkkkkkk','.kkkkkkkkkkk.','...kkkkkkk...'];
// h=腰[x,y,半径] c=胸 b=背中の曲がり hd=頭の中心 f=前足[手前,奥] r=後ろ足 t=しっぽ[曲がりx,y,先x,y] e=目 s=頭の前後
const P=(h,c,b,hd,f,r,t,e='o',x={})=>({h,c,b,hd,f,r,t,e,...x});
const POSE={
 stand:P([16,10,4.6],[29,11,4.4],0,[35,18],[[31,0],[28,0]],[[15,0],[18,0]],[8,12,7,22]),
 sit:P([19,6,6],[25,12,4.6],0,[28,21],[[28,0],[25,0]],[[23,0],[21,0]],[8,1,5,5]),
 look:P([19,6,6],[25,12,4.6],0,[28,22],[[28,0],[25,0]],[[23,0],[21,0]],[8,2,6,8],'b'),
 loaf:P([18,5.5,5.8],[28,5.8,5.4],.5,[32,13],[[31,1],[29,1]],[[17,1],[19,1]],[9,1,14,0],'h',{hide:1}),
 sleep:P([19,5,5.6],[29,4.5,5],1,[34,7],[[33,0],[31,0]],[[21,0],[24,0]],[8,0,24,-1],'c',{hide:1,tf:1}),
 crouch:P([15,8,5],[27,5.6,4.4],0,[34,9],[[33,0],[31,0]],[[14,0],[17,0]],[6,7,3,13],'b'),
 wig:P([15,9,5],[27,5.6,4.4],0,[34,9],[[33,0],[31,0]],[[13,0],[17,0]],[5,9,4,17],'b'),
 leapA:P([14,10,4.6],[27,16,4.2],1,[34,23],[[36,17],[35,14]],[[8,2],[10,1]],[5,8,2,4],'b'),
 leapB:P([14,16,4.6],[28,16,4.2],1.5,[35,19],[[41,12],[39,9]],[[6,11],[8,8]],[6,20,1,20],'b'),
 leapC:P([14,17,4.6],[27,11,4.2],1,[34,14],[[38,2],[35,1]],[[11,8],[14,7]],[7,23,3,27],'b'),
 catch:P([14,10,5],[26,6,4.4],0,[33,9],[[37,0],[34,0]],[[13,0],[17,0]],[6,14,7,22],'b'),
 batU:P([17,7,5.6],[26,11,4.5],0,[31,19],[[39,17],[27,0]],[[21,0],[17,0]],[7,3,4,9],'b',{pf:1}),
 batD:P([17,7,5.6],[27,10,4.5],0,[33,16],[[40,2],[28,0]],[[21,0],[17,0]],[7,3,3,7],'b'),
 rear:P([19,8,5.4],[24,19,4.4],0,[28,28],[[39,27],[31,25]],[[22,0],[18,0]],[9,3,5,8],'b',{pf:1}),
 rearB:P([19,8,5.4],[25,19,4.4],0,[29,27],[[36,22],[33,32]],[[22,0],[18,0]],[9,3,6,11],'b',{pf:1}),
 roll:P([17,5,5.4],[29,5,4.8],-1,[37,4],[[31,15],[28,15]],[[20,14],[15,15]],[9,2,5,1],'b',{up:1}),
 kick:P([17,5,5.4],[29,5,4.8],-1,[37,5],[[33,13],[30,14]],[[25,14],[22,11]],[9,2,6,6],'b',{up:1}),
 str:P([15,13,4.6],[28,5.5,4.2],-1,[34,8],[[40,0],[38,0]],[[14,0],[17,0]],[8,18,12,25],'c'),
 groom:P([19,6,6],[25,12,4.6],0,[29,19],[[33,18],[25,0]],[[23,0],[21,0]],[8,1,5,5],'c',{pf:1}),
 groom2:P([19,6,6],[25,12,4.6],0,[29,18],[[32,22],[25,0]],[[23,0],[21,0]],[8,1,5,5],'c',{pf:1}),
 held:P([24,10,5],[26,22,4.4],0,[27,31],[[31,16],[24,15]],[[27,1],[22,1]],[18,6,16,2],'b'),
 fall:P([18,12,4.8],[29,12,4.4],-1,[35,17],[[36,3],[32,3]],[[13,3],[17,3]],[10,20,7,28],'b'),
 land:P([16,7,5],[28,6,4.6],0,[34,11],[[34,0],[31,0]],[[14,0],[18,0]],[8,12,6,19],'o'),
 fright:P([16,13,4.8],[28,13,4.6],2.5,[34,18],[[31,0],[28,0]],[[15,0],[18,0]],[9,19,12,29],'b',{puff:1}),
 yawn:P([19,6,6],[25,12,4.6],0,[28,22],[[28,0],[25,0]],[[23,0],[21,0]],[8,1,5,5],'c',{mo:1}),
 scrA:P([18,6,6],[25,11,4.6],0,[29,17],[[27,0],[24,0]],[[31,15],[20,0]],[8,1,5,5],'c',{sc:1}),
 scrB:P([18,6,6],[25,11,4.6],0,[29,18],[[27,0],[24,0]],[[33,11],[20,0]],[8,2,5,7],'c',{sc:1}),
 snzA:P([19,6,6],[25,12,4.6],0,[27,23],[[28,0],[25,0]],[[23,0],[21,0]],[8,1,5,5],'c'),
 snzB:P([19,6,6],[26,11,4.6],0,[32,15],[[28,0],[25,0]],[[23,0],[21,0]],[8,3,4,9],'c',{mo:1}),
 meow:P([19,6,6],[25,12,4.6],0,[28,23],[[28,0],[25,0]],[[23,0],[21,0]],[8,3,5,10],'o',{mo:1}),
 belA:P([18,6,6],[24,9,4.8],1,[27,11],[[24,0],[21,0]],[[33,14],[20,0]],[8,1,5,3],'c'),
 belB:P([18,6,6],[24,9,4.8],1,[29,9],[[24,0],[21,0]],[[33,14],[20,0]],[8,1,5,5],'c'),
 knA:P([14,9,5],[26,7.5,4.4],0,[33,14],[[33,4],[30,0]],[[13,0],[17,0]],[6,9,4,16],'c'),
 knB:P([14,9,5],[26,7.5,4.4],0,[33,14],[[33,0],[30,4]],[[13,0],[17,0]],[6,9,3,15],'c'),
 side:P([16,4.6,5],[27,4.6,4.8],0,[35,6],[[43,2],[41,0]],[[8,2],[12,0]],[8,3,1,6],'c'),
 strB:P([18,11,4.6],[29,11,4.4],-1,[36,19],[[32,0],[29,0]],[[3,4],[18,0]],[12,18,8,25],'c'),
 clA:P([19,8,5.4],[25,18,4.4],0,[28,26],[[38,32],[36,24]],[[22,0],[18,0]],[9,4,5,10],'h',{pf:1}),
 clB:P([19,8,5.4],[25,17,4.4],0,[28,25],[[38,23],[36,31]],[[22,0],[18,0]],[9,4,4,12],'h',{pf:1}),
 spin:P([18,8,5],[27,8.5,4.4],0,[28,12],[[30,0],[26,0]],[[14,0],[18,0]],[4,20,20,21],'b'),
 bxA:P([19,8,5.4],[24,19,4.4],0,[27,28],[[39,29],[32,20]],[[22,0],[18,0]],[9,3,5,8],'b',{pf:1}),
 bxB:P([19,8,5.4],[24,19,4.4],0,[27,28],[[33,20],[39,31]],[[22,0],[18,0]],[9,3,5,10],'b',{pf:1}),
 back:{...P([26,8,8],[26,8,8],0,[26,21],[[0,0],[0,0]],[[0,0],[0,0]],[14,1,9,4]),bk:1},
 skid:P([14,8,5],[26,9,4.4],0,[32,15],[[37,0],[34,0]],[[19,0],[22,0]],[6,14,2,18],'b')
};
const lerp=(a,b,t)=>Array.isArray(a)?a.map((v,i)=>lerp(v,b[i],t)):typeof a==='number'&&typeof b==='number'?a+(b-a)*t:t<.5?a:b;
const mix=(a,b,t)=>{const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))o[k]=lerp(a[k],b[k],t);return o};
// 歩き・走りは足を時間で動かす
const walk=t=>{const p=POSE.stand,s=(q,a)=>{const v=((t+q)%1+1)%1;return v<.55?[a*(1-v/.275),0]:[a*(-1+(v-.55)/.225),Math.sin((v-.55)/.45*Math.PI)*3]},m=(x,q)=>{const v=s(q,4);return[x+v[0],v[1]]},y=Math.sin(t*4*Math.PI)*.5;return{...p,h:[16,10+y,4.6],c:[29,11-y,4.4],hd:[35,18-y],f:[m(30,0),m(29,.5)],r:[m(15,.75),m(16,.25)],t:[8,14,6+Math.sin(t*2*Math.PI)*1.5,22]}};
const run=t=>{const a=Math.sin(t*2*Math.PI),b=Math.cos(t*2*Math.PI),l=Math.max(0,b)*3;return{...POSE.stand,h:[15-a*1.2,10+l+a,4.6],c:[28+a*1.6,10.5+l-a,4.3],b:-a*1.6,hd:[35+a*1.5,16+l-a*.6],f:[[32+a*8,Math.max(0,l+1-a*1.5)],[30+a*7,Math.max(0,l+2.5-a)]],r:[[15-a*8,Math.max(0,l+1+a*1.5)],[17-a*7,Math.max(0,l+2.5+a)]],t:[6,14+l,1,17+l-a*3],e:'b'}};
function ushiro(o,q){const m=new Pix(PW,PH),t=q.tw||0;m.quad(24,GY-3,12,GY-1,8+t,GY-8-Math.abs(t),1.2,'k');m.disc(26,GY-9,8,'k',8.5);m.disc(26,GY-17,5.6,'k',4);m.disc(26,GY-8,5,'l',6);for(const x of[19,20,31,32])m.p(x,GY-1,'l');const hy=GY-31+(q.br||0),hx=20;m.grid(hx,hy,HEAD.map(s=>s.replace(/i/g,'k')));for(let i=0;i<13;i++){m.p(hx+i,hy+11,m.g(hx+i,hy+11)?'d':'')}for(const[x,y]of[[24,5],[26,4],[28,5]])m.p(x,hy+y,'m');m.rim('o');return m}
function kota(o,q={}){if(o.bk)return ushiro(o,q);const m=new Pix(PW,PH),Y=y=>GY-1-y,X=x=>x+2,{h,c,hd}=o,F='l',leg=(a,b,s,r0)=>{const kx=(a[0]+b[0])/2+s,ky=(a[1]+b[1])/2;m.seg(X(a[0]),Y(a[1]),X(kx),Y(ky),r0,1.5,this_);m.seg(X(kx),Y(ky),X(b[0]),Y(b[1]+1),1.5,1.1,this_);if(!o.up)m.p(X(b[0]+2),Y(b[1]),this_);if(!o.up)m.p(X(b[0]+2),Y(b[1]+1),this_)};let this_='d';
 const tw=q.tw||0,T=o.t,tail=()=>m.quad(X(h[0]-h[2]*.6),Y(h[1]),X(T[0]),Y(T[1]),X(T[2]+tw),Y(T[3]),o.puff?2:1.1,'k');if(!o.tf)tail();
 const hp=[h[0]+(o.up?0:1),h[1]],cp=[c[0]+1,c[1]];
 if(!o.hide){leg(hp,o.r[1],-1.5,2.6);leg(cp,o.f[1],.6,2)}
 const br=q.br||0,mx=(h[0]+c[0])/2,my=(h[1]+c[1])/2+o.b+br*.6,mr=(h[2]+c[2])/2-.1+br*.4;m.disc(X(h[0]),Y(h[1]),h[2],'k');m.seg(X(h[0]),Y(h[1]),X(mx),Y(my),h[2],mr,'k');m.seg(X(mx),Y(my),X(c[0]),Y(c[1]),mr,c[2],'k');
 if(!o.up)for(let x=Math.round(h[0]);x<=c[0];x++){for(let j=0;j<PH;j++)if(m.g(X(x),j)==='k'){if(x%7<5)m.p(X(x),j,'m');break}}          // 背中に当たる月明かり
 this_=F;if(!o.hide){leg(hp,o.r[0],-1.5,2.8);leg(cp,o.f[0],.6,2)}else{m.seg(X(c[0]+2),Y(1),X(c[0]+5),Y(1),1.1,1.1,F);if(!o.tf)m.seg(X(h[0]+2),Y(1),X(h[0]+6),Y(1),1.1,1.1,F)}
 if(o.tf)m.quad(X(h[0]-4),Y(1),X(T[0]+12),Y(-.5),X(T[2]),Y(1),1.1,F);
 // 首輪と頭
 const nx=(c[0]*.45+hd[0]*.55),ny=(c[1]*.45+hd[1]*.55);if(!o.up&&Math.hypot(hd[0]-c[0],hd[1]-c[1])>6){m.seg(X(nx-2.5),Y(ny+.5),X(nx+3),Y(ny-1.5),.8,.8,'g')}
 // あおむけ（o.up）のときは、頭も上下を返す。耳が床側、あごが上になる
 const HD=o.up?HEAD.slice().reverse():HEAD,hx=Math.round(X(hd[0]))-6,hy=Math.round(Y(hd[1]))-6;for(let j=-1;j<=HD.length;j++)for(let i=-1;i<=13;i++){const s=(x,y)=>y>=0&&y<HD.length&&x>=0&&x<13&&HD[y][x]!=='.';if(!s(i,j)&&(s(i-1,j)||s(i+1,j)||s(i,j-1)||s(i,j+1))&&m.g(hx+i,hy+j))m.p(hx+i,hy+j,'d')}
 m.grid(hx,hy,HD);const E=q.bl?'c':q.e||o.e,lx=q.lx||0,f=(i,j,c)=>m.p(hx+i,hy+(o.up?10-j:j),c);
 for(const x of[4,10]){const dx=lx>0?1:lx<0?-1:0;if(E==='c'){f(x-1,6,'o');f(x,7,'o');f(x+1,6,'o')}else if(E==='y'){f(x-1,7,'e');f(x,6,'e');f(x+1,7,'e')}else{const t=E==='h'?6:5;for(let j=t;j<8;j++)for(let i=-1;i<2;i++)f(x+i,j,'e');if(E==='b'){const q0=dx>0?0:-1;for(let j=5;j<8;j++)for(let i=0;i<2;i++)f(x+q0+i,j,'p');f(x+q0,o.up?7:5,'w')}else for(let j=t;j<8;j++)f(x+dx,j,'p')}}
 f(7,8,'n');if(o.mo){for(let j=8;j<11;j++)for(let i=6;i<9;i++)f(i,j,j===8||j===10&&i!==7?'p':'n')}
 if(o.pf){this_=F;leg(cp,o.f[0],.6,1.6)}if(o.sc){this_=F;leg(hp,o.r[0],2,2.2)}
 m.rim('o');return m}
// ---- ミミ。正面向き。羽だけ差しかえる
const OW=44,OH=34;
const MB=['..d...........d..','..dd.........dd..','..dkd.......dkd..','..dkkkkkkkkkkkd..','..kwwwwkkkwwwwk..','.kwwwwwwkwwwwwwk.','.kwwwwwwwwwwwwwk.','.kwwwwwwgwwwwwwk.','.kwwwwwgggwwwwwk.','..kwwwwwgwwwwwk..','.dkkkkkkkkkkkkkd.','.dkkwwwwwwwwwkkd.','.dkwwowwowwowwkd.','ddkwwwwwwwwwwwkdd','ddkwowwowwowwwkdd','ddkwwwwwwwwwwwkdd','ddkkwwowwowwwkkdd','.dkkwwwwwwwwwkkd.','..dkkkwwwwwkkkd..','...dkkkkkkkkkd...'];
const WG={ // 羽ばたき。左の羽（右は裏返し）。o=体の上から何段下げるか
 u:{o:0,g:['..dd..........','.dddd.........','.dmddd........','dddmddd.......','ddddmdddd.....','.dddddmdddd...','.ddddddmdddd..','..ddddddddddd.','...ddddddddddd','....dddddddddd','......dddddddd','.........ddddd']},
 m:{o:8,g:['...ddddddd....','.dddddddddddd.','ddmmmddddddddd','dddddmmmdddddd','.ddddddddddddd','..dd.ddd.ddddd','...........ddd']},
 d:{o:9,g:['.........ddddd','.......ddddddd','.....ddmdddddd','....ddmddddddd','...ddmdddddddd','..ddmddddddd..','..ddddddddd...','.dddddddd.....','.ddd.ddd......','.dd...........']}};
const DK=['..........dddd','.......ddddddd','.....dddmddddd','...ddddmdddddd','..dddmdddddddd','.dddmddddddddd','.ddmddddddddd.','ddddddddddddd.','dddddddddddd..','.dddddddddd...','..dd.ddd.dd...'];
// q：bl=目を閉じる lx,ly=視線 tl,hd=首をかしげる bk=後ろを向く wv=羽を上げる st=片羽のび pr=羽づくろい hug=羽でコタを包む pf=ふくらむ
function mimi(st,q={}){const m=new Pix(OW,OH),x=13,y=9+(q.dy||0),f=st==='u'||st==='m'||st==='d';
 if(f){const w=WG[st].g,o=y+WG[st].o;w.forEach((s,j)=>[...s].forEach((c,i)=>{if(c!=='.'){m.p(i+1,o+j,c);m.p(OW-2-i-1,o+j,c)}}))}
 if(q.st){const w=WG[q.st>0?'m':'d'].g,o=y+WG[q.st>0?'m':'d'].o;w.forEach((s,j)=>[...s].forEach((c,i)=>{if(c!=='.')m.p(q.sd?OW-2-i-1:i+1,o+j,c)}))}
 const tl=q.tl||0,hy=(q.hd||0)+(q.pr?2:0),px0=q.pr?-2:0;MB.forEach((s,j)=>{const hd=j<10,dx=hd?tl+px0:0,dj=hd?hy:0;[...s].forEach((c,i)=>{if(c!=='.'&&!(f&&(i<2||i>14)))m.p(x+i+dx,y+j+dj,(hd?q.bk:q.bb&&j<20)?(c==='w'||c==='g'?((i+j)%5===0?'d':'k'):c):c)})});
 if(q.pf)for(let j=11;j<18;j++){m.p(x-1,y+j,'d');m.p(x+17,y+j,'d')}
 if(!q.bk)for(const ex of[4,11]){const cx=x+ex+tl+px0,cy=y+6+hy;if(q.bl||q.pr){m.p(cx-1,cy,'m');m.p(cx,cy+1,'m');m.p(cx+1,cy+1,'m');m.p(cx+2,cy,'m');continue}for(let j=-1;j<=2;j++)for(let i=-1;i<=2;i++)if(!((i===-1||i===2)&&(j===-1||j===2)))m.p(cx+i,cy+j,'g');const lx=q.lx||0,ly=q.ly||0,px=cx+(lx>0?1:lx<0?-1:0),py=cy+(ly>0?1:ly<0?-1:0);for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]])m.p(px+a,py+b,'p');m.p(px,py,'w')}
 if(q.ang&&!q.bk)for(const[ex,d]of[[4,1],[11,-1]])for(let i=-2;i<=3;i++){const a=d>0?i:1-i,cx=x+ex+tl+px0,cy=y+6+hy;m.p(cx+i,cy-3+Math.floor((a+2)*.55),'d');m.p(cx+i,cy-4+Math.floor((a+2)*.55),'d')}
 if(q.wor&&!q.bk)for(const[ex,d]of[[4,1],[11,-1]])for(let i=-2;i<=3;i++){const a=d>0?i:1-i;m.p(x+ex+tl+px0+i,y+6+hy-2-Math.floor((a+2)*.6),'d')}
 if(f||q.grab){m.p(x+5,y+20,'g');m.p(x+6,y+20,'g');m.p(x+10,y+20,'g');m.p(x+11,y+20,'g');if(q.grab){m.p(x+5,y+21,'g');m.p(x+11,y+21,'g');m.p(x+6,y+22,'g');m.p(x+10,y+22,'g')}}
 else{for(const i of[4,5,6,10,11,12])m.p(x+i,y+20+(q.fo&&(i>7)===(q.fo>0)?-1:0),'g')}
 if(q.wv){for(let k=0;k<5;k++)m.seg(x+16,y+12-k*.6,x+20+k*.4,y+6-k,1,.8,'d')}
 if(q.hug){DK.forEach((s,j)=>[...s].forEach((c,i)=>{if(c!=='.')m.p(i+1,y+9+j,c)}))}
 m.rim('o');return m}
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
// ---- ページの中のミミとコタ
const ME=D.currentScript,ROOT=ME.dataset.r||'',QV=ME.dataset.q||'';
function pageWorld(){const box=$('div');box.id='mk';box.setAttribute('aria-hidden','true');D.body.append(box);
 const w={box,s:unit(),zz,puff,play:false,room:false,mode:'dot',toy:null,xy:e=>({x:e.clientX+scrollX,y:e.clientY+scrollY}),b:()=>({l:scrollX,t:scrollY+4,r:scrollX+H.clientWidth,b:scrollY+innerHeight-6}),floor:y=>{const b=w.b();return cl(y,b.t+34*w.s,b.b-4)}};
 const cat=w.cat=new Cat(w),owl=w.owl=new Owl(w);cat.show(false);owl.show(false);cat.go('gone');
 // 二匹がいるのは、ページのいちばん上だけ。読み進めても、ついてこない（逃げる・飛ぶ・遊ぶは、そのまま）
 const atTop=()=>scrollY<innerHeight*.35,lim=k=>innerHeight*k;
 // 文字・ボタン・画像の位置を測り、どれにも重ならない所をさがす
 const main=D.querySelector('main');
 function obst(){const o=[],h=innerHeight,tw=D.createTreeWalker(D.body,NodeFilter.SHOW_TEXT),rg=D.createRange();let n;while(n=tw.nextNode()){const p=n.parentElement;if(!n.data.trim()||p.closest('header.top,#mk,.fab,script,style,.mkl'))continue;const q=p.getBoundingClientRect();if(!q.width||q.bottom<-60||q.top>h+60)continue;rg.selectNodeContents(n);for(const c of rg.getClientRects()){const k=c.height*.13;o.push([c.left,c.top+k,c.right,c.bottom-k,0])}}
  D.querySelectorAll('main img,main svg,main .btn,main button,main input,main textarea,main select,main summary,main iframe,.cats a,.chip,.go').forEach(e=>{const c=e.getBoundingClientRect();if(c.width&&c.bottom>-60&&c.top<h+60)o.push([c.left,c.top,c.right,c.bottom,e.tagName==='IMG'?1:0])});if(innerWidth<=700)o.push([innerWidth-200,h-88,innerWidth,h,0]);return o}
 function ledges(){const L=[],h=innerHeight,rg=D.createRange(),top=(D.querySelector('header.top')||{offsetHeight:0}).offsetHeight,lines=e=>{rg.selectNodeContents(e);const a=[];for(const c of rg.getClientRects()){if(!c.width||c.height<8)continue;const l=a[a.length-1];if(l&&Math.abs(l.t-c.top)<c.height*.5){l.l=Math.min(l.l,c.left);l.r=Math.max(l.r,c.right);l.b=Math.max(l.b,c.bottom)}else a.push({l:c.left,r:c.right,t:c.top,b:c.bottom})}return a};
  main&&main.querySelectorAll('h1,h2,h3,p,figcaption,.row b').forEach(e=>{const q=e.getBoundingClientRect();if(!q.width||q.bottom<top||q.top>h)return;const a=lines(e);if(!a.length)return;const f=a[0],z=a[a.length-1],hd=/^H/.test(e.tagName);if(hd)L.push({y:f.t+(f.b-f.t)*.15,l:f.l,r:f.r,el:e,k:'title'});const pr=(e.closest('.pts,.kt,.q,.tk,.nb,.row,.card')||e.closest('.in,.ab')||e).getBoundingClientRect();if(pr.right-z.r>50)L.push({y:z.b-(z.b-z.t)*.12,l:z.r+8,r:pr.right-4,el:e,k:'side'})});
  main&&main.querySelectorAll('figure img,.pts,.kt,.nb,.more,.q,.tk,.cats a,.btn,.jun,.card .pl,.row .pl,.wide img,table,.soon,.toc li,.fact,.sns a,.go').forEach(e=>{const q=e.getBoundingClientRect();if(!q.width||q.top<top||q.top>h)return;L.push({y:q.top+1,l:q.left,r:q.right,el:e,k:'box'})});const f=D.querySelector('footer');if(f){const q=f.getBoundingClientRect();if(q.top<h&&q.top>top)L.push({y:q.top+1,l:12,r:innerWidth-12,el:f,k:'box'})}return{L,top}}
 function spot(o){const s=w.s,ob=obst(),{L,top}=ledges(),out=[],free=(x,y,W,hh,img)=>{const l=x-W/2,r=x+W/2,t=y-hh;for(const c of ob){if(c[4]&&img)continue;if(c[0]<r+2&&c[2]>l-2&&c[1]<y-2&&c[3]>t)return false}return true};
  for(const g of L){if(o.owl&&g.k==='side')continue;const W=o.w*s,a=Math.max(g.l+(g.k==='title'?W*.4:W*.55),6+W/2),z=Math.min(g.r-(g.k==='title'?W*.4:W*.55),H.clientWidth-6-W/2);if(z<a)continue;for(const hh of o.h){const y=g.y;if(y-hh*s<top+3||y>innerHeight-8||y+scrollY>lim(o.wide?.94:.7))continue;for(let i=0;i<9;i++){const x=i===0?z:i===1?a:R(a,z);if(!free(x,y,W,hh*s,o.owl))continue;const px=x+scrollX,py=y+scrollY;if(o.not&&Math.hypot(px-o.not.x,py-o.not.y)<(o.gap||90))continue;let v=Math.random();if(o.owl){v+=g.k==='title'?1.6:0;v+=(1-y/innerHeight)*2.2;if(/^H1$/.test(g.el.tagName))v+=.9}else{v+=hh===o.h[0]?.5:0;v+=y/innerHeight*.5;if(g.k==='side')v+=.25;const q=o.owl2;if(q&&Math.hypot(px-q.x,py-q.y)<80)v-=2}out.push({x:px,y:py,low:hh!==o.h[0],el:g.el,v});break}}}
  out.sort((a,b)=>b.v-a.v);const p=out[0];if(!p&&!o.wide)return spot({...o,wide:1});if(p){const q=p.el.getBoundingClientRect();p.ox=p.x-scrollX-q.left;p.oy=p.y-scrollY-q.top}return p}
 const catSpot=()=>spot({w:33,h:[31,20],not:w.last,gap:130,owl2:owl.on?owl:null})||spot({w:33,h:[20]}),owlSpot=not=>spot({owl:1,w:19,h:[23],not,gap:70});
 // 止まったあとで画像が開くなどしてページがずれ、文字に重なったら、別の所へ移る
 const clash=(sp,W,h,img)=>{const s=w.s,x=sp.x-scrollX,y=sp.y-scrollY,l=x-W*s/2+3,r=x+W*s/2-3,t=y-h*s+3;return obst().some(c=>!(c[4]&&img)&&c[0]<r&&c[2]>l&&c[1]<y-4&&c[3]>t)};let chk=0;
 let sy=scrollY,st=0,outC=0,outO=0,inC=0,nextC=1.2,ca=null,oa=null,settle=0,D0=0;
 const inV=(sp,m)=>{const b=w.b();return sp.y>b.t+58&&sp.y-m*w.s<b.b&&sp.x>0&&sp.x<b.r};
 const edge=y=>{const b=w.b(),l=cat.x-b.l<b.r-cat.x;return l?-40*w.s:b.r+40*w.s};
 function come(){if(!atTop()){nextC=.5;return}const p=catSpot();if(!p){nextC=2.5;return}w.last=p;ca=p;const b=w.b(),L=p.x-b.l<b.r-p.x;cat.show(true);cat.z=cat.base=0;inC=0;if(still.matches){cat.x=p.x;cat.y=p.y;cat.vx=cat.vy=0;cat.rest(p.low);return}cat.x=L?-36*w.s:b.r+36*w.s;cat.y=p.y;cat.vx=cat.vy=0;cat.cur=POSE.stand;const far=Math.abs(p.x-cat.x);cat.moveTo(p.x,p.y,far>220?230:95,()=>{cat.dir=p.x<innerWidth/2?1:-1;if(Math.random()<.4)cat.dir*=-1;cat.rest(p.low,p.low?'loaf':'sit');if(!p.low&&Math.random()<.4)cat.doAct(pickOf(['str','strB','kaki','groom','fumi']));if(w.hintC){w.hintC=0;hint('kota',cat,PC?'右クリックで、遊べるよー':'長押しで、赤い点が出るよー')}});kick()}
 function away(cb){ca=null;const x=edge();cat.startle(()=>cat.moveTo(x,cat.y,430,()=>{cat.show(false);cat.go('gone');cb&&cb()}));kick()}
 function hint(k,sp,t){const c=+(store.get('mk-h-'+k)||0);if(c<2){store.set('mk-h-'+k,c+1);say(w,sp,t,4200)}}
 function owlTo(p,cb){oa=p;owl.on||(owl.show(true),owl.x=p.x+(p.x<innerWidth/2?-1:1)*160,owl.y=scrollY-20);if(still.matches){owl.x=p.x;owl.y=p.y;cb&&cb();return}owl.fly(p.x,p.y,()=>{stick(owl,oa);cb&&cb()});kick()}
 function stick(sp,a){if(!a||!a.el.isConnected)return false;const q=a.el.getBoundingClientRect();if(!q.width)return false;sp.x=q.left+scrollX+a.ox;sp.y=q.top+scrollY+a.oy;return true}
 w.step=dt=>{if(w.off)return false;if(Math.abs(scrollY-sy)>2){sy=scrollY;st=0}else st+=dt;const calm=st>.9;
  if(cat.on){if(w.play){}else if(ca&&cat.st==='rest'){if(!stick(cat,ca))ca=null}cat.step(dt)}
  if(owl.on){if(owl.st==='perch'&&oa&&!stick(owl,oa))outO=9;owl.look=w.play&&w.toy?{lx:Math.abs(w.toy.x-owl.x)<14?0:sg(w.toy.x-owl.x),ly:w.toy.y>owl.y?1:0}:null;owl.step(dt)}
  if(w.toy)w.toy.step(dt);
  if(!w.play&&calm&&(chk+=dt)>1.2){chk=0;if(ca&&cat.st==='rest'&&!w.lifting&&inV(cat,18)&&clash(cat,33,cat.low?20:31)){ca=null;cat.show(false);cat.go('gone');nextC=.3}if(owl.on&&owl.st==='perch'&&inV(owl,20)&&clash(owl,19,23,true)){const p=owlSpot({x:owl.x,y:owl.y});if(p)owlTo(p);else{owl.show(false);D0=2}}}
  if(!w.play){ // いなくなったら、ページの上にもどったときに出てくる
   if(cat.st==='gone'){nextC-=dt;if(nextC<0&&calm)come()}else if(cat.st==='rest'&&!w.lifting){if(!w.put||inV(cat,18))outC=0;else{outC+=dt;if(outC>14&&calm){outC=0;w.put=0;cat.show(false);cat.go('gone');nextC=R(.2,1.5)}}}
   if(owl.st==='perch'){D0-=dt;if(owl.on&&outO<9&&owl.y<lim(.96))outO=0;else if(calm&&D0<0&&atTop()){outO+=dt;if(outO>1.1){outO=0;const p=owlSpot();if(p){if(owl.on&&(owl.y<scrollY-200||owl.y>scrollY+innerHeight+200)){owl.x=p.x+(p.x<innerWidth/2?-1:1)*170;owl.y=owl.y<scrollY?scrollY-10:scrollY+innerHeight+30}owlTo(p)}else D0=1.5}}}}
  return cat.on&&(!['rest','gone'].includes(cat.st)||w.play)||owl.on&&owl.st!=='perch'||!!w.lifting||!!w.toy};
 // さわる
 press(owl.hit,{tap:()=>{if(owl.st==='fly')return;const p=owlSpot({x:owl.x,y:owl.y});if(p)owlTo(p,()=>hint('mimi',owl,PC?'右クリックで、ミニゲームよ':'長押しで、ミニゲームよ'));else say(w,owl,'ほかに止まれる所がないわね')},long:()=>{owl.wv=1.2;kick()},drop:()=>ask(),right:()=>{owl.wv=1.2;kick();ask()}});
 petCat(w,{tap:()=>{if(cat.st==='move'&&cat.o.run>400||cat.st==='wait')return;w.put=0;if(w.play){away(()=>{setTimeout(()=>{if(w.play){const b=w.b();cat.show(true);cat.x=cat.x<b.r/2?b.l-20:b.r+20;cat.y=w.floor(R(b.t+120,b.b-60));cat.hunt();kick()}},900)});return}away(()=>{nextC=R(2.5,5);w.hintC=1})},lift:()=>{ca=null},drop:()=>{w.put=1;ca=null;w.last={x:cat.x,y:cat.y};cat.y=w.b()?cl(cat.y,w.b().t+30,w.b().b):cat.y;cat.z=9*w.s;cat.y+=9*w.s;cat.dropTo(0,()=>{if(w.play&&w.mode!=='lift'&&w.toy)cat.hunt();else cat.rest(false,'sit')})},long:()=>{w.play?menu():start()},right:e=>w.play?nade():erabu(e)});
 // なでる
 const nade=()=>{if(cat.st==='hunt'){if(w.toy){w.toy.held=0;w.toy.idle=20;w.toy.vx=w.toy.vy=0}cat.z=cat.base;cat.rest(false,'sit')}if(cat.st!=='rest')return;cat.pin=null;cat.doAct(pickOf(cat.low?['tail','mimi']:['goro','naku','fumi','kaki','onaka','guru']));puff.call(w,cat,pickOf(['ゴロゴロ','にゃー','ふにゃ']));kick()};
 // PC：コタを右クリックすると、そばに小さなメニューが出る
 function erabu(e){const cl0=()=>{if(pop){pop.remove();pop=null}D.removeEventListener('pointerdown',so,true);D.removeEventListener('keydown',es,true)},so=v=>{if(!pop||!pop.contains(v.target))cl0()},es=v=>{if(v.key==='Escape'){v.preventDefault();cl0()}};if(pop){pop.remove();pop=null}pop=$('div','mkpop mkctx');pop.append($('p','','コタと何をする？'));for(const[t,f]of[['なでる',nade],['赤い点で遊ぶ',()=>start()],['ボールで遊ぶ',()=>{start();setMode('ball')}],['持ち上げて運ぶ',()=>{start();setMode('lift')}],['コタの部屋へ行く',()=>room()]]){const b=$('button','',t);b.type='button';b.onclick=()=>{cl0();f()};pop.append(b)}D.body.append(pop);const r=pop.getBoundingClientRect();pop.style.left=cl(e.clientX+10,8,innerWidth-r.width-8)+'px';pop.style.top=cl(e.clientY-r.height/2,8,innerHeight-r.height-8)+'px';D.addEventListener('pointerdown',so,true);D.addEventListener('keydown',es,true);pop.querySelector('button').focus({preventScroll:true})}
 // 赤い点などで遊ぶ間だけ、画面の上に透明な層を置く
 let lay=null,bar=null,pop=null;
 const NAME={dot:'赤い点',ball:'ボール',lift:'持ち上げ'},TIP={dot:PC?'押した所に、赤い点が出ます。右クリックで切り替え。':'さわった所に、赤い点が出ます。',ball:'ボールを、つかんで投げられます。',lift:'コタを、好きな場所に置けます。'};
 function setMode(m){w.mode=m;if(w.toy&&(m==='lift'||w.toy.kind!==m)){w.toy.el.remove();w.toy=null}bar.firstChild.textContent=TIP[m];lay.dataset.m=m;if(m!=='lift'){const b=w.b(),d=cat.x<(b.l+b.r)/2?1:-1;const t=w.newToy(m,{x:cl(cat.x+d*95*w.s/1.6,b.l+20,b.r-20),y:cl(cat.y-4,b.t+80,b.b-90)});t.vx=d*60;cat.hunt()}else if(cat.st==='hunt')cat.rest(false,'sit');kick()}
 function start(){if(w.play)return;w.play=true;ca=null;H.dataset.mkp='1';lay=$('div','mkl');bar=$('div','mkbar');bar.append($('span'));const mb=$('button','','切り替え'),x=$('button','','終わる');mb.type=x.type='button';mb.onclick=menu;x.onclick=stop;bar.append(mb,x);D.body.append(lay,bar);toys(w,lay,menu);cat.show(true);setMode('dot');D.addEventListener('keydown',esc)}
 const esc=e=>{if(e.key==='Escape'){if(pop){pop.remove();pop=null}else stop()}};
 function menu(){if(pop){pop.remove();pop=null;return}if(w.toy)w.toy.held=0;pop=$('div','mkpop');pop.append($('p','','何で遊ぶ？'));for(const m of['dot','ball','lift']){const b=$('button','',NAME[m]);b.type='button';b.setAttribute('aria-pressed',m===w.mode);b.onclick=()=>{pop.remove();pop=null;setMode(m)};pop.append(b)}const z=$('button','end','遊びを終わる');z.type='button';z.onclick=stop;pop.append(z);D.body.append(pop);pop.querySelector('button').focus({preventScroll:true})}
 function stop(){if(!w.play)return;w.play=false;delete H.dataset.mkp;for(const e of[lay,bar,pop])e&&e.remove();lay=bar=pop=null;w.toy&&w.toy.el.remove();w.toy=null;D.removeEventListener('keydown',esc);w.lifting=0;cat.z=cat.base=0;w.put=1;if(cat.st!=='gone')cat.rest(false,'sit');inC=0;kick()}
 w.awake=()=>{if(cat.on&&!['hunt','leap','held','fall','wait'].includes(cat.st)&&!(cat.st==='move'&&cat.o.run>400))cat.hunt()};w.stop=stop;
 function ask(){if(w.play)stop();openGame(true)}
 const sync=()=>{const off=H.dataset.mk==='off'||D.body.dataset.mk==='off';if(off===!!w.off)return;w.off=off;box.style.display=off?'none':'';if(off){w.play&&stop()}else kick()};
 new MutationObserver(sync).observe(H,{attributes:true,attributeFilter:['data-mk']});w.off=false;sync();
 addEventListener('resize',()=>{const u=unit();if(u!==w.s){w.s=u;cat.key=owl.key=''}if(cat.st==='rest'&&!w.put&&!w.play){ca=null;cat.show(false);cat.go('gone');nextC=.8}},{passive:true});addEventListener('scroll',()=>{if(!w.play)kick(false)},{passive:true});
 const p=atTop()&&owlSpot();if(p){oa=p;owl.show(true);owl.x=p.x;owl.y=p.y}w.spot={catSpot,owlSpot,obst,clash};return w}
// ---- ミニゲーム
let dlg=null,done=[];const quit=()=>{done.forEach(f=>f());done=[]};
// 戻る操作は、いつも1段ずつ：テレビの大きい画面 → 部屋 → ゲームの一覧 → 記事。スマホの「戻る」と Esc も同じ
const modoru=()=>{const d=dlg;if(!d)return false;if(d.ov){d.ov();return true}if(d.bk){d.bk();return true}return false},REKI=()=>{try{return history.state&&history.state.mg}catch(e){return 0}},tsumu=()=>{try{if(!REKI())history.pushState({mg:1},'')}catch(e){}};
addEventListener('popstate',()=>{const d=dlg;if(!d||!d.classList.contains('mgw'))return;if(modoru())tsumu();else{d.hp=1;d.close()}});
function dialog(cls,label){dlg&&dlg.close();const d=dlg=$('dialog','mg '+cls);d.setAttribute('aria-label',label);D.body.append(d);d.addEventListener('close',()=>{if(dlg===d){quit();dlg=null;if(page){page.pause=false;kick()}}d.remove();if(cls==='mgw'&&!d.hp&&!dlg&&REKI())history.back()});d.addEventListener('cancel',e=>{if(d.ov||d.bk){e.preventDefault();modoru()}});d.showModal();if(cls==='mgw')tsumu();if(page)page.pause=true;return d}
function face(kind,s,f){const cv=$('canvas','px');cv.setAttribute('aria-hidden','true');let k='';const go=()=>{const[key,m]=f(performance.now()/1000);if(key!==k){k=key;m().put(cv);cv.style.width=cv.width*s+'px';cv.style.height=cv.height*s+'px'}};go();const i=setInterval(go,110);done.push(()=>clearInterval(i));return cv}
const btn=(t,c,f)=>{const b=$('button',c||'',t);b.type='button';b.onclick=f;return b};
function openGame(ask){if(!window.HTMLDialogElement)return;if(!ask)return hall();const d=dialog('mgc','ミニゲームの確認'),m=face('m',3,t=>{const w=Math.floor(t*4)%8;return[w<3?'w'+w%2:'p',()=>mimi('p',{wv:w<3&&w%2===0?1:0})]});d.append(m,$('h2','','ミニゲームで遊ぶ？'));const r=$('div','two');r.append(btn('遊ぶ','on',hall),btn('やめておく','',()=>d.close()));d.append(r);r.firstChild.focus()}
function shell(title,back){quit();if(!dlg||!dlg.classList.contains('mgw'))dialog('mgw','ミニゲーム');const d=dlg;d.replaceChildren();d.ov=null;d.bk=back||null;const h=$('header'),b=$('div','mgb');if(back)h.append(btn('‹ 一覧へ','bk0',back));h.append($('h2','',title));const x=btn('とじる','cl',()=>d.close());h.append(x);d.append(h,b);d.scrollTop=0;return b}
// 部屋の上に、もう1枚重ねる（テレビの大きい画面）。上の見出しも入れかえ、「とじる」でうっかり全部閉じないようにする
function kasane(title,label,f){const d=dlg;if(!d)return()=>{};const h=d.querySelector('header'),n=$('header');n.append(btn('‹ '+label,'bk0',()=>modoru()),$('h2','',title));h.hidden=true;h.after(n);d.ov=()=>{d.ov=null;f()};return()=>{d.ov=null;n.remove();h.hidden=false}}
function hall(){const b=shell('ミニゲーム'),top=$('div','who');top.append(face('m',3,t=>{const w=Math.floor(t*1.2)%6;return['p'+w,()=>mimi('p',w===2?{bl:1}:w===4?{lx:1}:{})]}),$('p','','いらっしゃい。どれで遊ぶ？'));b.append(top);
 const L=[['それって本当？','噂や陰謀論の真相を当てる10問。',hontou,'mk-h'],['雑学検定','生物、海、宇宙、神話、歴史の10問。',kentei,'mk-k'],['コタと遊ぼう','赤い点やボールで、コタと遊ぶ。',room]];
 for(const[t,d,f,k]of L){const x=btn('','ga',f),n=k&&store.get(k);x.append($('b','',t),$('span','',d));if(n)x.append($('small','','これまでの最高 '+n+'問正解'));b.append(x)}b.querySelector('.ga').focus({preventScroll:true})}
let QZ=null;const seen={};
async function load(b,again){if(QZ)return QZ;b.append($('p','ld0','問題を用意しています'));try{QZ=await(await fetch(ROOT+'quiz.json?v='+QV)).json()}catch(e){b.replaceChildren($('p','','問題を読みこめませんでした。電波の良い所で、もう一度試してください。'),btn('もう一度','on',again));return null}b.replaceChildren();return QZ}
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// 一度出た問題は、ほかの問題がなくなるまで出さない
function draw(key,all,n){const s=seen[key]=seen[key]||new Set;let a=shuf(all.filter(q=>!s.has(q.q)));if(a.length<n){s.clear();a=a.concat(shuf(all.filter(q=>!a.includes(q))))}a=a.slice(0,n);a.forEach(q=>s.add(q.q));return a}
function answer(box,ok,q,next,last){const r=$('div','ans '+(ok?'ok':'ng'));r.tabIndex=-1;r.append($('b','rs',ok?'正解':'はずれ'));r.append($('p','',q.x));const l=$('p','lk');if(q.k){const a=$('a','','くわしい記事を読む');a.href=ROOT+'articles/'+q.k+'/';l.append(a)}if(q.u){const a=$('a','so','出典：'+q.n);a.href=q.u;a.target='_blank';a.rel='noopener';l.append(a)}r.append(l,btn(last?'結果を見る':'次の問題','on nx',next));box.append(r);r.focus({preventScroll:true});r.scrollIntoView({block:'nearest',behavior:still.matches?'auto':'smooth'})}
async function hontou(){const b=shell('それって本当？',hall),z=await load(b,hontou);if(!z||!b.isConnected)return;const Q=draw('h',z.h,10);let i=0,n=0;const one=()=>{const q=Q[i],bx=shell('それって本当？',hall);let md='q',t0=0;bx.append($('p','no',(i+1)+' / '+Q.length),$('h3','qq',q.q));
 const st=$('div','sel'),m=face('m',3,t=>{if(md==='think'){const k=Math.floor(t*5)%2;return['t'+k,()=>mimi('p',{lx:k?1:-1,tl:k?1:-1})]}if(md==='ok'){const k=Math.floor(t*6)%2;return['o'+k,()=>mimi(k?'u':'d')]}if(md==='ng')return['n',()=>mimi('p',{ly:1,hd:1})];const k=Math.floor(t*1.4)%7;return['p'+k,()=>mimi('p',k===3?{bl:1}:{})]});
 const mk=(t,v)=>{const x=btn('','ch '+(v?'tr':'fa'),()=>{[A,B].forEach(e=>{e.disabled=true});x.classList.add('my');md='think';setTimeout(()=>{if(!bx.isConnected)return;const ok=v===q.a,g=q.a?A:B;g.append($('i','hanko',q.a?'本当':'ウソ'));md=ok?'ok':'ng';if(ok)n++;buzz();setTimeout(()=>bx.isConnected&&answer(bx,ok,q,()=>{i++;i<Q.length?one():end('それって本当？',n,Q.length,'mk-h',hontou,KH)},i===Q.length-1),still.matches?0:480)},still.matches?200:1050)});x.append($('span','',t));return x},A=mk('本当',true),B=mk('ウソ',false);st.append(A,m,B);bx.append(st);A.focus({preventScroll:true})};one()}
const KH=n=>n>=10?['mimi','全問正解。噂を流す側には、手ごわい相手ね。']:n>=8?['mimi','よく見抜いたわ。もう少しで全問正解よ。']:n>=5?['kota','半分は当たったよー。はずれた話の記事、読んでみる？']:['kota','だまされちゃったねー。あたしも、ぜんぶ信じてたよ。'];
const KK=n=>n>=10?['mimi','館長級。この図書館の鍵を預けてもいいくらいよ。']:n>=8?['mimi','1級。ずいぶん夜ふかしして読んだのね。']:n>=6?['mimi','準1級。あと少しで1級よ。']:n>=4?['kota','2級だよー。コタと同じだね。']:['kota','3級だよー。のびしろがいっぱい！'];
function end(title,n,all,key,again,F){const b=shell(title,hall),[who,msg]=F(n),best=Math.max(n,+(store.get(key)||0));store.set(key,best);const w=$('div','who col');w.append(who==='mimi'?face('m',4,t=>{const k=Math.floor(t*5)%2;return n>=8?['f'+k,()=>mimi(k?'u':'d')]:['p',()=>mimi('p')]}):face('k',3,t=>{const k=Math.floor(t*3)%2;return['k'+k,()=>kota(k?POSE.batU:{...POSE.batD,e:'y'})]}));w.append($('p','sc',n+' / '+all+'問 正解'),$('p','',msg));if(best>n)w.append($('small','','これまでの最高 '+best+'問正解'));b.append(w);const r=$('div','two');r.append(btn('もう一度','on',again),btn('ほかのゲーム','',hall));b.append(r);r.firstChild.focus({preventScroll:true})}
async function kentei(){const b=shell('雑学検定',hall),z=await load(b,kentei);if(!z||!b.isConnected)return;b.append($('p','','どの分野に挑戦する？'));const g=$('div','fld');for(const f of['全部',...z.f])g.append(btn(f,'',()=>run1(f)));b.append(g);g.firstChild.focus({preventScroll:true});
 function run1(f){const Q=draw('k'+f,f==='全部'?z.k:z.k.filter(q=>q.f===f),10);let i=0,n=0;const one=()=>{const q=Q[i],bx=shell('雑学検定',hall);let md='q';bx.append($('p','no',q.f+'　'+(i+1)+' / '+Q.length));const hd=$('div','qh');hd.append($('h3','qq',q.q),face('k',2,t=>{if(md==='ok'){const k=Math.floor(t*4)%2;return['o'+k,()=>kota({...(k?POSE.batU:POSE.batD),e:'y'})]}if(md==='ng')return['n',()=>kota(POSE.loaf)];const k=Math.floor(t*1.5)%6;return['q'+k,()=>kota(k===2?{...POSE.sit,e:'c'}:POSE.sit,{tw:k===4?1:0})]}));bx.append(hd);const L=$('div','opt');shuf([q.a,...q.w]).forEach(o=>L.append(btn(o,'',e=>{const x=e.currentTarget,ok=o===q.a;[...L.children].forEach(c=>{c.disabled=true;if(c.textContent===q.a)c.classList.add('hit')});if(!ok)x.classList.add('mis');md=ok?'ok':'ng';if(ok)n++;answer(bx,ok,q,()=>{i++;i<Q.length?one():end('雑学検定',n,Q.length,'mk-k',()=>run1(f),KK)},i===Q.length-1)})));bx.append(L);L.firstChild.focus({preventScroll:true})};one()}}
// ---- コタと遊ぼう。部屋の中身は room.js にあり、開いたときだけ読みこむ
const API={kasane,QZURL:()=>ROOT+'quiz.json?v='+QV,D,$,R,pickOf,cl,sg,DPR,still,store,buzz,Cat,Owl,Toy,Sprite,Pix,C,RGB,POSE,kota,mimi,al,ACT,btn,toys,petCat,press,say,zz,puff,worlds,kick,PC,migite,ROOT,onquit:f=>done.push(f),begin:()=>{last=performance.now();kick()}};
function room(){const b=shell('コタと遊ぼう',hall);b.classList.add('rm');if(window.__yfroom)return window.__yfroom(API)(b);const p=$('p','ld0','部屋の灯りをつけています');b.append(p);const s=$('script');s.src=ROOT+'room.js?v='+ME.dataset.o;s.onload=()=>{if(b.isConnected){p.remove();window.__yfroom(API)(b)}};s.onerror=()=>{s.remove();p.textContent='部屋を読みこめませんでした。電波の良い所で、もう一度開いてください。'};D.head.append(s)}
let page=null;const boot=()=>{page=pageWorld();worlds.add(page);if(location.hash==='#mk-test')window.__mk={page,worlds,openGame,Cat,Owl,Toy,POSE};last=performance.now();kick()};
D.addEventListener('click',e=>{if(e.target.closest('[data-game]')){D.querySelectorAll('.mn[open]').forEach(x=>x.open=false);openGame(false)}});
const go=()=>(window.requestIdleCallback||(f=>setTimeout(f,300)))(boot,{timeout:1500});D.readyState==='complete'?go():addEventListener('load',go);
})();