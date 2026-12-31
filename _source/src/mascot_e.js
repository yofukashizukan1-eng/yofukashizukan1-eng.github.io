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
