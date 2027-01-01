#!/usr/bin/env python3
"""よふかし図鑑の公式サイト「よふかし図書館」の組み立て。content/*.txt と src/data.py から、
  out/artifact/  … 1枚のページ（#名前 で切り替え）
  out/pages/     … 普通のサイト（記事ごとに1ページ。GitHub Pages などにそのまま置ける）
使い方: python3 src/build.py [公開URL]"""
import re,os,sys,json,html,shutil,hashlib
from urllib.parse import quote
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,R+'/src')
from data import *
BASE=f'https://{DOMAIN}/' if DOMAIN else sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else ''   # 独自ドメインがあれば、いつもそちらを使う
META=json.load(open(R+'/src/meta.json'));e=html.escape
def svg(c):
    s=open(f'{R}/src/icons/{c}.svg').read();s=re.sub(r'<\?xml.*?\?>','',s)
    s=re.sub(r'\s(id|xmlns:\w+)="[^"]*"','',s);s=re.sub(r'#000000|#000\b|black','currentColor',s)
    s=re.sub(r'>\s+<','><',s);return s.replace('<svg','<svg aria-hidden="true"',1).strip()
def sp(c):return '　'.join(f'<span>{e(x)}</span>' for x in c.split('　'))
def jd(d):y,m,x=d.split('-');return f'{y}年{int(m)}月{int(x)}日'
LIC={'CC BY 3.0':'by/3.0','CC BY 2.0':'by/2.0','CC BY 2.5':'by/2.5','CC BY-SA 2.5':'by-sa/2.5','CC BY-SA 3.0 igo':'by-sa/3.0/igo','CC BY-SA 4.0':'by-sa/4.0','CC BY-SA 3.0':'by-sa/3.0','CC BY-SA 2.0':'by-sa/2.0','CC BY 4.0':'by/4.0'}
def credit(k):
    m=META[k];a=re.sub(r'AnonymousUnknown author|Unknown authorUnknown author','作者不明',m['artist']);l=m['license']
    lt='パブリックドメイン' if 'ublic' in l else l
    if l=='CC0':lt='<a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>'
    if l=='FAL':lt='<a href="https://artlibre.org/licence/lal/en/">Free Art License</a>'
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
def B(k):
    m=META.get(k,{})
    return f' style="--b:{m.get("b",LUM.get(k,.7))}"'+(f' width="{m["w"]}" height="{m["h"]}"' if 'file' in m else '')
def PATH(k):return 'articles/'+k+'/' if k in SL else 'category/'+k+'/' if k in CN else k+'/' if k else ''
def lead(a):                            # 一覧の図版は、記事の先頭の画像と同じにする
    m=re.search(r'^!\[([^|]+)\|',open(f'{R}/matome/{a[0]}.txt').read().split('\n## ')[0],re.M);return a[:3]+(m[1],)+a[4:] if m else a
A=[lead(a) for a in A]
_O={k:i for i,k in enumerate(OSUSUME)}
def rank(a):return _O.get(a[0],len(_O)+[x[0] for x in A].index(a[0]))   # おすすめ順。OSUSUME に無い記事は、そのあとに新しい順
if set(_O)-{a[0] for a in A}:sys.exit(f'OSUSUME に無い記事がある: {set(_O)-{a[0] for a in A}}')
class Site:
    def __init__(s,spa):s.spa=spa
    def L(s,k=''):                      # ページへのリンク
        if s.spa:return '#'+(k or 'home')
        return s.r+PATH(k) or './'
    def I(s,n):                         # fileがある画像は Wikimedia Commons から直接表示する（住所はファイル名から決まる）
        m=META.get(n,{})
        if 'file' in m:
            f=m['file'].replace(' ','_');h=hashlib.md5(f.encode()).hexdigest();q=quote(f);a=f'{h[0]}/{h[:2]}/{q}'
            t='thumbnail.'+f.rsplit('.',1)[1] if len(f.encode())>160 else q   # 長すぎる名前は、Commons側で thumbnail に縮められる
            if f.endswith('.svg'):t+='.png'   # 図（SVG）は、Commons側でPNGに直した物を出す
            return f'https://thumb.wikimedia.org/wikipedia/commons/thumb/{a}/960px-{t}' if m['w']==960 else f'https://upload.wikimedia.org/wikipedia/commons/{a}'
        if not os.path.exists(f'{R}/src/img/{n}.jpg'):sys.exit(f'画像が無い: {n}')
        return f'{s.r}img/{n}.jpg'
    def TH(s,k,w=250):                  # 小さく出す場所では、小さい絵を読みこむ（Commonsで作れる幅は 250・330・500・960）
        m=META.get(k,{})
        if 'file' not in m or m['w']<=w:return s.I(k)
        u=s.I(k)
        if '/960px-' in u:return u.replace('/960px-',f'/{w}px-')
        return u.replace('/commons/','/commons/thumb/').replace('upload.wikimedia','thumb.wikimedia')+f'/{w}px-'+u.rsplit('/',1)[1]
    def fig(s,k,cap,lazy=True):
        return f'<figure><img src="{s.I(k)}"{B(k)} alt="{e(cap)}"{" loading=lazy" if lazy else " fetchpriority=high"}><figcaption>{e(cap)}<br>画像：{credit(k)}</figcaption></figure>'
    def long(s,a):                      # くわしい記録（content/ の長文）。(本文, 資料) を返す
        slug=a[0];T=open(f'{R}/content/{slug}.txt').read();P=slug+'-'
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
        cut=next(n for n,b in enumerate(body) if '>参考資料<' in b or '<span>参考資料</span>' in b)
        return ''.join(body[:cut]),body[cut:]
    def article(s,a):                   # まとめ（matome/）。長文があれば下に折りたたむ
        slug,cat,sub,pl,desc,date=a;P=slug+'-';T=open(f'{R}/matome/{slug}.txt').read();L=T.strip().split('\n');t=L[0][2:]
        nt=re.findall(r'^＊(.+?)｜',T,re.M);NI={q:f'{P}n{z+1}' for z,q in enumerate(nt)}   # 注釈：＊用語｜説明｜画像(任意)。本文の [[用語]] か [[表示|用語]] から開く
        def tm(m):
            a,_,c=m[1].partition('|');c=c or a
            if c not in NI:sys.exit(f'{slug}: 注釈の無い用語 {c}')
            used.add(c);return f'<a class="tm" href="#{NI[c]}" data-n>{a}</a>'
        used=set()
        def il(x):
            x=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',e(x,False));x=re.sub(r'\[\[(.+?)\]\]',tm,x)
            return re.sub(r'\[(\d+)\]',lambda m:f'<sup><a href="#{P}s{m[1]}" data-j aria-label="資料{m[1]}">[{m[1]}]</a></sup>',x)
        pts=[x[1:] for x in L if x.startswith('・')];b=[];src=[];s.ch=[];i=1;insrc=False;seen=set();ld=[]
        while i<len(L):
            x=L[i].rstrip();i+=1
            if not x or x.startswith('・') or i==2:continue
            if x=='## 参考資料':insrc=True;continue
            if insrc:
                m=re.match(r'(\d+)\. \[(.+)\]\((\S+)\)(（.*)$',x) or sys.exit(f'{slug}: 資料の行が読めない {x}')
                src.append(f'<li id="{P}s{m[1]}"><a href="{e(m[3])}">{e(m[2])}</a>{e(m[4])}</li>');continue
            if x[0]=='＊':
                g=[x]
                while i<len(L) and L[i].startswith('＊'):g.append(L[i].rstrip());i+=1
                g=[q[1:].split('｜') for q in g]
                tb=''.join(f'<button type="button" role="tab" id="{NI[q[0]]}t" aria-controls="{NI[q[0]]}" aria-selected="{"false" if z else "true"}"{" tabindex=-1" if z else ""}>{e(q[0])}</button>' for z,q in enumerate(g))
                pn=''.join(f'<div class="np{"" if z else " on"}" role="tabpanel" id="{NI[q[0]]}" aria-labelledby="{NI[q[0]]}t"><b>{e(q[0])}</b><p>{il(q[1])}</p>{s.fig(q[2],q[0]) if len(q)>2 else ""}</div>' for z,q in enumerate(g))
                b.append(f'<details class="nb"><summary><b>注釈</b><span>{"・".join(e(q[0]) for q in g)}</span></summary><div><div class="nt2" role="tablist" aria-label="注釈">{tb}</div>{pn}<button type="button" class="bk" hidden>読んでいた所へ戻る</button></div></details>');continue
            if x[0]=='◎':                # 結論：◎判定｜確からしさ｜理由
                v,c,w=x[1:].split('｜');n=['低い','中くらい','高い','とても高い'].index(c)+1;k=f'{P}kt';s.ch.append((k,'結論'))
                b.append(f'<div class="kt" id="{k}"><b>よふかし図書館の結論</b><p class="kv">{e(v)}</p><p class="ks">確からしさ：{c}<i aria-hidden="true">{"●"*n}{"○"*(4-n)}</i></p><p>{il(w)}</p></div>');continue
            if x.startswith('## '):
                n=x[3:];k=f'{P}m{len(s.ch)+1}';s.ch.append((k,n));b.append(f'<h2 id="{k}">{e(n)}</h2>');continue
            if x.startswith('!['):          # 最初の「## 」より前の画像は、題名のすぐ下に大きく出す（その題材を代表する1枚。必ず付ける）
                k,c=x[2:-1].split('|');n=not any(q.startswith('<h2') for q in b);seen.add(k);(ld if n else b).append(s.fig(k,c,not n));continue
            if x.startswith('> '):
                m=re.match(r'> (.+?)（([^（）]+)）((?:\[\d+\])*)$',x) or sys.exit(f'{slug}: 引用の行が読めない {x}')
                b.append(f'<blockquote class="q">{e(m[1])}<small>{e(m[2])}{il(m[3])}</small></blockquote>');continue
            if x.startswith('### '):b.append(f'<h3 class="h3">{e(x[4:])}</h3>');continue
            if x.startswith('⇒'):b.append(f'<div class="tu"><b>つまり</b><p>{il(x[1:].strip())}</p></div>');continue
            if x.startswith('時｜'):          # 年表：時｜いつ｜何が起きたか
                g=[x]
                while i<len(L) and L[i].startswith('時｜'):g.append(L[i].rstrip());i+=1
                b.append('<ol class="tl">'+''.join(f'<li><b>{e(q.split("｜")[1])}</b><span>{il(q.split("｜",2)[2])}</span></li>' for q in g)+'</ol>');continue
            if x.startswith('動画｜'):        # ほかの団体の公式映像：動画｜YouTubeのID か dvids:番号｜題｜出した所｜言葉・長さ・年｜解説
                q=x.split('｜');assert len(q)==6,f'{slug}: 動画の行の形 {x[:40]}';b.append(s.mv(*q[1:5],il(q[5])));continue
            if x.startswith('問｜'):          # よくある疑問：問｜… の次の行に 答｜…
                if not L[i].startswith('答｜'):sys.exit(f'{slug}: 問の次に答がない {x}')
                b.append(f'<div class="qa"><p class="qq0">{il(x[2:])}</p><p>{il(L[i][2:].rstrip())}</p></div>');i+=1;continue
            if x.startswith('|') or x.startswith('- '):
                g=[x];h=x[0]
                while i<len(L) and L[i].startswith(h):g.append(L[i]);i+=1
                if h=='-':b.append('<ul>'+''.join(f'<li>{il(q[2:])}</li>' for q in g)+'</ul>')
                else:
                    r=[[il(c.strip()) for c in q[1:-1].split('|')] for q in g if not re.match(r'^\|[-|\s]+$',q)]
                    b.append('<div class="scroll"><table><thead><tr>'+''.join(f'<th>{c}</th>' for c in r[0])+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{c}</td>' for c in q)+'</tr>' for q in r[1:])+'</tbody></table></div>')
                continue
            b.append(f'<p>{il(x)}</p>')
        lg='';sr=''
        if os.path.exists(f'{R}/content/{slug}.txt'):
            lt,ls=s.long(a);k=f'{P}more';s.ch.append((k,'もっとくわしい記録'))
            lg=f'<details class="more" id="{k}"><summary>もっとくわしい記録を読む<small>時系列の長い記事。約{round(len(re.sub("<[^>]+>","",lt))/600)}分</small></summary><div>{lt}</div></details>';src=ls[1:]+src
        if [int(re.match(r'<li id="\S+-s(\d+)"',q)[1]) for q in src]!=list(range(1,len(src)+1)):sys.exit(f'{slug}: 資料の番号が続いていない')
        if max(map(int,re.findall(r'\[(\d+)\]',T)),default=0)>len(src):sys.exit(f'{slug}: 無い資料番号を使っている')
        if set(nt)-used:print('本文から開けない注釈',slug,set(nt)-used)
        if '◎' not in T:sys.exit(f'{slug}: 結論（◎）が無い')
        if len(ld)!=1:sys.exit(f'{slug}: 先頭の画像（要点と最初の「## 」の間に1枚）が無い')
        if len(seen)<6:print('画像が少ない（6枚より下）',slug,len(seen))
        mi=max(1,round(len(T.split('## 参考資料')[0])/500))
        kz=''
        if slug in KQ:
            k=f'{P}quiz';kz=f'<section class="kz"><h2 id="{k}">ミミの3問クイズ</h2><div class="kq" data-q="{e(json.dumps(KQ[slug],ensure_ascii=False))}" data-i="{s.I("kao_mimi")}|{s.I("kao_kota")}"></div></section>'
            z=[n for n,q in enumerate(s.ch) if q[1]=='もっとくわしい記録'];s.ch.insert(z[0] if z else len(s.ch),(k,'ミミの3問クイズ'))
        k=f'{P}src';s.ch.append((k,'参考資料'));sr=f'<h2 id="{k}">参考資料</h2><ol class="src">{"".join(src)}</ol>'
        hr=HERO.get(slug);H=s.fig(hr[0],hr[1],False) if hr and hr[0] not in seen else ''
        o=([q for q in A if q[1]==cat and q[0]!=slug]+[q for q in A if q[1]!=cat])[:4]
        up=f'　{jd(UPDATED[slug])}更新' if slug in UPDATED else ''
        pt='<div class="pts"><b>ざっくり言うと</b><ul>'+''.join(f'<li>{e(q)}</li>' for q in pts)+f'</ul><a href="#{P}kt" data-j>先に結論を読む</a></div>'
        return f'<article class="art"><header class="ah"><div class="in"><a class="chip" href="{s.L(cat)}">{CN[cat]}</a><h1>{e(t)}</h1><p class="ds">{e(L[1])}</p><p class="m">{jd(date)}公開{up}　約{mi}分</p><div class="sh" hidden><button type="button" class="at" aria-pressed="false">あとで読む</button><span aria-live="polite"></span></div><div class="tz" hidden></div></div></header><div class="ab">{ld[0]}{s.video(slug)}{pt}{H}{s.ads(b,slug)}{kz}{lg}{sr}<h2>次に読む</h2><div class="rows">{"".join(s.row(q) for q in o)}</div>{s.sns()}</div></article>'
    def ads(s,b,slug):                  # 広告の枠。本文の中ほどに1つだけ。data.py の ADS が空のあいだと、NOAD の記事には出さない
        if not ADS or slug in NOAD:return ''.join(b)
        h=[i for i,x in enumerate(b) if x.startswith('<h2')];n=h[len(h)//2]
        return ''.join(b[:n])+f'<aside class="ad"><small>広告</small><ins class="adsbygoogle" style="display:block" data-ad-client="{ADS[0]}" data-ad-slot="{ADS[1]}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({{}})</script></aside>'+''.join(b[n:])
    def mv(s,v,t,c,l,x):                # 押すまで再生の窓は読みこまない（軽くするため）。JavaScriptなしでは元のページへのリンクになる
        if v.startswith('dvids:'):n=v[6:];h=f'https://www.dvidshub.net/video/{n}';g=DVTH[n];m=f'https://www.dvidshub.net/video/embed/{n}'
        else:assert re.fullmatch(r'[\w-]{11}',v),v;h=f'https://www.youtube.com/watch?v={v}';g=f'https://i.ytimg.com/vi/{v}/hqdefault.jpg';m=f'https://www.youtube-nocookie.com/embed/{v}?autoplay=1&playsinline=1&rel=0'
        return f'<figure class="mv"><a class="mp" href="{h}" data-m="{e(m)}" data-t="{e(t)}" aria-label="映像「{e(t)}」を再生する"><img src="{g}" alt="" width="480" height="270" loading="lazy"><i aria-hidden="true"></i></a><figcaption><b>映像　{e(t)}</b><span>{x}</span><small>{e(l)}<br>出した所：<a href="{h}">{e(c)}</a></small></figcaption></figure>'
    def video(s,slug):                  # 自動再生にすると再生数に入らないので、普通の埋め込みのまま使う
        if slug in VIDEO:
            v,n=VIDEO[slug]
            return f'<div class="vid"><iframe src="https://www.youtube.com/embed/{v}" title="{e(n)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe><a href="https://www.youtube.com/watch?v={v}">この動画をYouTubeで見る</a></div>'
        return f'<p class="soon">この題材の動画は準備中です。公開したら、ここで見られるようになります。<a href="{YT}">YouTubeチャンネル</a></p>' if slug in [q[2] for q in VID] else ''
    def sns(s):
        return f'<div class="sns"><p>新しい動画と記事は、こちらから。</p><a href="{YT}?sub_confirmation=1">{IC["play"]}YouTubeで登録する</a>'+(f'<a href="{X}">{IC["x"]}Xをフォローする</a>' if X else '')+s.ask()+'</div>'
    def plate(s,a,big=False):
        if a[3] not in META:return svg(a[3])
        k=a[3];m=META[k];ss=f' srcset="{s.TH(k,330)} 330w, {s.TH(k,500)} 500w, {s.I(k)} {m["w"]}w" sizes="(max-width:760px) calc(100vw - 36px), 360px"' if big and 'file' in m and m['w']>500 else ''
        return f'<img src="{s.TH(k,500 if big else 250)}"{ss}{B(k)} alt="" loading="lazy">'
    def row(s,a,ds=False):return f'<a class="row" href="{s.L(a[0])}"><span class="pl">{s.plate(a)}</span><span><b>{e(TT[a[0]])}</b>{f"<i>{e(a[4])}</i>" if ds else ""}<small>{CN[a[1]]}　{jd(a[5])}{"　動画あり" if a[0] in VIDEO else ""}</small></span></a>'
    def card(s,a):
        return f'<a class="card" href="{s.L(a[0])}"><span class="pl">{s.plate(a,True)}</span><h3>{e(TT[a[0]])}</h3><p>{e(a[4])}</p><small>{CN[a[1]]}　{jd(a[5])}</small></a>'
    def li(s,x):return ''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span></li>' for a,b in x)
    def vids(s):return ''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span>'+(f'<a href="{s.L(k)}">{"動画と記事を見る" if k in VIDEO else "先に記事を読む"}</a>' if k else '<i>記事は準備中</i>')+'</li>' for a,b,k in VID)
    def cats(s,no=''):return '<div class="cats">'+''.join(f'<a href="{s.L(k)}">{svg(ic)}<b>{n}</b></a>' for k,n,d,ic in CATS if k!=no)+(f'<a href="{s.L("articles")}">{IC["book"]}<b>すべての記事</b></a>' if no!='articles' else '')+'</div>'
    def movie(s):                       # 公開動画が1本でもあれば、チャンネルの新着が自動で並ぶ再生窓を出す
        pl=f'<div class="vid"><iframe src="https://www.youtube.com/embed/videoseries?list=UU{CHANNEL[2:]}" title="よふかし図鑑の新しい動画" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>' if VIDEO else '<p class="lead">最初の動画を準備しています。公開すると、ここで見られるようになります。</p>'
        return pl+s.sns()
    def home(s):                        # 表紙は「種類」「おすすめ」「新しい記事」だけ。ほかのページへは左上のメニューから
        n=A[:];n.sort(key=lambda a:a[5],reverse=True);o=sorted(A,key=rank)[:3]
        return f'''<section class="hero"><div class="in"><div><h1>よふかし<br>図書館</h1><p class="of">YouTubeチャンネル「よふかし図鑑」の公式サイト</p><p>気になる噂や事件を、記録と写真で最後まで調べて、答えを出すまとめサイトです。</p></div><figure><img src="{s.I('hero')}"{B('hero')} alt="空の端から顔を出し、その向こうの仕組みをのぞく旅人の版画" width="1280" height="1072"></figure></div></section>
<section class="sec" id="shiori" hidden><div class="in"><h2>しおり</h2><ol class="si"></ol></div></section>
<section class="sec"><div class="in"><h2>種類からえらぶ</h2>{s.cats()}</div></section>
<section class="sec"><div class="in"><h2>はじめての人におすすめ</h2><div class="shelf">{''.join(s.card(a) for a in o)}</div><a class="btn" href="{s.L('articles')}{'' if s.spa else '?jun=osusume'}">おすすめ順で見る</a></div></section>
<section class="sec"><div class="in"><h2>新しい記事</h2>{s.ls(n[:6],False)}<a class="btn" href="{s.L('articles')}">すべての記事を見る</a></div></section>'''+(f'''<section class="sec"><div class="in"><h2>動画で見る</h2>{s.movie()}</div></section>''' if VIDEO else f'<section class="sec"><div class="in">{s.sns()}</div></section>')
    def ls(s,x,sort=True):              # 記事の一覧。sort=True なら、投稿順・人気順・おすすめ順を選べる
        x=sorted(x,key=lambda a:a[5],reverse=True)
        b='<div class="jun" role="group" aria-label="並べかえ">'+''.join(f'<button type="button" data-jun="{k}" aria-pressed="{"true" if k=="new" else "false"}">{t}</button>' for k,t in(('new','投稿順'),('ninki','人気順'),('osusume','おすすめ順')))+'</div><p class="jn" aria-live="polite">新しく載せた順です。</p>' if sort and len(x)>1 else ''
        return f'<div class="lw">{b}<ol class="ls{"" if sort else " two"}">'+''.join(f'<li data-k="{a[0]}" data-n="{z}" data-o="{rank(a)}">{s.row(a,True)}</li>' for z,a in enumerate(x))+'</ol></div>'
    def ask(s):                         # 依頼ページへの道。受け取り口（IRAI）ができるまでは出さない
        return f'<a href="{s.L("request")}">{IC["mail"]}題材を依頼する</a>' if IRAI else ''
    def business(s):
        f=lambda n,t,h,el:f'<label class="fl" for="rq-{n}"><b>{t}</b><small>{h}</small></label>{el}'
        return f'''<section class="sec"><div class="in txt rq"><h1>企業・団体の方へ</h1><p class="lead">スポンサー、広告、商品の紹介、共同企画、取材など、お仕事の相談窓口です。</p>
<h2>お受けできること</h2><ul><li>動画やサイトでの、スポンサー名や商品の紹介</li><li>展示、書籍、映画、ゲーム、旅行など、番組の題材に近いものの紹介</li><li>資料の提供、取材、共同企画</li></ul>
<h2>お約束いただきたいこと</h2><ul><li>広告や提供であることを、見る人に分かる形で必ず表示します。表示しない依頼は受けられません。</li><li>調べた内容や結論を、依頼に合わせて変えることはしません。</li><li>違法な賭け、必ずもうかるとうたう投資や副業、情報商材、アダルト、効果を保証する健康食品、霊感商法の宣伝は受けていません。</li></ul>
<h2>相談を送る</h2><form id="rq" novalidate>{f('company','会社・団体の名前','必須','<input id="rq-company" name="company" maxlength="60" autocomplete="organization">')}
{f('person','担当の方の名前','なくてもかまいません','<input id="rq-person" name="person" maxlength="40" autocomplete="name">')}
{f('mail','返信先のメールアドレス','必須','<input id="rq-mail" name="mail" type="email" inputmode="email" maxlength="120" autocomplete="email">')}
{f('menu','相談の種類','近いものを選んでください','<select id="rq-menu" name="menu"><option>スポンサー・広告</option><option>商品やサービスの紹介</option><option>共同企画・出演</option><option>取材・資料の提供</option><option>そのほか</option></select>')}
{f('body','相談の内容','必須。希望の時期や予算の目安があれば書いてください。1500文字まで','<textarea id="rq-body" name="body" maxlength="1500" rows="7"></textarea>')}
{f('url','会社や商品のページ','なくてもかまいません','<input id="rq-url" name="url" type="url" inputmode="url" maxlength="300" placeholder="https://">')}
<p class="hp" aria-hidden="true"><label>空のままにしてください<input name="hp" tabindex="-1" autocomplete="off"></label></p>
<div class="ms" id="rq-ms" role="alert" tabindex="-1" hidden></div>
<button class="go" type="submit">確認して送る</button></form>
<p>内容を確かめて、お受けできそうなものにメールで返信します。すべてに返信できるとは限りません。</p>
<h2>送った内容の扱い</h2><p>内容は公開しません。連絡と検討のためだけに使います。Cloudflareのサービスで受け取り、AIが相談の種類を分けます。そのとき、担当の方の名前とメールアドレスの欄はAIに渡しません。進んでいる仕事のほかは、最長1年で消します。視聴者の方の題材の依頼は、<a href="{s.L('request')}">こちらのページ</a>へお願いします。</p></div></section><script>{RQJS.replace('/irai"','/anken"').replace('"MODE"','"biz"')}</script>'''
    def request(s):
        def f(n,t,h,el):return f'<label class="fl" for="rq-{n}"><b>{t}</b><small>{h}</small></label>{el}'
        return f'''<section class="sec"><div class="in txt rq"><h1>題材の依頼</h1><p class="lead">「この話を動画で調べてほしい」という題材を送るページです。都市伝説、陰謀論、ホラー、アングラ、宇宙、深海、歴史や神話なら何でもどうぞ。</p>
<ul class="rl"><li>送った内容は公開されません。館長（運営者）に直接届きます。読むのは館長と、選ぶのを手伝うAIだけです。</li><li>すべての題材を動画にできるわけではありません。返事もしていません。</li><li>本名、住所、電話番号、学校名など、自分やほかの人の個人情報は書かないでください。</li></ul>
<form id="rq" novalidate>{f('title','題材名','必須。60文字まで。例：八尺様','<input id="rq-title" name="title" maxlength="60" autocomplete="off" required>')}
{f('body','おおよその概要','必須。15〜600文字。どんな話なのか、知っていることを書いてください。例：背がとても高い女の人が出てくる、ネットで広まった怪談です','<textarea id="rq-body" name="body" maxlength="600" rows="5" required></textarea>')}
{f('want','どういった事を動画にしてほしいか','必須。10〜400文字。例：元の話がいつどこに書かれたのか、似た言い伝えがあるのかを調べてほしい','<textarea id="rq-want" name="want" maxlength="400" rows="4" required></textarea>')}
{f('url','参考になるページ','なくてもかまいません。違法なサイトの住所は書かないでください','<input id="rq-url" name="url" type="url" inputmode="url" maxlength="300" autocomplete="off" placeholder="https://">')}
{f('name','依頼者ネーム','必須。20文字まで。動画で紹介することがあります。本名、下品な名前、ほかの人が不快になる名前、漫画・アニメ・ゲームなどのキャラクターや有名人の名前は使えません','<input id="rq-name" name="name" maxlength="20" autocomplete="off">')}
<label class="ck"><input type="checkbox" id="rq-anon" name="anon" value="1">匿名希望にする（名前を出しません）</label>
<p class="hp" aria-hidden="true"><label>空のままにしてください<input name="hp" tabindex="-1" autocomplete="off"></label></p>
<div class="ms" id="rq-ms" role="alert" tabindex="-1" hidden></div>
<button class="go" type="submit">確認して送る</button><p class="nt">押すと、AIが内容を先に確かめます。情報が足りないときや、法律に触れるおそれがあるときは、送る前にお知らせします。</p></form>
<h2>受け取れないもの</h2><ul><li>情報が少なすぎて、どんな話か、何を知りたいのかが分からないもの</li><li>荒らしや悪ふざけ</li><li>犯罪のやり方、違法なサイトへの入り方や住所</li><li>一般の人を特定する、さらす、犯人扱いする内容</li><li>人をおどす内容、差別をあおる内容、性的な内容</li></ul><p>事件や犯罪の歴史、詐欺の手口、闇サイトの実態を「知りたい」「確かめてほしい」という依頼は、受け取れます。</p>
<p>AIの判定は目安で、法律の専門家の判断ではありません。まちがって止められたと思ったら、言い方を変えて送ってみてください。</p>
<h2>送った内容の扱い</h2><p>Cloudflareという会社のサービスで受け取り、AIの確認もその中で行います。止められた内容は保存しません。受け取った内容は、最長1年で消します。いたずらを防ぐため、送った回数を数える符号を作りますが、IPアドレスそのものは記録しません。</p></div></section><script>{RQJS}</script>'''
    def facts(s,x):return ''.join(f'<div class="fact"><h3>「{e(a)}」</h3><p>{e(b)} <a href="{s.L(k)}">記事を読む</a></p><span class="st {o}">{c}</span></div>' for a,b,c,o,k in x)
    def pages(s):
        yield '','よふかし図書館｜都市伝説・陰謀論・ホラー・宇宙と深海の最新まとめ',DESC,s.home()
        def pg(k,h,d,x):return f'<section class="sec pg"><div class="in"><h1>{h}</h1><p class="lead">{d}</p>{s.ls(x)}</div></section><section class="sec"><div class="in"><h2>ほかの種類</h2>{s.cats(k)}</div></section>'
        yield 'articles','記事の一覧｜よふかし図書館','よふかし図書館の記事の一覧です。投稿順、人気順、おすすめ順で並べかえられます。',pg('articles','すべての記事',f'全部で{len(A)}本あります。',A)
        for k,n,d,ic in CATS:
            x=[a for a in A if a[1]==k];yield k,f'{n}の記事｜よふかし図書館',f'{n}の記事の一覧。{d}。',pg(k,n,f'{d}。',x)
        yield 'facts','噂と記録の早見表｜よふかし図書館','よく聞く噂と、記録から言えることを並べた早見表です。',f'<section class="sec"><div class="in"><h1>噂と記録の早見表</h1><p class="lead">よく聞く噂と、記録から言えることを並べました。短くまとめているので、根拠と出典は各記事で確かめてください。</p>{s.facts(F)}</div></section>'
        yield 'next','動画と予定｜よふかし図書館','YouTubeチャンネル「よふかし図鑑」の動画と、これから取り上げる題材です。',f'<section class="sec"><div class="in"><h1>動画と予定</h1>{s.movie()}</div></section><section class="sec"><div class="in"><h2>動画の予定</h2><p class="lead">最初に公開する7本の題材です。</p><ul class="toc">{s.vids()}</ul></div></section><section class="sec"><div class="in"><h2>次に調べたい題材</h2><p class="lead">これから調べて、記事にする題材です。</p><ul class="toc">{s.li(FUT)}</ul></div></section><section class="sec"><div class="in"><h2>もっとディープな題材</h2><p class="lead">動画には載せにくい、細かい話や暗い話です。</p><ul class="toc">{s.li(DEEP)}</ul></div></section>'
        if IRAI:yield 'request','題材の依頼｜よふかし図書館','動画で取り上げてほしい話を送るページです。送った内容は公開されません。',s.request()
        if IRAI:yield 'business','企業・団体の方へ｜よふかし図書館','YouTubeチャンネル「よふかし図鑑」と公式サイト「よふかし図書館」の、スポンサー、広告、共同企画などの相談窓口です。',s.business()
        yield 'about','この図書館について｜よふかし図書館','よふかし図書館の調べ方、訂正の方針、プライバシーについて。',f'''<section class="sec"><div class="in txt"><h1>この図書館について</h1><p>よふかし図書館は、YouTubeチャンネル「<a href="{YT}">よふかし図鑑</a>」の公式サイトで、眠れない夜に読むまとめサイトです。都市伝説、陰謀論、ホラー、アングラ、宇宙と深海の最新情報を、出典つきで短くまとめています。同じ題材を<a href="{YT}">YouTubeの動画</a>でも取り上げます。</p>
<h2>調べ方</h2><p>話の元になった記録を探します。公文書、論文、当時の新聞、所蔵する博物館の資料を優先し、使ったものは文の終わりに番号で示しています。</p><p>記録に書かれている事実と、私たちの考察は分けて書きます。考察のあとには必ず結論を出し、どれくらい確かだと考えているかを4段階で示します。新しい記録が見つかれば、結論も直します。ニュースのまとめは、公開した日の時点の内容です。</p><p>点線の付いた言葉を押すと、注釈が開きます。</p>
<h2>案内役</h2><p>「もっとくわしい記録」の中に出てくるのは、解説するふくろうのミミと、質問する黒猫のコタです。二人の会話は本文のまとめなので、読み飛ばしても内容は変わりません。</p><div class="ann"><div><img src="{s.r}img/ch_mimi.jpg" width="308" height="600" alt="フクロウのミミの人の姿。銀色の短い髪、羽の模様のマント、緑の本" loading="lazy"><p><b>解説役のミミ</b>「その噂、最初に言ったのは誰？」よふかし図書館の司書をしている、フクロウのお姉さん。古い本と古いテレビが好き。涼しい顔で噂の出どころをたどり、最後に「本当」か「ウソ」のハンコを押す。危なっかしいコタに、よく守りのおまじないをかけている。本人は「気休めよ」と言う。</p></div><div class="k"><img src="{s.r}img/ch_kota.jpg" width="308" height="600" alt="黒猫のコタの人の姿。猫の耳、黄色のコート、赤いマフラー、懐中電灯" loading="lazy"><p><b>聞き役のコタ</b>「ちょっと待って、ボクも見たい！」気になるものを見つけると、しっぽが「？」になる黒猫の少女。懐中電灯はいつも持っている。替えの電池はよく忘れる。</p></div></div><p>ページの中にも、ドット絵のミミとコタがいます。さわると別の場所へ移ります。ミミを長押しするとミニゲーム、コタを長押しすると赤い点の遊びが始まります。左上のメニューからもミニゲームを開けます。「コタと遊ぼう」の部屋のテレビは、長押しで電源が入り、さわるとチャンネルが変わります。1チャンネルでは、YouTubeの動画の画像と動画を読みこみます。気になるときは「あかり」の中の「休ませる」で消せます。</p><p>ミニゲーム「コタと遊ぼう」の窓の外は、東京の時刻と、その日の天気予報に合わせて変わります。天気は、気象庁ホームページの天気予報を1日1回読みこみ、加工して使っています。部屋に飾ってある絵や品物は、どれもこのサイトのために描いた架空のものです。</p>
<h2>AIの利用</h2><p>記事の下調べと執筆、サイトの管理には、AI（Anthropic社のClaude）を使っています。間違いが起こりうることを前提に、出典を開いて確かめられる形で載せています。</p>
<h2>画像</h2><p>写真と図版は、パブリックドメインか、クリエイティブ・コモンズなどの条件で自由に使える画像です。一部はWikimedia Commonsから直接表示しています。作者と利用条件は、画像の下に書いています。大きさや色を変えたものがあります。表紙の版画は「フラマリオン版画」（パブリックドメイン、色を加工）です。線画のアイコンは<a href="https://openmoji.org/">OpenMoji</a>（<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>、色を変更）です。</p><p>一覧の図版：{'／'.join(credit(a[3]) for a in A if a[3] in META)}</p>
<h2>記事の中の映像</h2><p>「映像」と書いた動画は、研究機関、博物館、役所、報道機関などが公開している物を、YouTubeなどの公式の埋めこみ機能で表示しています。動画の権利は、それぞれの公開元にあります。公開元が消すと、見られなくなります。よふかし図鑑の動画ではなく、公開元が当サイトの内容を認めたという意味でもありません。</p>
<h2>読む方へのお願い</h2><p>記事には、実際に亡くなった方や、そのご家族がいる出来事が出てきます。登場する人や関係者への誹謗中傷はおやめください。</p>
<h2>訂正</h2><p>誤りが見つかったときは、記事を直し、改訂した日を記します。間違いのご指摘や調べてほしい話は、{f'<a href="{s.L("request")}">題材の依頼</a>のページか、' if IRAI else ''}<a href="{YT}">YouTubeチャンネル</a>の動画のコメント欄へお寄せください。</p>
<h2 id="{'about-' if s.spa else ''}privacy">プライバシー</h2><p>'''+('記事の途中に、Google AdSenseの広告を載せています。Googleなどの広告配信事業者がクッキーを使い、ほかのサイトを見た記録などに合わせた広告を出すことがあります。<a href="https://adssettings.google.com/">Googleの広告設定</a>で止められます。くわしくは<a href="https://policies.google.com/technologies/ads?hl=ja">Googleの説明</a>をご覧ください。会員登録はありません。' if ADS else 'このサイト自体には、広告と会員登録はありません。')+('入力する所は「題材の依頼」と「企業・団体の方へ」のページだけです。' if IRAI else '入力フォームもありません。')+('一覧の「人気順」のために、記事が読まれた回数を数えています。記事を10秒以上開くと、その記事の回数が1つ増えます。だれが読んだかは記録しません。同じ人を何度も数えないように、その日に数えた記事の名前をお使いの端末の中に、1日だけ使える符号を受け取り口（Cloudflare）に置きます。IPアドレスそのものは記録しません。' if IRAI else '')+f'''「あかり」で選んだ設定、しおり（読んでいた場所と「あとで読む」の記事）、ミニゲームの最高記録は、お使いの端末の中にだけ保存されます。サイトを置いているGitHub（GitHub Pages）と、文字の書体を配信するGoogle Fonts、一部の写真を配信するWikimedia Commonsには、表示のためにIPアドレスなどの通信情報が送られます。YouTubeの動画を載せたページでは、YouTube（Google）にも通信情報が送られ、クッキーが使われることがあります。アメリカ軍の公式配信（DVIDS）の映像を載せたページでは、その配信元にも送られます。</p>'''+(f'<p><a href="{s.L("request")}">題材の依頼</a>から送られた内容は、Cloudflareのサービスで受け取り、確認します。くわしくはそのページに書いています。</p>' if IRAI else '')+f'''</div></section>'''
        for a in A:yield a[0],TT[a[0]]+'｜よふかし図書館',a[4],s.article(a)
    def top(s,cur='',ch=None):          # 左上の三本線＝全ページへのメニュー。ch=記事の章（目次）。スマホでは右下にも同じボタンを出す
        def a(k,t,ic='',n=''):return f'<a href="{s.L(k)}"{" aria-current=page" if k==cur else ""}>{ic}<span>{t}</span>{f"<small>{n}</small>" if n else ""}</a>'
        g=lambda t,x:f'<p>{t}</p>'+x
        m=a('','表紙',IC['home'])+g('記事を読む',a('articles','すべての記事',IC['book'],len(A))+''.join(a(k,n,svg(ic),sum(x[1]==k for x in A)) for k,n,d,ic in CATS))\
         +g('調べる・見る',a('facts','噂と記録の早見表',IC['list'])+a('next','動画と予定',IC['play'])+('' if s.spa else f'<button type="button" class="gb" data-game>{IC["game"]}<span>ミニゲーム</span></button>'))+(g('送る',a('request','題材を依頼する',IC['mail'])+a('business','企業・団体の方へ',IC['brief'])) if IRAI else '')\
         +g('このサイト',a('about','この図書館について',IC['info'])+f'<a href="{YT}">{IC["play"]}<span>YouTube「よふかし図鑑」</span></a>'+(f'<a href="{X}">{IC["x"]}<span>X</span></a>' if X else ''))
        tc='<details class="ak tc"><summary>'+IC['toc']+'目次</summary><div><ol>'+''.join(f'<li><a href="#{k}">{e(c)}</a></li>' for k,c in ch)+'</ol></div></details>' if ch else ''
        return f'<header class="top"><div class="in"><details class="mn"><summary aria-label="メニュー"><i></i></summary><nav aria-label="サイト内">{m}</nav></details><a class="logo" href="{s.L()}"><img src="{s.I("icon")}" alt="">よふかし図書館</a>{tc}{AK}</div></header><div class="fab">'+(f'<button type="button" data-o="tc">{IC["toc"]}目次</button>' if ch else '')+f'<button type="button" data-o="mn" aria-label="メニュー">{IC["menu"]}</button></div>'
    def foot(s):return f'<footer><div class="in"><p>よふかし図書館　NIGHT OWL FILES</p><p>YouTubeチャンネル「<a href="{YT}">よふかし図鑑</a>」の公式サイトです。出典の扱い、画像の利用条件、プライバシーは「<a href="{s.L("about")}">この図書館について</a>」にまとめています。</p></div></footer>'
# あかり（明るさと文字の大きさ）。EARLYは画面が出る前に効かせて、白く光るのを防ぐ
EARLY='<meta name="color-scheme" content="dark light"><meta name="theme-color" content="#11131b"><style>html{background:#11131b}</style><script>{const d=document.documentElement;d.dataset.js=1;try{for(const k of["akari","moji","mk"]){const v=localStorage.getItem(k);if(v)d.dataset[k]=v}}catch(e){}}</script>'
AK='<details class="ak"><summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 17c0-2-3-3.500-3-7.500a6 6 0 0 1 12 0c0 4-3 5.500-3 7.500zM9.500 21h5"/></svg>あかり</summary><div><p>明るさ</p><span>'+''.join(f'<button type="button" data-k="akari" data-v="{v}">{t}</button>' for v,t in(('','夜'),('dim','豆電球'),('day','紙')))+'</span><p>記事の文字</p><span>'+''.join(f'<button type="button" data-k="moji" data-v="{v}">{t}</button>' for v,t in(('','標準'),('l','大きめ'),('xl','特大')))+'</span><p>ミミとコタ</p><span>'+''.join(f'<button type="button" data-k="mk" data-v="{v}">{t}</button>' for v,t in(('','出す'),('off','休ませる')))+'</span></div></details>'
AKJS='''{let bk;const pick=(p,go)=>{const n=p.closest('.nb');n.querySelectorAll('.np').forEach(x=>x.classList.toggle('on',x===p));n.querySelectorAll('[role=tab]').forEach(t=>{const o=t.getAttribute('aria-controls')===p.id;t.setAttribute('aria-selected',o);t.tabIndex=o?0:-1;if(o&&go)t.focus({preventScroll:true})})};
document.addEventListener('click',e=>{const t=e.target.closest('.nb [role=tab]'),a=e.target.closest('a[data-n]'),r=e.target.closest('.bk');if(t)pick(document.getElementById(t.getAttribute('aria-controls')));if(a){e.preventDefault();const p=document.getElementById(a.getAttribute('href').slice(1)),n=p.closest('.nb');n.open=true;pick(p,1);if(!n.contains(a))bk=a;const b=n.querySelector('.bk');b.hidden=!bk;n.scrollIntoView({block:'center'})}if(r&&bk){bk.scrollIntoView({block:'center'});bk.focus({preventScroll:true});r.hidden=true}});
document.addEventListener('keydown',e=>{const t=e.target.closest&&e.target.closest('.nb [role=tab]'),d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!t||!d)return;const l=[...t.parentNode.children],x=l[(l.indexOf(t)+d+l.length)%l.length];e.preventDefault();pick(document.getElementById(x.getAttribute('aria-controls')),1)});
const op=()=>{const h=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));const t=h&&h.closest('details.more,details.nb');if(t&&!t.open){t.open=true;h.scrollIntoView()}};addEventListener('hashchange',op);op();const d=document.documentElement,b=[...document.querySelectorAll('.ak button')],m=[...document.querySelectorAll('.ak,.mn')],c=document.querySelector('meta[name=theme-color]');
const f=()=>{b.forEach(x=>x.setAttribute('aria-pressed',(d.dataset[x.dataset.k]||'')===x.dataset.v));if(c)c.content=getComputedStyle(d).getPropertyValue('--bg').trim()};
b.forEach(x=>x.onclick=()=>{const{k,v}=x.dataset;if(v)d.dataset[k]=v;else delete d.dataset[k];try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}f()});
document.addEventListener('click',e=>{const o=e.target.closest('.fab button');m.forEach(x=>{if(o&&x.classList.contains(o.dataset.o)){x.open=!x.open;if(x.open)(x.firstChild.offsetParent?x.firstChild:x.querySelector('a')).focus({preventScroll:true})}else if(!x.contains(e.target)||e.target===x||e.target.closest('a'))x.open=false})});let y0=0;addEventListener('scroll',()=>{const y=scrollY;if(Math.abs(y-y0)>12){d.dataset.dn=y>y0&&y>200?1:'';y0=y}},{passive:true});document.addEventListener('keydown',e=>{if(e.key==='Escape')m.forEach(x=>{if(x.open){x.open=false;x.firstChild.focus()}})});f()}'''
# 一覧の並べかえと、読まれた回数（人気順のもと）
LSJS='''{const U=%s,W=[...document.querySelectorAll('.lw')].filter(w=>w.querySelector('.jun')),Z=20,T={new:'新しく載せた順です。',ninki:'この30日によく読まれた順です。',osusume:'はじめての人に読んでほしい順です。'};let N;
const cnt=async()=>N||(N=await fetch(U+'/ninki').then(r=>r.json()).catch(()=>null));
const go=async(w,j,save)=>{if(!T[j])j='new';const ol=w.querySelector('.ls'),li=[...ol.children],g=(x,k)=>+x.dataset[k];let msg=T[j],f=(a,b)=>g(a,'n')-g(b,'n');
w.querySelectorAll('.jun button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.jun===j));if(j==='osusume')f=(a,b)=>g(a,'o')-g(b,'o');
if(j==='ninki'){const c=await cnt();if(w.dataset.j!==j)return;const v=x=>(c&&c[x.dataset.k])||0;if(!c)msg='今は人気順を調べられないので、投稿順です。';else if(!li.some(v))msg='回数を数え始めたところなので、今はおすすめ順です。';if(c)f=(a,b)=>v(b)-v(a)||g(a,'o')-g(b,'o')}
li.sort(f).forEach((x,i)=>{x.hidden=i>=w.z;ol.append(x)});w.querySelector('.jn').textContent=msg;let b=w.querySelector('.mr');if(li.length>w.z){if(!b){b=document.createElement('button');b.type='button';b.className='btn mr';b.onclick=()=>{const i=w.z;w.z+=Z;go(w,w.dataset.j).then(()=>ol.children[i].firstChild.focus({preventScroll:true}))};w.append(b)}b.textContent='もっと見る（あと'+(li.length-w.z)+'本）'}else if(b)b.remove();
if(save)try{sessionStorage.setItem('jun',j);if(location.search)history.replaceState(null,'',location.pathname)}catch(e){}};
let j0;try{j0=new URLSearchParams(location.search).get('jun')||sessionStorage.getItem('jun')}catch(e){}
W.forEach(w=>{w.z=Z;const o=j=>{w.dataset.j=j;return j};w.querySelectorAll('.jun button').forEach(b=>b.onclick=()=>{w.z=Z;go(w,o(b.dataset.jun),1)});go(w,o(T[j0]?j0:'new'),T[j0])});
const K=document.body.dataset.k;if(K&&U)try{const t=new Date().toLocaleDateString('sv'),g=()=>{const v=JSON.parse(localStorage.getItem('yomu')||'{}');return v.d===t?v:{d:t,k:[]}};if(!g().k.includes(K)){let n=0;const i=setInterval(()=>{if(document.visibilityState==='visible'&&++n>=10){clearInterval(i);fetch(U+'/yomu',{method:'POST',body:K,keepalive:true}).then(r=>{if(r.ok){const v=g();v.k.push(K);localStorage.setItem('yomu',JSON.stringify(v))}}).catch(()=>{})}},1000)}}catch(e){}}'''%json.dumps(IRAI.rsplit('/',1)[0] if IRAI else '')
def _i(d):return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{d}"/></svg>'
IC={'game':_i('M7 8h10a5 5 0 0 1 5 5c0 5-4 6-5.5 2.500h-9C6 19 2 18 2 13a5 5 0 0 1 5-5zM8 11v4M6 13h4M15.500 12h.01M18 14h.01'),'mail':_i('M3 6h18v12H3zM3 7l9 7 9-7'),'home':_i('M4 11l8-7 8 7v9h-5v-6H9v6H4z'),'book':_i('M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14'),'list':_i('M4 6l1.500 1.500L8 5M4 13l1.500 1.500L8 12M12 6.500h8M12 13.500h8M4 20h16'),'play':_i('M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM10 9l5 3-5 3z'),'x':_i('M5 4l14 16M19 4L5 20'),'menu':_i('M4 7h16M4 12h16M4 17h16'),'info':_i('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01'),'brief':_i('M4 8h16v11H4zM9 8V5h6v3M4 13h16'),'toc':_i('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01')}
RQM={'howto':'犯罪や違法行為のやり方、または違法なサイトへの案内にあたるおそれがあるため、送れません。広めた人が罪に問われることもあります。「何が起きたのか」「どんな被害があったのか」を知りたい、という形なら受け取れます。',
'person':'一般の人の特定や、名誉を傷つける内容にあたるおそれがあるため、送れません。書いた人が名誉毀損などの責任を問われることもあります。名前や手がかりを消し、出来事そのものを題材にしてください。',
'pii':'電話番号、メールアドレス、住所のような文字が入っています。自分のものでもほかの人のものでも、消してから送ってください。',
'threat':'人をおどす、危害を予告する内容にあたるおそれがあるため、送れません。冗談のつもりでも、脅迫や業務妨害の罪に問われることがあります。',
'minor':'18歳未満の人を性的に扱う内容は、法律で禁じられています。送れません。','sexual':'性的な内容は受け取っていません。','hate':'差別をあおる内容にあたるおそれがあるため、送れません。特定の人たちをおとしめない書き方なら受け取れます。',
'copyright':'作品や映像を許可なくそのまま流すと、著作権の侵害になるおそれがあります。動画では、解説に必要な範囲でしか使えません。「その作品を解説してほしい」という依頼としてなら、このまま送れます。',
'danger':'立入禁止の場所に入ることや、危険なことを実際に試すことは、法律違反やけがにつながるおそれがあるため、動画では行いません。「調べて解説してほしい」という依頼としてなら、このまま送れます。あなたも試さないでください。',
'shortB':'会社・団体の名前と、相談の内容（10文字以上）を書いてください。','mail':'返信先のメールアドレスを確かめてください。','refuse':'この分野の宣伝は受けていません。上の「お約束いただきたいこと」をご覧ください。','stealth':'広告であることを隠す依頼や、結論を変える依頼は受けられません。広告だと表示する形なら相談できます。',
'long':'文字が多すぎます。少し短くしてください。','short':'題材名を2文字以上で書いてください。','thin':'もう少しくわしく書いてください。「おおよその概要」にはどんな話なのかを、「どういった事を動画にしてほしいか」には何を知りたいのかを書いてもらえると、動画にしやすくなります。','thinA':'「おおよその概要」を、15文字以上で書いてください。どんな話なのか、知っていることだけでかまいません。','thinB':'「どういった事を動画にしてほしいか」を、10文字以上で書いてください。','name':'「依頼者ネーム」を書くか、「匿名希望にする」を選んでください。','namae':'この依頼者ネームは使えません。下品な言葉、人が不快になる言葉、キャラクターや有名人の名前などにあたるようです。別の名前にするか、「匿名希望にする」を選んでください。書いた内容はそのまま残っています。','url':'参考になるページは、https:// から始まる住所を書いてください。','many':'今日送れる回数の上限になりました。また明日お願いします。','down':'うまく送れませんでした。書いた内容は残っているので、少し待ってからもう一度押してください。'}
RQJS='{const M=%s,U=%s,f=document.getElementById("rq"),m=document.getElementById("rq-ms"),g=f.querySelector(".go"),t0=Date.now();const say=(t,c)=>{m.className="ms "+(c||"");m.replaceChildren();for(const x of [].concat(t)){const p=document.createElement("p");p.append(x);m.append(p)}m.hidden=false;m.focus({preventScroll:true});m.scrollIntoView({block:"center"})};const send=async ack=>{if(g.disabled)return;const d=Object.fromEntries(new FormData(f));const B="MODE"==="biz";if(B?d.company.trim().length<2||d.body.trim().length<10:d.title.trim().length<2){say(B?M.shortB:M.short);return}if(!B){if(d.body.trim().length<15){say(M.thinA);return}if(d.want.trim().length<10){say(M.thinB);return}if(!d.anon&&!d.name.trim()){say(M.name);return}}if(B&&!/^[^ @]+@[^ @]+[.][^ @]{2,}$/.test(d.mail.trim())){say(M.mail);return}g.disabled=true;g.textContent="確かめています";m.hidden=true;let r;try{const c=new AbortController,t=setTimeout(()=>c.abort(),30000);r=await(await fetch(U,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...d,ack,ms:Date.now()-t0}),signal:c.signal})).json();clearTimeout(t)}catch(e){r={r:"down"}}g.disabled=false;g.textContent="確認して送る";if(r.r==="ok"){f.reset();if(!B)an();say(B?"受け取りました。ありがとうございます。内容を確かめて、メールで返信します。":"受け取りました。ありがとうございます。続けて別の題材も送れます。","ok");return}if(r.kind==="self"){const a=document.createElement("a");a.href="https://www.mhlw.go.jp/mamorouyokokoro/";a.textContent="電話やSNSで話せる窓口（厚生労働省）";say(["つらい気持ちを書いてくれたのだと思います。このページではすぐに返事ができないので、いま話を聞いてくれる所を案内させてください。",a,"命の危険が迫っているときは、119番か110番に電話してください。"]);return}say(M[r.kind]||M[r.r]||M.down,r.r);if(r.r==="warn"){const b=document.createElement("button");b.type="button";b.className="go";b.textContent="解説の依頼として送る";b.onclick=()=>send(true);m.append(b)}};const ax=f.anon,an=()=>{f.name0.disabled=ax.checked};if(ax){f.name0=document.getElementById("rq-name");ax.addEventListener("change",an);an()}f.addEventListener("submit",e=>{e.preventDefault();send(false)})}'%(json.dumps(RQM,ensure_ascii=False).replace('</','<\\/'),json.dumps(IRAI))
VERIFY='0tDk5gE-gH-XwblTTXorEVVOA-96HRpUCHtZ0y1Syjc'  # Search Console の所有確認。消さない
DESC='都市伝説、陰謀論、ホラー、アングラ、宇宙と深海の最新情報を、出典つきで短くまとめるサイト。きさらぎ駅、ディアトロフ峠事件、ダークウェブの噂などを、すぐ読める形で。'
SL=[a[0] for a in A];TT={};CN={k:n for k,n,*_ in CATS}
UPDATED={k:'2026-12-26' for k in 'dyatlov-pass flat-earth-myth moon-landing curse-tablets kisaragi-station hanako nessie kraken dollar-eye atlantis amanoiwayato black-hole space-news-2026-12 deep-sea-2026 dark-web'.split()}|{k:'2027-01-01' for k in 'nessie dyatlov-pass moon-landing kisaragi-station hanako kraken dollar-eye curse-tablets flat-earth-myth atlantis amanoiwayato black-hole hollow-moon dark-web illuminati freemason deep-sea-2026 deep-sea-giants space-news-2026-12'.split()}  # 記事を直したら日付を変える
for k in SL:
    TT[k]=open(f'{R}/matome/{k}.txt').readline()[2:].strip()
FONT='<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preconnect" href="https://thumb.wikimedia.org"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;700&family=Zen+Kaku+Gothic+New:wght@500;700&display=swap">'
CSS=open(R+'/src/style.css').read()+open(R+'/src/mascot.css').read()
# ミミとコタ（絵 e、動き m、ページ p、ミニゲーム g、開始 z）を1本にまとめる。記事の表示が終わってから読みこむ
MJ='/* よふかし図書館：ミミとコタ */(()=>{"use strict";\n'+''.join(open(f'{R}/src/mascot_{k}.js').read() for k in 'empgz')+'})();';MV=hashlib.md5(MJ.encode()).hexdigest()[:8]
RJ='/* よふかし図書館：コタの部屋 */window.__yfroom=K=>{"use strict";const{D,$,R,pickOf,cl,sg,DPR,still,store,buzz,Cat,Owl,Toy,Sprite,Pix,C,RGB,POSE,kota,mimi,al,ACT,btn,toys,petCat,press,say,zz,puff,worlds,kick,PC,migite,onquit,begin,ROOT,QZURL,kasane}=K,TENKI=%s,YTURL=%s,NEWS=%s;\n'%(json.dumps(IRAI.rsplit('/',1)[0]+'/tenki' if IRAI else ''),json.dumps(YT),json.dumps([{'k':a[0],'t':TT[a[0]].split('｜')[0],'c':{'uchu':0,'shinkai':1}.get(a[1],2)} for a in sorted(A,key=lambda a:a[5],reverse=True)[:8]],ensure_ascii=False))+open(R+'/src/mascot_i.js').read()+''.join(open(f'{R}/src/room_{k}.js').read() for k in 'wsmoitqr')+'return room};';RV=hashlib.md5(RJ.encode()).hexdigest()[:8]
def quiz():                             # quiz.txt をミニゲームの問題にする。形がおかしいと、ここで止まる
    z={'f':[],'h':[],'k':[]};f=None;seen=set()
    for i,l in enumerate(open(R+'/src/quiz.txt').read().split('\n'),1):
        l=l.strip()
        if not l or l[0]=='＃':continue
        if l[0]=='#':f=l[1:].strip();z['f']+=[f] if f!='それって本当？' else [];continue
        c=[x.strip() for x in l.split('|')];h=f=='それって本当？';assert len(c)==(6 if h else 9),f'quiz.txt {i}行目：区切りの数が違います'
        q,a=c[0],c[1];x,k,n,u=c[-4:];assert q not in seen,f'quiz.txt {i}行目：同じ問題があります';seen.add(q)
        assert not k or k in SL,f'quiz.txt {i}行目：記事 {k} がありません';assert x and (k or u),f'quiz.txt {i}行目：説明か出典がありません';assert not u or(u.startswith('https://') and n),f'quiz.txt {i}行目：出典の名前と住所'
        d={'q':q,'x':x,'k':k,'n':n,'u':u}
        if h:assert a in('本当','ウソ'),i;d['a']=a=='本当'
        else:assert len({a,*c[2:5]})==4,f'quiz.txt {i}行目：選択肢が重なっています';d.update(a=a,w=c[2:5],f=f)
        z['h' if h else 'k'].append({k:v for k,v in d.items() if v!=''})
    return json.dumps(z,ensure_ascii=False,separators=(',',':'))
def kiji_quiz():                        # kiji_quiz.txt を、記事の終わりの3問クイズにする
    z={};k=None
    for i,l in enumerate(open(R+'/src/kiji_quiz.txt').read().split('\n'),1):
        l=l.strip()
        if not l or l[0]=='＃':continue
        if l[0]=='#':k=l[1:].strip();assert k in SL and k not in z,f'kiji_quiz.txt {i}行目：記事 {k}';assert k not in NOAD,f'kiji_quiz.txt：{k} は実際の事件なので、クイズを付けない';z[k]=[];continue
        c=[x.strip() for x in l.split('|')];assert len(c)==7 and all(c) and len(set(c[1:4]))==3,f'kiji_quiz.txt {i}行目：形がちがいます';z[k].append(c)
    for k,v in z.items():assert len(v)==3,f'kiji_quiz.txt：{k} は3問にする'
    return z
KQ=kiji_quiz();SJS=open(R+'/src/shiori.js').read()
QJ=quiz();QH=hashlib.md5(QJ.encode()).hexdigest()[:8]
CV=hashlib.md5(CSS.encode()).hexdigest()[:8]   # 見た目を直したら番号が変わり、古い控えが使われない
shutil.rmtree(R+'/out',ignore_errors=True)
for d in('artifact','pages'):shutil.copytree(R+'/src/img',f'{R}/out/{d}/img')
def prune(d,h):
    for f in os.listdir(d+'/img'):
        if 'img/'+f not in h:os.remove(d+'/img/'+f)
# 1枚版
s=Site(True);s.r='';secs='';titles={}
for k,t,d,b in s.pages():
    k=k or 'home';titles[k]=t.split('｜')[0]+('｜よふかし図書館' if k!='home' else '');secs+=f'<div data-page="{k}"{" class=on" if k=="home" else ""}>{b}</div>\n'
js='''{const T=%s,P=[...document.querySelectorAll('[data-page]')];
function show(){let k=location.hash.slice(1);if(!T[k])k='home';P.forEach(p=>p.classList.toggle('on',p.dataset.page===k));document.title=T[k];scrollTo(0,0)}
addEventListener('hashchange',show);
document.addEventListener('click',ev=>{const a=ev.target.closest('a[data-j]');if(!a)return;ev.preventDefault();const t=document.getElementById(a.getAttribute('href').slice(1));if(t){t.tabIndex=-1;t.scrollIntoView();t.focus({preventScroll:true})}});show()}'''%json.dumps(titles,ensure_ascii=False)
H=f'''<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">{EARLY}<title>よふかし図書館</title><meta name="claude:search" content="よふかし図書館。YouTubeチャンネル「よふかし図鑑」の公式サイト。都市伝説、オカルト、未解決事件を、公開された記録と出典から読む日本語の記事サイト。記事の一覧、噂と記録の早見表、これからの題材を見られる。紺と金の版画の表紙と、古い紙のような記事ページ。まとめサイト。"><meta name="description" content="{DESC}">{FONT}<style>{CSS}
[data-page]:not(.on){{display:none}}</style></head><body>{s.top()}<main>{secs}</main>{s.foot()}<script>{js}{AKJS}{LSJS}</script></body></html>'''
open(R+'/out/artifact/index.html','w').write(H);prune(R+'/out/artifact',H)
# 普通のサイト
OG=lambda k:s.I(k) if 'file' in META.get(k,{}) else f'{BASE}img/{k}.jpg'
s=Site(False);O=R+'/out/pages/';open(O+'style.css','w').write(CSS);open(O+'.nojekyll','w').write('');open(O+'mascot.js','w').write(MJ);open(O+'room.js','w').write(RJ);open(O+'quiz.json','w').write(QJ);al='';urls=[]
for k,t,d,b0 in [(k,t,d,None) for k,t,d,_ in (setattr(s,'r','') or s.pages())]:
    path=PATH(k);s.r='../'*path.count('/')
    b=s.article(next(a for a in A if a[0]==k)) if k in SL else next(b for kk,_,_,b in s.pages() if kk==k);urls.append(path)
    im=dict((a[0],a[3]) for a in A).get(k);im=im if im in META else 'hero'
    og=f'<meta property="og:type" content="{"article" if k in SL else "website"}"><meta property="og:title" content="{e(t)}"><meta property="og:description" content="{e(d)}"><meta property="og:site_name" content="よふかし図書館"><meta name="twitter:card" content="summary_large_image">'+(f'<link rel="canonical" href="{BASE}{path}"><meta property="og:url" content="{BASE}{path}"><meta property="og:image" content="{OG(im)}">' if BASE else '')
    dt=dict((a[0],a[5]) for a in A).get(k);pub={'@type':'Organization','name':'よふかし図鑑','alternateName':'よふかし図書館','url':BASE,'sameAs':[YT]}
    ld=({'@context':'https://schema.org','@type':'Article','headline':TT[k],'description':d,'inLanguage':'ja','datePublished':dt,'dateModified':UPDATED.get(k,dt),'image':OG(im),'mainEntityOfPage':BASE+path,'author':pub,'publisher':pub} if k in SL else {'@context':'https://schema.org','@type':'WebSite','name':'よふかし図書館','url':BASE,'inLanguage':'ja','description':DESC} if not k else None)
    if ld and BASE:og+='<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False).replace('<','\\u003c')+'</script>'
    if BASE:og+=f'<link rel="alternate" type="application/rss+xml" title="よふかし図書館" href="{BASE}feed.xml">'
    if ADS:og+=f'<meta name="google-adsense-account" content="{ADS[0]}">'+(f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={ADS[0]}" crossorigin="anonymous"></script>' if k in SL and k not in NOAD else '')
    if VERIFY and not k:og+=f'<meta name="google-site-verification" content="{VERIFY}">'
    h=f'<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">{EARLY}<title>{e(t)}</title><meta name="description" content="{e(d)}">{og}<link rel="icon" href="{s.r}img/icon.jpg">{FONT}<link rel="stylesheet" href="{s.r}style.css?v={CV}"></head><body{f' data-k="{k}" data-t="{e(TT[k])}" data-th="{s.TH(im) if "file" in META[im] else BASE+"img/"+im+".jpg"}"' if k in SL else ' data-mk="off"' if k in('request','business') else ''}>{s.top(k,s.ch if k in SL else None)}<main>{b}</main>{s.foot()}<script>{AKJS}{LSJS}{SJS}</script><script defer src="{s.r}mascot.js?v={MV}" data-r="{s.r}" data-q="{QH}" data-o="{RV}"></script></body></html>'
    os.makedirs(O+path,exist_ok=True);open(O+path+'index.html','w').write(h);al+=h
prune(O.rstrip('/'),al)
if BASE:
    open(O+'sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f'<url><loc>{BASE}{u}</loc></url>' for u in urls)+'</urlset>')
    open(O+'google3402a6f284d38546.html','w').write('google-site-verification: google3402a6f284d38546.html')  # 所有確認。消さない
    open(O+'feed.xml','w').write('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>よふかし図書館</title><link>'+BASE+'</link><description>'+e(DESC)+'</description><language>ja</language>'+''.join(f'<item><title>{e(TT[a[0]])}</title><link>{BASE}articles/{a[0]}/</link><guid>{BASE}articles/{a[0]}/</guid><description>{e(a[4])}</description></item>' for a in A)+'</channel></rss>')
    open(O+'404.html','w').write(f'<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">{EARLY}<title>ページが見つかりません｜よふかし図書館</title><link rel="stylesheet" href="{BASE}style.css?v={CV}"></head><body><section class="sec"><div class="in"><h2>このページは、まだ白紙です</h2><p class="lead">住所が変わったか、最初からなかったページです。</p><a class="btn" href="{BASE}">表紙へ戻る</a></div></section></body></html>')
    if DOMAIN:open(O+'CNAME','w').write(DOMAIN+'\n')   # GitHub Pages の独自ドメイン。消さない
    if ADS:open(O+'ads.txt','w').write(f'google.com, {ADS[0][3:]}, DIRECT, f08c47fec0942fa0\n')
    open(O+'robots.txt','w').write(f'User-agent: *\nAllow: /\nDisallow: /_source/\nSitemap: {BASE}sitemap.xml\n')
print('ok',len(H),len(urls),os.listdir(R+'/out/artifact/img'))
