#!/usr/bin/env python3
"""よふかし図鑑の組み立て。content/*.txt と src/data.py から、
  out/artifact/  … 1枚のページ（#名前 で切り替え）
  out/pages/     … 普通のサイト（記事ごとに1ページ。GitHub Pages などにそのまま置ける）
使い方: python3 src/build.py [公開URL]"""
import re,os,sys,json,html,shutil
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,R+'/src')
from data import *
BASE=sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else ''
META=json.load(open(R+'/src/meta.json'));e=html.escape
def svg(c):
    s=open(f'{R}/src/icons/{c}.svg').read();s=re.sub(r'<\?xml.*?\?>','',s)
    s=re.sub(r'\s(id|xmlns:\w+)="[^"]*"','',s);s=re.sub(r'#000000|#000\b|black','currentColor',s)
    s=re.sub(r'>\s+<','><',s);return s.replace('<svg','<svg aria-hidden="true"',1).strip()
def sp(c):return '　'.join(f'<span>{e(x)}</span>' for x in c.split('　'))
def jd(d):y,m,x=d.split('-');return f'{y}年{int(m)}月{int(x)}日'
LIC={'CC BY-SA 4.0':'by-sa/4.0','CC BY-SA 3.0':'by-sa/3.0','CC BY-SA 2.0':'by-sa/2.0','CC BY 4.0':'by/4.0'}
def credit(k):
    m=META[k];a=re.sub(r'AnonymousUnknown author|Unknown authorUnknown author','作者不明',m['artist']);l=m['license']
    lt='パブリックドメイン' if 'ublic' in l else l
    if l in LIC: lt=f'<a href="https://creativecommons.org/licenses/{LIC[l]}/">{l}</a>'
    return f'<a href="{e(m["page"])}">{e(a)}</a>／{lt}'
def lum():                              # 明るい写真ほど強く落とす割合。Pillowが無い環境では保存済みの値を使う
    f=R+'/src/lum.json';L=json.load(open(f)) if os.path.exists(f) else {}
    try:
        from PIL import Image,ImageStat
        for n in sorted(os.listdir(R+'/src/img')):
            if n[:-4] not in L:L[n[:-4]]=round(min(.9,max(.5,92/ImageStat.Stat(Image.open(R+'/src/img/'+n).convert('L')).mean[0])),2)
        json.dump(L,open(f,'w'),indent=0)
    except ImportError:pass
    return L
LUM=lum()
def B(k):return f' style="--b:{LUM.get(k,.7)}"'
class Site:
    def __init__(s,spa):s.spa=spa
    def L(s,k=''):                      # ページへのリンク
        if s.spa:return '#'+(k or 'home')
        return s.r+(('articles/'+k+'/') if k in SL else (k+'/' if k else '')) or './'
    def I(s,n):return f'{s.r}img/{n}.jpg'
    def fig(s,k,cap,lazy=True):
        return f'<figure><img src="{s.I(k)}"{B(k)} alt="{e(cap)}"{" loading=lazy" if lazy else ""}><figcaption>{e(cap)}<br>画像：{credit(k)}</figcaption></figure>'
    def article(s,a):
        slug,shelf,cat,pl,desc,date=a;T=open(f'{R}/content/{slug}.txt').read();P=slug+'-'
        lines=[x for x in T.split('\n')];t=lines[0][2:];h,_,sub=t.partition('　')
        def il(x):
            x=e(x,False)
            x=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',x)
            return re.sub(r'\[(\d+)\]',lambda m:f'<sup><a href="#{P}s{m[1]}" data-j aria-label="資料{m[1]}">[{m[1]}]</a></sup>',x)
        body=[];ch=[];i=1;first=True;insrc=False
        while i<len(lines):
            x=lines[i].rstrip();i+=1
            if not x or x.startswith('https://kitanroku'):continue
            if x.startswith('※'):
                x=re.sub(r'記事の画像はAIによるイメージです。','',x)
                body.append(f'<p class="nt">{il(x)}</p>');continue
            if x.startswith('## '):
                n=x[3:];insrc=n=='参考資料';c=re.sub(r'^\d+　','',n);k=f'{P}c{len(ch)+1}';ch.append((k,c))
                body.append(f'<h2 id="{k}">{sp(c)}</h2>'+('<ol class="src">' if insrc else ''));continue
            if insrc:
                m=re.match(r'(\d+)\. \[(.+?)\]\((\S+?)\)(.*)$',x) or sys.exit(f'{slug}: 資料の行が読めない {x}')
                body.append(f'<li id="{P}s{m[1]}"><a href="{e(m[3])}">{e(m[2])}</a>{e(m[4])}</li>');continue
            if x.startswith('!['):
                k,c=x[2:-1].split('|');body.append(s.fig(k,c));continue
            if x.startswith('|'):
                rows=[x]
                while lines[i].startswith('|'):rows.append(lines[i]);i+=1
                rr=[[c.strip() for c in r.strip('|').split('|')] for r in rows if not re.match(r'^\|[-|\s]+$',r)]
                body.append('<div class="scroll"><table><thead><tr>'+''.join(f'<th>{il(c)}</th>' for c in rr[0])+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{il(c)}</td>' for c in r)+'</tr>' for r in rr[1:])+'</tbody></table></div>');continue
            if x.startswith('> '):
                tk=[x]
                while i<len(lines) and (lines[i].startswith('>') or (not lines[i].strip() and i+1<len(lines) and lines[i+1].startswith('>'))):
                    if lines[i].startswith('> '):tk.append(lines[i])
                    i+=1
                o=''
                for q in tk:
                    m=re.match(r'> \*\*(.+?)\*\*　?(.*)',q);who=m[1]
                    o+=f'<div class="{"k" if who=="コタ" else "m"}">{svg("1F431" if who=="コタ" else "1F989")}<p><b>{who}</b>{il(m[2])}</p></div>'
                body.append(f'<div class="tk">{o}</div>');continue
            if x.startswith('- '):
                li=[x]
                while lines[i].startswith('- '):li.append(lines[i]);i+=1
                body.append('<ul>'+''.join(f'<li>{il(q[2:])}</li>' for q in li)+'</ul>');continue
            if x.startswith('この章の資料'):body.append(f'<p class="rf">{il(x)}</p>');continue
            m=re.match(r'^(「.+?」)((?:（.+）)?。?(?:\[\d+\])*)$',x)
            if m and m[2]:
                body.append(f'<blockquote class="q">{il(m[1])}<small>{il(m[2])}</small></blockquote>');continue
            body.append(f'<p{" class=ld" if first else ""}>{il(x)}</p>');first=False
        body.append('</ol>')
        s.ch=ch;jl='<details class="jump"><summary>この記事の目次</summary><ol>'+''.join(f'<li><a href="#{k}" data-j>{e(c)}</a></li>' for k,c in ch)+'</ol></details>'
        k0=next(n for n,b in enumerate(body) if b.startswith('<h2'));body.insert(k0,jl)
        o=[b for b in A if b[1]==shelf and b[0]!=slug][:2] or [b for b in A if b[1]=='movie'][:2]
        nx='<p class="next">'+''.join(f'<a href="{s.L(b[0])}">{e(TT[b[0]][0])}</a>' for b in o)+f'<a href="{s.L("articles")}">記事の一覧</a></p>'
        hr=HERO.get(slug);H=f'<div class="hi">{s.fig(hr[0],hr[1],False)}</div>' if hr else ''
        up='' if date!='2026-12-13' else '（2026年12月14日に改訂）'
        n=len(re.sub(r'\s','',T.split('## 参考資料')[0]))
        return f'<article class="art"><header class="ah"><div class="in"><h1>{e(h)}</h1>'+(f'<p class="sub">{e(sub)}</p>' if sub else '')+f'<p class="m">{cat}　{jd(date)}公開{up}　読む時間 約{round(n/600)}分</p></div></header>{H}<div class="ab">'+''.join(body).replace('<ol class="src">','<ol class="src">')+nx+'</div></article>'
    def plate(s,a):
        return f'<img src="{s.I(a[3])}"{B(a[3])} alt="" loading="lazy">' if a[3] in META else svg(a[3])
    def card(s,a):
        h=TT[a[0]][0]
        return f'<a class="card" href="{s.L(a[0])}"><span class="pl">{s.plate(a)}</span><h3>{e(h)}</h3><p>{e(a[4])}</p><small>{a[2]}　{jd(a[5])}</small></a>'
    def shelf(s,k,c=''):return f'<div class="shelf {c}">'+''.join(s.card(a) for a in A if a[1]==k)+'</div>'
    def li(s,x):return ''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span></li>' for a,b in x)
    def vids(s):return ''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span>'+(f'<a href="{s.L(k)}">関連する記事を読む</a>' if k else '<i>記事は準備中</i>')+'</li>' for a,b,k in VID)
    def home(s):
        d=[a for a in A if a[1]=='deep'][0]
        return f'''<section class="hero"><div class="in"><div><h1>よふかし<br>図鑑</h1><p>オカルト、都市伝説、未解決事件を、公開された記録から読む図鑑。予備知識も、動画を見ておく必要もありません。気になる一話からどうぞ。</p><a class="btn" href="{s.L('dyatlov-pass')}">今夜の一話を読む</a></div><figure><img src="{s.I('hero')}"{B('hero')} alt="空の端から顔を出し、その向こうの仕組みをのぞく旅人の版画" width="1280" height="1072"><figcaption>「フラマリオン版画」（色を加工）。画像：{credit('er_flammarion')}</figcaption></figure></div></section>
<section class="band paper"><div class="in"><h2>気分で選ぶ</h2><p class="lead">どれも10分前後で読める一話完結です。</p><ul class="toc mood">{''.join(f'<li><a href="{s.L(k)}"><b>{e(a)}</b><span>{e(b)}</span></a></li>' for a,b,k in MOOD)}</ul></div></section>
<section class="band night"><div class="in"><h2>動画のつづき</h2><p class="lead">動画で取り上げる題材を、もう一段くわしく。動画を見ていなくても、記事だけで話が分かるように書いています。</p>{s.shelf('movie')}</div></section>
<section class="band paper"><div class="in"><h2>奥の書庫</h2><p class="lead">細かすぎたり、暗すぎたりして、動画には載せにくい題材を置く棚です。</p><a class="wide" href="{s.L(d[0])}"><img src="{s.I(d[3])}"{B(d[3])} alt="文字が刻まれた鉛の板の図" loading="lazy"><div><h3>{e(TT[d[0]][0])}</h3><p>{e(d[4])}</p><span>文面を読む</span></div></a></div></section>
<section class="band night"><div class="in"><h2>標本棚</h2><p class="lead">一話で読み切れる、都市伝説と伝承の記録です。</p>{s.shelf('std','sm')}</div></section>
<section class="band paper"><div class="in"><h2>噂と記録の早見表</h2><p class="lead">その噂、記録ではどうなっている？　記事の結論を短くまとめました。</p>{s.facts(F[:3])}<a class="btn" href="{s.L('facts')}">早見表をすべて見る</a></div></section>
<section class="band night"><div class="in"><h2>これからひらくページ</h2><p class="lead">次に調べたい題材と、その記事で答えを探す問いです。</p><ul class="toc">{s.li(FUT[:4])}</ul><p><a href="{s.L('next')}">予定をすべて見る</a></p></div></section>'''
    def facts(s,x):return ''.join(f'<div class="fact"><h3>「{e(a)}」</h3><p>{e(b)} <a href="{s.L(k)}">記事を読む</a></p><span class="st {o}">{c}</span></div>' for a,b,c,o,k in x)
    def pages(s):
        yield '','よふかし図鑑｜都市伝説・オカルト・未解決事件を記録から読む',DESC,s.home()
        yield 'articles','記事の一覧｜よふかし図鑑','よふかし図鑑の記事の一覧です。',f'<section class="band paper"><div class="in"><h2>動画のつづき</h2><p class="lead">動画の題材を、もう一段くわしく。</p>{s.shelf("movie")}</div></section><section class="band night"><div class="in"><h2>奥の書庫</h2><p class="lead">動画には載せにくい題材。</p>{s.shelf("deep")}</div></section><section class="band paper"><div class="in"><h2>標本棚</h2><p class="lead">一話で読み切れる、都市伝説と伝承の記録。</p>{s.shelf("std","sm")}</div></section>'
        yield 'facts','噂と記録の早見表｜よふかし図鑑','よく聞く噂と、記録から言えることを並べた早見表です。',f'<section class="band paper"><div class="in"><h2>噂と記録の早見表</h2><p class="lead">よく聞く噂と、記録から言えることを並べました。短くまとめているので、根拠と出典は各記事で確かめてください。</p>{s.facts(F)}</div></section>'
        yield 'next','これからひらくページ｜よふかし図鑑','よふかし図鑑で取り上げる予定の動画と記事です。',f'<section class="band night"><div class="in"><h2>動画の予定</h2><p class="lead">第一章で取り上げる7つの題材です。公開すると、<a href="{YT}">YouTubeのチャンネル</a>に並びます。</p><ul class="toc">{s.vids()}</ul></div></section><section class="band paper"><div class="in"><h2>次に調べたい題材</h2><p class="lead">まだ結論は書けません。それぞれの記事で、答えを探す問いだけを先に置いておきます。</p><ul class="toc">{s.li(FUT)}</ul></div></section><section class="band night"><div class="in"><h2>奥の書庫に入る予定</h2><p class="lead">動画では一言で通り過ぎた話を、記事で最後まで追いかけます。</p><ul class="toc">{s.li(DEEP)}</ul></div></section>'
        yield 'about','この図鑑について｜よふかし図鑑','よふかし図鑑の調べ方、訂正の方針、プライバシーについて。',f'''<section class="band paper"><div class="in txt"><h2 style="font-size:36px;margin-top:0">この図鑑について</h2><p>よふかし図鑑は、眠れない夜にひらく一冊の図鑑です。<a href="{YT}">YouTubeの動画</a>と、このサイトの記事で、不思議な話の元をたどります。</p>
<h2>調べ方</h2><p>話の元になった記録を探し、起きた順に並べます。公文書、論文、当時の新聞、所蔵する博物館の資料を優先し、使ったものは章ごとに番号で示しています。</p><p>事実、推定、分からないことは分けて書きます。「私たちの見方」と断った部分は、記録をもとにした意見です。</p>
<h2>案内役</h2><p>記事の途中に出てくるのは、解説するふくろうのミミと、質問する黒猫のコタです。二人の会話は本文のまとめなので、読み飛ばしても内容は変わりません。</p>
<h2>AIの利用</h2><p>記事の下調べと執筆、サイトの管理には、AI（Anthropic社のClaude）を使っています。間違いが起こりうることを前提に、出典を開いて確かめられる形で載せています。</p>
<h2>画像</h2><p>写真と図版は、パブリックドメインまたはクリエイティブ・コモンズの画像です。作者と利用条件は、画像の下に書いています。大きさや色を変えたものがあります。線画のアイコンは<a href="https://openmoji.org/">OpenMoji</a>（<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>、色を変更）です。</p><p>一覧の図版：{'／'.join(credit(a[3]) for a in A if a[3] in META)}</p>
<h2>読む方へのお願い</h2><p>記事には、実際に亡くなった方や、そのご家族がいる出来事が出てきます。登場する人や関係者への誹謗中傷はおやめください。</p>
<h2>訂正</h2><p>誤りが見つかったときは、記事を直し、改訂した日を記します。間違いのご指摘や調べてほしい話は、<a href="{YT}">YouTubeチャンネル</a>の動画のコメント欄へお寄せください。</p>
<h2 id="{'about-' if s.spa else ''}privacy">プライバシー</h2><p>このサイト自体には、広告、アクセス解析、会員登録、入力フォームはありません。「あかり」で選んだ明るさと文字の大きさは、お使いの端末の中にだけ保存されます。サイトを置いているGitHub（GitHub Pages）と、文字の書体を配信するGoogle Fontsには、表示のためにIPアドレスなどの通信情報が送られます。</p></div></section>'''
        for a in A:yield a[0],'　'.join(x for x in TT[a[0]] if x)+'｜よふかし図鑑',a[4],s.article(a)
    def top(s,cur='',ch=None):          # ch=記事の章。スマホの下の帯で「これから」の代わりに「目次」を出す
        def a(k,t,ic,cl=''):return f'<a href="{s.L(k)}"{cl}{" aria-current=page" if k==cur else ""}>{IC[ic] if ic else ""}{t}</a>'
        n=a('','表紙','home',' class="mo"')+a('articles','記事','book')+a('facts','早見表','list')+a('next','これから','moon')+a('about','この図鑑について','',' class="pc"')
        tc='<details class="ak tc"><summary>'+IC['toc']+'目次</summary><div><ol>'+''.join(f'<li><a href="#{k}">{e(c)}</a></li>' for k,c in ch)+'</ol></div></details>' if ch else ''
        return f'<header class="top"><div class="in"><a class="logo" href="{s.L()}"><img src="{s.I("icon")}" alt="">よふかし図鑑</a><nav aria-label="サイト内"{" class=has" if ch else ""}>{n}</nav>{tc}{AK}</div></header>'
    def foot(s):return f'<footer><div class="in"><div><p>よふかし図鑑　NIGHT OWL FILES</p><p>出典の扱い、画像の利用条件、プライバシーは「この図鑑について」にまとめています。</p></div><nav aria-label="フッター">'+''.join(f'<a href="{s.L(k)}">{t}</a>' for k,t in NAV)+f'<a href="{YT}">YouTube</a></nav></div></footer>'
# あかり（明るさと文字の大きさ）。EARLYは画面が出る前に効かせて、白く光るのを防ぐ
EARLY='<meta name="color-scheme" content="dark light"><meta name="theme-color" content="#11131b"><style>html{background:#11131b}</style><script>{const d=document.documentElement;d.dataset.js=1;try{for(const k of["akari","moji"]){const v=localStorage.getItem(k);if(v)d.dataset[k]=v}}catch(e){}}</script>'
AK='<details class="ak"><summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 17c0-2-3-3.500-3-7.500a6 6 0 0 1 12 0c0 4-3 5.500-3 7.500zM9.500 21h5"/></svg>あかり</summary><div><p>明るさ</p><span>'+''.join(f'<button type="button" data-k="akari" data-v="{v}">{t}</button>' for v,t in(('','夜'),('dim','豆電球'),('day','紙')))+'</span><p>記事の文字</p><span>'+''.join(f'<button type="button" data-k="moji" data-v="{v}">{t}</button>' for v,t in(('','標準'),('l','大きめ'),('xl','特大')))+'</span></div></details>'
AKJS='''{const d=document.documentElement,b=[...document.querySelectorAll('.ak button')],m=[...document.querySelectorAll('.ak')],c=document.querySelector('meta[name=theme-color]');
const f=()=>{b.forEach(x=>x.setAttribute('aria-pressed',(d.dataset[x.dataset.k]||'')===x.dataset.v));if(c)c.content=getComputedStyle(d).getPropertyValue('--bg').trim()};
b.forEach(x=>x.onclick=()=>{const{k,v}=x.dataset;if(v)d.dataset[k]=v;else delete d.dataset[k];try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}f()});
document.addEventListener('click',e=>m.forEach(x=>{if(!x.contains(e.target)||e.target.closest('a'))x.open=false}));document.addEventListener('keydown',e=>{if(e.key==='Escape')m.forEach(x=>{if(x.open){x.open=false;x.firstChild.focus()}})});f()}'''
def _i(d):return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{d}"/></svg>'
IC={'home':_i('M4 11l8-7 8 7v9h-5v-6H9v6H4z'),'book':_i('M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14'),'list':_i('M4 6l1.500 1.500L8 5M4 13l1.500 1.500L8 12M12 6.500h8M12 13.500h8M4 20h16'),'moon':_i('M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10z'),'toc':_i('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01')}
NAV=[('articles','記事'),('facts','早見表'),('next','これから'),('about','この図鑑について')]
VERIFY='0tDk5gE-gH-XwblTTXorEVVOA-96HRpUCHtZ0y1Syjc'  # Search Console の所有確認。消さない
DESC='オカルト、都市伝説、未解決事件を、公開された記録から読む図鑑。きさらぎ駅、ディアトロフ峠事件、呪いの板などを、一話完結で出典を付けて解説します。'
SL=[a[0] for a in A];TT={}
for k in SL:
    t=open(f'{R}/content/{k}.txt').readline()[2:].strip();a,_,b=t.partition('　');TT[k]=(a,b)
FONT='<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;700&family=Zen+Kaku+Gothic+New:wght@500;700&display=swap">'
CSS=open(R+'/src/style.css').read()
shutil.rmtree(R+'/out',ignore_errors=True)
for d in('artifact','pages'):shutil.copytree(R+'/src/img',f'{R}/out/{d}/img')
def prune(d,h):
    for f in os.listdir(d+'/img'):
        if 'img/'+f not in h:os.remove(d+'/img/'+f)
# 1枚版
s=Site(True);s.r='';secs='';titles={}
for k,t,d,b in s.pages():
    k=k or 'home';titles[k]=t.split('｜')[0]+('｜よふかし図鑑' if k!='home' else '');secs+=f'<div data-page="{k}"{" class=on" if k=="home" else ""}>{b}</div>\n'
js='''{const T=%s,P=[...document.querySelectorAll('[data-page]')];
function show(){let k=location.hash.slice(1);if(!T[k])k='home';P.forEach(p=>p.classList.toggle('on',p.dataset.page===k));document.title=T[k];scrollTo(0,0)}
addEventListener('hashchange',show);
document.addEventListener('click',ev=>{const a=ev.target.closest('a[data-j]');if(!a)return;ev.preventDefault();const t=document.getElementById(a.getAttribute('href').slice(1));if(t){t.tabIndex=-1;t.scrollIntoView();t.focus({preventScroll:true})}});show()}'''%json.dumps(titles,ensure_ascii=False)
H=f'''<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">{EARLY}<title>よふかし図鑑</title><meta name="claude:search" content="よふかし図鑑の公式サイト。都市伝説、オカルト、未解決事件を、公開された記録と出典から読む日本語の記事サイト。記事の一覧、噂と記録の早見表、これからの題材を見られる。紺と金の版画の表紙と、古い紙のような記事ページ。オカルト検証ブログ、読み物サイト。"><meta name="description" content="{DESC}">{FONT}<style>{CSS}
[data-page]:not(.on){{display:none}}</style></head><body>{s.top()}<main>{secs}</main>{s.foot()}<script>{js}{AKJS}</script></body></html>'''
open(R+'/out/artifact/index.html','w').write(H);prune(R+'/out/artifact',H)
# 普通のサイト
s=Site(False);O=R+'/out/pages/';open(O+'style.css','w').write(CSS);open(O+'.nojekyll','w').write('');al='';urls=[]
for k,t,d,b0 in [(k,t,d,None) for k,t,d,_ in (setattr(s,'r','') or s.pages())]:
    path=('articles/'+k+'/' if k in SL else k+'/' if k else '');s.r='../'*path.count('/')
    b=s.article(next(a for a in A if a[0]==k)) if k in SL else next(b for kk,_,_,b in s.pages() if kk==k);urls.append(path)
    im=dict((a[0],a[3]) for a in A).get(k);im=im if im in META else 'hero'
    og=f'<meta property="og:type" content="{"article" if k in SL else "website"}"><meta property="og:title" content="{e(t)}"><meta property="og:description" content="{e(d)}"><meta property="og:site_name" content="よふかし図鑑"><meta name="twitter:card" content="summary_large_image">'+(f'<link rel="canonical" href="{BASE}{path}"><meta property="og:url" content="{BASE}{path}"><meta property="og:image" content="{BASE}img/{im}.jpg">' if BASE else '')
    dt=dict((a[0],a[5]) for a in A).get(k);pub={'@type':'Organization','name':'よふかし図鑑','url':BASE,'sameAs':[YT]}
    ld=({'@context':'https://schema.org','@type':'Article','headline':'　'.join(x for x in TT[k] if x),'description':d,'inLanguage':'ja','datePublished':dt,'dateModified':'2026-12-14' if dt=='2026-12-13' else dt,'image':f'{BASE}img/{im}.jpg','mainEntityOfPage':BASE+path,'author':pub,'publisher':pub} if k in SL else {'@context':'https://schema.org','@type':'WebSite','name':'よふかし図鑑','url':BASE,'inLanguage':'ja','description':DESC} if not k else None)
    if ld and BASE:og+='<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False).replace('<','\\u003c')+'</script>'
    if BASE:og+=f'<link rel="alternate" type="application/rss+xml" title="よふかし図鑑" href="{BASE}feed.xml">'
    if VERIFY and not k:og+=f'<meta name="google-site-verification" content="{VERIFY}">'
    h=f'<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">{EARLY}<title>{e(t)}</title><meta name="description" content="{e(d)}">{og}<link rel="icon" href="{s.r}img/icon.jpg">{FONT}<link rel="stylesheet" href="{s.r}style.css"></head><body>{s.top(k,s.ch if k in SL else None)}<main>{b}</main>{s.foot()}<script>{AKJS}</script></body></html>'
    os.makedirs(O+path,exist_ok=True);open(O+path+'index.html','w').write(h);al+=h
prune(O.rstrip('/'),al)
if BASE:
    open(O+'sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f'<url><loc>{BASE}{u}</loc></url>' for u in urls)+'</urlset>')
    open(O+'google3402a6f284d38546.html','w').write('google-site-verification: google3402a6f284d38546.html')  # 所有確認。消さない
    open(O+'feed.xml','w').write('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>よふかし図鑑</title><link>'+BASE+'</link><description>'+e(DESC)+'</description><language>ja</language>'+''.join(f'<item><title>{e(TT[a[0]][0])}</title><link>{BASE}articles/{a[0]}/</link><guid>{BASE}articles/{a[0]}/</guid><description>{e(a[4])}</description></item>' for a in A)+'</channel></rss>')
    open(O+'404.html','w').write(f'<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">{EARLY}<title>ページが見つかりません｜よふかし図鑑</title><link rel="stylesheet" href="{BASE}style.css"></head><body><section class="band"><div class="in"><h2>このページは、まだ白紙です</h2><p class="lead">住所が変わったか、最初からなかったページです。</p><a class="btn" href="{BASE}">表紙へ戻る</a></div></section></body></html>')
    open(O+'robots.txt','w').write(f'User-agent: *\nAllow: /\nDisallow: /_source/\nSitemap: {BASE}sitemap.xml\n')
print('ok',len(H),len(urls),os.listdir(R+'/out/artifact/img'))
