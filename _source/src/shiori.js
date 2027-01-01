/* しおり（つづきから読む・あとで読む）、昼の明るさの案内、記事の終わりのクイズ。記録は、見ている人の端末の中だけ */
{const B=document.body,K=B.dataset.k,$=q=>document.querySelector(q),mk=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const G=()=>{try{const v=JSON.parse(localStorage.getItem('shiori')||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch(e){return{}}};
const S=v=>{try{const k=Object.keys(v).sort((a,b)=>v[b].at-v[a].at);localStorage.setItem('shiori',JSON.stringify(Object.fromEntries(k.slice(0,30).map(x=>[x,v[x]]))));return true}catch(e){return false}};
const btn=(t,f,c)=>{const b=mk('button',c,t);b.type='button';b.onclick=f;return b};
if(K&&$('.art .ab')){
const ab=$('.art .ab'),ch=[...ab.children],h0=ch.findIndex(x=>x.tagName==='H2'),end=ch.findIndex(x=>x.id===K+'-src'),tz=$('.tz'),sh=$('.sh'),at=$('.at'),ms=$('.sh span');
const put=f=>{const v=G(),o=v[K]||{};f(o);o.t=B.dataset.t;o.m=B.dataset.th;o.at=Date.now();if(o.s||o.i!=null)v[K]=o;else delete v[K];return S(v)};
const chap=i=>{for(;i>=0;i--)if(ch[i].tagName==='H2')return ch[i].textContent;return''};
const jump=(i,h)=>{let e=ch[i];if(!e||chap(i)!==h)e=ch.find(x=>x.tagName==='H2'&&x.textContent===h);if(!e)return;e.scrollIntoView({block:'start'});e.tabIndex=-1;e.focus({preventScroll:true})};
const old=G()[K];
const ak=()=>{const o=G()[K],s=!!(o&&o.s);at.setAttribute('aria-pressed',s);at.textContent=s?'しおりに入れました':'あとで読む'};
at.onclick=()=>{const on=at.getAttribute('aria-pressed')!=='true',ok=put(o=>{if(on)o.s=1;else delete o.s});ak();ms.replaceChildren();if(!ok)ms.textContent='この端末では保存できませんでした。';else if(on){const a=mk('a','','表紙');a.href='../../#shiori';ms.append(a,'から開けます。')}};
ak();sh.hidden=false;
const has=old&&old.i!=null&&old.h;
if(has&&location.hash==='#tsuzuki'){history.replaceState(null,'',location.pathname+location.search);const go=()=>jump(old.i,old.h);addEventListener('load',go,{once:true});go()}
else if(has&&!location.hash){tz.append(mk('p','','前は「'+old.h+'」まで読んでいました。'),btn('つづきから読む',()=>{tz.hidden=true;jump(old.i,old.h)},'on'),btn('最初から読む',()=>{tz.hidden=true;put(o=>{delete o.i;delete o.h})}));tz.hidden=false}
else{let d=true;try{d=localStorage.getItem('hiru')||localStorage.getItem('akari');const h=new Date().getHours();if(!d&&h>=8&&h<16){localStorage.setItem('hiru','1');if(localStorage.getItem('hiru')){tz.append(mk('p','','明るい所で読むなら、「紙」の明るさもあります。右上の「あかり」で、いつでも変えられます。'),btn('紙にする',()=>{const b=$('.ak button[data-v=day]');if(b)b.click();tz.hidden=true},'on'),btn('このまま読む',()=>{tz.hidden=true}));tz.hidden=false}}}catch(e){}}
/* 読んでいる場所。最初の見出しを過ぎたら残し、参考資料まで来たら読み終わりとして消す */
let w=0,y0=-1,mv=false;const save=()=>{w=0;if(!mv||Math.abs(scrollY-y0)<40)return;y0=scrollY;let i=-1;for(let n=0;n<ch.length;n++){if(ch[n].getBoundingClientRect().top>110)break;i=n}
if(end>=0&&ch[end].getBoundingClientRect().top<innerHeight*.6){const o=G()[K];if(o&&(o.i!=null||o.s)){put(o=>{delete o.i;delete o.h;delete o.s});ak()}return}
if(i>=h0&&h0>=0)put(o=>{o.i=i;o.h=chap(i);o.p=Math.round(100*i/(end>0?end:ch.length))})};
['wheel','touchmove','keydown','pointerdown'].forEach(n=>addEventListener(n,()=>{mv=true},{passive:true}));
addEventListener('scroll',()=>{if(!w)w=setTimeout(save,500)},{passive:true});addEventListener('pagehide',()=>{if(w){clearTimeout(w);save()}});
/* 記事の中の映像。押したら、その場で再生の窓に替える */
document.addEventListener('click',e=>{const a=e.target.closest('.mp');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();const f=mk('iframe');f.src=a.dataset.m;f.title=a.dataset.t;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';if(f.src.includes('dvidshub')){f.setAttribute('scrolling','no');f.style.cssText='aspect-ratio:auto;height:'+Math.round(a.offsetWidth*9/16+26)+'px'}a.replaceWith(f);f.focus()});
/* クイズ */
const q=$('.kq');if(q){const Q=JSON.parse(q.dataset.q),[mi,ko]=q.dataset.i.split('|');let n=0,ok=0;
const say=(k,t)=>{const d=mk('div','ty'+(k?' k':'')),g=mk('img'),c=mk('div');g.src=k?ko:mi;g.alt='';c.append(mk('b','',k?'コタ':'ミミ'),mk('p','',t));d.append(g,c);return d};
const show=f=>{const[t,a,b,c,x,y,z]=Q[n],l=[a,b,c];for(let i=2;i;i--){const j=Math.random()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}
const p=mk('p','qt',t),an=mk('div','an'),r=mk('div');r.setAttribute('aria-live','polite');p.tabIndex=-1;
l.forEach(v=>an.append(btn(v,e=>{const u=e.currentTarget,g=v===a;if(g)ok++;[...an.children].forEach(k=>{k.disabled=true;const s=k.textContent===a;if(s||k===u){k.className=s?'o':'x';k.prepend(mk('em','',s?'正解':'ちがう'))}});
r.append(say(0,x),say(1,g?y:z),btn(n<Q.length-1?'次の問題':'結果を見る',()=>{n++;n<Q.length?show(1):fin()},'nx'))})));
q.replaceChildren(mk('small','',(n+1)+'問目／全'+Q.length+'問'),p,an,r);if(f)p.focus({preventScroll:true}),q.scrollIntoView({block:'nearest'})};
const fin=()=>{const p=mk('p','qt',Q.length+'問中、'+ok+'問正解');p.tabIndex=-1;q.replaceChildren(mk('small','','結果'),p,say(0,ok===Q.length?'よく読んでくれたのね。司書としては、うれしいわ。':ok?'まちがえた所は、記事の中に答えがあるわ。見直してみて。':'気にしないで。答えは全部、記事の中にあるわ。'),say(1,ok===Q.length?'全問正解！　ボクより先に答えないでよ。':ok?'おしい！　ボクも一つまちがえたから、仲間だね。':'だいじょうぶ。ボクなんて、問題の途中で寝てたもん。'),btn('もう一度やる',()=>{n=ok=0;show(1)},'nx'));p.focus({preventScroll:true});q.scrollIntoView({block:'nearest'})};show()}
}
const si=$('#shiori');if(si){const dr=()=>{const v=G(),l=si.querySelector('.si'),k=Object.keys(v).filter(x=>/^[a-z0-9-]+$/.test(x)).sort((a,b)=>v[b].at-v[a].at).slice(0,5);l.replaceChildren();si.hidden=!k.length;
k.forEach(x=>{const o=v[x],li=mk('li'),a=mk('a','row'),pl=mk('span','pl'),g=mk('img'),c=mk('span');a.href='articles/'+x+'/'+(o.i!=null?'#tsuzuki':'');g.alt='';g.loading='lazy';if(/^https:/.test(o.m))g.src=o.m;pl.append(g);c.append(mk('b','',o.t),mk('small','',o.i!=null?'つづきから：'+o.h:'あとで読む'));a.append(pl,c);
const b=btn('消す',()=>{const v=G();delete v[x];S(v);dr()});b.setAttribute('aria-label','「'+o.t+'」をしおりから消す');li.append(a,b);l.append(li)})};dr();addEventListener('pageshow',e=>{if(e.persisted)dr()});if(location.hash==='#shiori'&&!si.hidden)si.scrollIntoView()}}
