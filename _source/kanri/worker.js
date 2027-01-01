// よふかし図書館「管理室」（Cloudflare Workers の yofukashi-kanri。住所は https://kanri.yofukashi-files.com ）
// 入れるのは、パスワードを知っている館長だけ。画面は app.html を GitHub から読む。
// 必要なもの：DB（D1。題材の依頼と同じ yofukashi-irai）、KEY（秘密の文字列）。表は schema.sql
const REPO = 'yofukashizukan1-eng/yofukashizukan1-eng.github.io', GH = 'https://api.github.com/repos/' + REPO;
const RAW = 'https://raw.githubusercontent.com/' + REPO + '/main/', APP = '_source/kanri/app.html', DATA = '_source/src/data.py', LIST = '_source/題材リスト.txt';
const enc = new TextEncoder(), dec = new TextDecoder(), now = () => new Date().toISOString();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const unhex = s => new Uint8Array((s.match(/../g) || []).map(x => parseInt(x, 16)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return !d; };
class Err extends Error { constructor(m, s = 400) { super(m); this.s = s; } }
async function pwHash(pw, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: 100000 }, k, 256));
}
const aes = async env => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode(env.KEY)), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function lock(env, s) { const iv = crypto.getRandomValues(new Uint8Array(12)); return hex(iv) + ':' + hex(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(env), enc.encode(s))); }
async function unlock(env, s) { const [a, b] = s.split(':'); return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unhex(a) }, await aes(env), unhex(b))); }
const get = async (env, k) => (await env.DB.prepare('SELECT v FROM kanri WHERE k=?').bind(k).first())?.v ?? null;
const put = (env, k, v) => env.DB.prepare('INSERT INTO kanri(k,v) VALUES(?1,?2) ON CONFLICT(k) DO UPDATE SET v=?2').bind(k, v).run();

// まちがいは、同じ場所から15分に5回、全体で15分に40回まで。数えてから確かめるので、同時に試してもすり抜けない
async function guard(env, q) {
  const t = Math.floor(Date.now() / 9e5), ip = (await sha(env.KEY + t + (q.headers.get('cf-connecting-ip') || ''))).slice(0, 24), n = [];
  for (const w of [ip, '*']) n.push((await env.DB.prepare('INSERT INTO kanri_try(t,who,n) VALUES(?1,?2,1) ON CONFLICT(t,who) DO UPDATE SET n=n+1 RETURNING n').bind(t, w).first()).n);
  await env.DB.prepare('DELETE FROM kanri_try WHERE t<?').bind(t - 8).run();
  if (n[0] > 5 || n[1] > 40) throw new Err('何度もまちがえたため、止めています。15分ほど待ってから、もう一度試してください。', 429);
  return () => env.DB.prepare('DELETE FROM kanri_try WHERE t=? AND who=?').bind(t, ip).run();
}
const cookie = (v, age) => `__Host-kanri=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
async function begin(env) { const t = rnd(32); await env.DB.prepare('INSERT INTO kanri_in(id,til) VALUES(?,?)').bind(await sha(t), Date.now() + 30 * 864e5).run(); await env.DB.prepare('DELETE FROM kanri_in WHERE til<?').bind(Date.now()).run(); return cookie(t, 30 * 86400); }
async function inside(env, q) { const t = (q.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-kanri=([0-9a-f]{64})/)?.[1]; if (!t) return null; const id = await sha(t); return await env.DB.prepare('SELECT id FROM kanri_in WHERE id=? AND til>?').bind(id, Date.now()).first() ? id : null; }
const okPw = p => { if (typeof p !== 'string' || p.length < 10 || p.length > 200) throw new Err('パスワードは10文字以上にしてください。'); if (new Set(p).size < 5) throw new Err('同じ文字のくり返しは使えません。'); return p; };
async function setPw(env, p) { const s = rnd(16); await put(env, 'pw', s + ':' + await pwHash(okPw(p), s)); }
async function isPw(env, p) { const v = await get(env, 'pw'); if (!v) return false; const [s, h] = v.split(':'); return same(h, await pwHash(String(p || '').slice(0, 200), s)); }

// ---- GitHub
async function gh(env, path, o = {}) {
  const e = await get(env, 'gh'); if (!e) throw new Err('GitHubの鍵が、まだ入っていません。「設定」から入れてください。', 409);
  const r = await fetch(path.startsWith('http') ? path : GH + path, { ...o, headers: { authorization: 'Bearer ' + (o.token || await unlock(env, e)), accept: 'application/vnd.github+json', 'user-agent': 'yofukashi-kanri', 'x-github-api-version': '2022-11-28' } });
  if (r.status === 401) throw new Err('GitHubの鍵が使えません。期限が切れたか、消されています。「設定」から入れ直してください。', 409);
  if (r.status === 409 || r.status === 422) throw new Err('ほかの作業と重なりました。画面を読み直してから、もう一度直してください。', 409);
  if (r.status === 403) throw new Err('GitHubの鍵に、書きこむ許可がありません。「設定」の手順を見て、作り直してください。', 409);
  if (!r.ok) throw new Err('GitHubから返事がありませんでした（' + r.status + '）。少し待ってから試してください。', 502);
  return r.json();
}
const okPath = p => { if (!/^_source\/matome\/[a-z0-9-]{2,60}\.txt$/.test(p)) throw new Err('開けないファイルです。'); return p; };
const url = p => '/contents/' + p.split('/').map(encodeURIComponent).join('/');
const b64 = s => { const b = enc.encode(s); let o = ''; for (let i = 0; i < b.length; i += 8192) o += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(o); };
const ub64 = s => dec.decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
async function read(env, p, ref) {
  if (await get(env, 'gh')) { const j = await gh(env, url(p) + '?ref=' + (ref || 'main')); return { text: ub64(j.content), sha: j.sha }; }
  const r = await fetch(RAW + p.split('/').map(encodeURIComponent).join('/'), { headers: { 'user-agent': 'yofukashi-kanri' } }); if (!r.ok) throw new Err('記事を読めませんでした。少し待ってから試してください。', 502); return { text: await r.text(), sha: '' };
}
async function write(env, p, text, h, msg) { const j = await gh(env, url(p), { method: 'PUT', body: JSON.stringify({ message: '管理室：' + msg.replace(/[\r\n]+/g, ' ').slice(0, 80), content: b64(text), sha: h, branch: 'main', committer: { name: 'yofukashizukan', email: 'yofukashizukan1-eng@users.noreply.github.com' } }) }); return { commit: j.commit.sha, sha: j.content.sha }; }

// 組み立てが止まる書き方を、公開の前に止める（build.py と同じ決まり）
export function check(t, old) {
  const L = t.split('\n'), E = [], i2 = L.findIndex(x => x.startsWith('## ')), head = L.slice(0, i2 < 0 ? 0 : i2);
  if (!/^# .{2,}/.test(L[0])) E.push('題名が空です。');
  if (i2 < 0) E.push('見出しが1つもありません。');
  if (!head.some(x => x.startsWith('・'))) E.push('「ざっくり言うと」の要点がありません。');
  if (head.filter(x => x.startsWith('![')).length !== 1) E.push('先頭の画像は、ちょうど1枚にしてください。');
  const K = L.filter(x => x.startsWith('◎')); if (!K.length) E.push('結論（◎で始まる行）がありません。');
  for (const x of K) { const c = x.slice(1).split('｜'); if (c.length !== 3 || !['低い', '中くらい', '高い', 'とても高い'].includes(c[1])) E.push('結論の行は「◎結論｜高い｜理由」の形にしてください。まん中は、とても高い・高い・中くらい・低い のどれかです。'); }
  const N = new Set([...t.matchAll(/^＊(.+?)｜/gm)].map(m => m[1]));
  for (const m of t.matchAll(/\[\[(.+?)\]\]/g)) { const k = m[1].split('|').pop(); if (!N.has(k)) E.push(`注釈のない言葉があります：${k}`); }
  const img = s => new Set([...s.matchAll(/^!\[([^|\]]+)\|/gm)].map(m => m[1])), O = img(old); for (const k of img(t)) if (!O.has(k)) E.push(`この記事にない画像の名前です：${k}（新しい画像は「Claudeに頼む」から）`);
  L.forEach((x, i) => { if (x.startsWith('問｜') && !(L[i + 1] || '').startsWith('答｜')) E.push(`「問｜」の次の行に「答｜」がありません：${x.slice(2, 22)}`); if (x.startsWith('> ') && !/^> (.+?)（([^（）]+)）((?:\[\d+\])*)$/.test(x)) E.push(`引用は「> 言葉（出どころ）[番号]」の形にしてください：${x.slice(2, 22)}`); });
  const r = L.indexOf('## 参考資料'), ro = old.split('\n'), rr = ro.indexOf('## 参考資料'); if ((r < 0) !== (rr < 0)) E.push('「参考資料」の見出しは、消したり足したりできません。');
  if (r >= 0) for (const x of L.slice(r + 1)) if (x.trim() && !/^\d+\. \[.+\]\(https?:\/\/\S+\)（.*$/.test(x)) E.push(`参考資料の行の形がくずれています：${x.slice(0, 24)}`);
  const mx = s => Math.max(0, ...[...s.matchAll(/\[(\d+)\]/g)].map(m => +m[1])); if (mx(t) > mx(old)) E.push(`無い資料番号 [${mx(t)}] を使っています。`);
  if (/^(<{7}|={7}|>{7})/m.test(t) || t.length > 60000) E.push('中身がおかしいようです。読み直してから、やり直してください。');
  return [...new Set(E)];
}
// data.py（記事の一覧）を読み書きする。決まった所だけを直し、ほかは1文字も変えない
const esc = s => String(s).replace(/[\r\n\\]+/g, ' ').replace(/'/g, '’').trim();
export function site(d) {
  const a = d.slice(d.indexOf('\nA=[')), A = [...a.slice(0, a.indexOf('\n]')).matchAll(/^\('([a-z0-9-]+)','(\w+)','([^']*)','(\w+)','([^']*)','([\d-]+)'\)/gm)].map(m => ({ k: m[1], cat: m[2], sub: m[3], img: m[4], desc: m[5], at: m[6] }));
  const O = [...(d.match(/^OSUSUME=\[(.*?)\]/ms)?.[1] || '').matchAll(/'([^']+)'/g)].map(m => m[1]), V = Object.fromEntries([...(d.match(/^VIDEO=\{(.*?)\}$/ms)?.[1] || '').matchAll(/'([a-z0-9-]+)':\('([\w-]{11})','([^']*)'\)/g)].map(m => [m[1], { id: m[2], t: m[3] }]));
  return { A, O, V, C: [...d.matchAll(/^(?:CATS=\[)?\('(\w+)','([^']+)','[^']*','[0-9A-F]+'\)/gm)].map(m => [m[1], m[2]]) };
}
export function edit(d, o) {
  const S = site(d), has = S.A.some(x => x.k === o.slug);
  if (o.op === 'desc') { const v = esc(o.v); if (!has || v.length < 5 || v.length > 60) throw new Err('一覧の説明は、5〜60文字にしてください。'); return d.replace(new RegExp(`^(\\('${o.slug}','\\w+','[^']*','\\w+',')[^']*('.*)$`, 'm'), (_, a, b) => a + v + b); }
  if (o.op === 'order') { const v = o.v; if (!Array.isArray(v) || v.length !== new Set(v).size || v.some(k => !S.A.some(x => x.k === k))) throw new Err('並び順を読み取れませんでした。'); return d.replace(/^OSUSUME=\[.*?\]/ms, () => `OSUSUME=[${v.map(k => `'${k}'`).join(',')}]`); }
  if (o.op === 'video') {
    if (!has) throw new Err('記事が見つかりません。'); const V = S.V; delete V[o.slug];
    if (o.v) { const id = String(o.v).match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/|^)([\w-]{11})(?:$|[?&#/])/)?.[1]; if (!id) throw new Err('YouTubeの動画の住所を読み取れませんでした。'); V[o.slug] = { id, t: esc(o.t).slice(0, 120) || 'よふかし図鑑の動画' }; }
    return d.replace(/^VIDEO=\{.*?\}$/ms, () => `VIDEO={${Object.entries(V).map(([k, x]) => `'${k}':('${x.id}','${x.t}')`).join(',\n')}}`);
  }
  throw new Err('分からない操作です。');
}
// 記事の題名（公開中の一覧ページから読む）
async function names() { const r = await fetch(RAW + 'articles/index.html', { headers: { 'user-agent': 'yofukashi-kanri' } }); return r.ok ? Object.fromEntries([...(await r.text()).matchAll(/href="[^"]*?([a-z0-9-]+)\/"[^>]*><span class="pl">.*?<\/span><span><b>(.*?)<\/b>/g)].map(m => [m[1], m[2].replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&')])) : {}; }
const ST = { irai: ['新着', '採用', '保留', '見送り', '済み'], anken: ['新着', '進行中', '返信ずみ', '見送り', '済み'] };
const tbl = t => { if (!Object.hasOwn(ST, t)) throw new Err('分からない操作です。'); return t; };

async function api(path, q, env, url0) {
  const P = url0.searchParams, post = q.method === 'POST'; let b = {};
  if (post) { if (q.headers.get('origin') !== url0.origin) throw new Err('この画面からは操作できません。', 403); const t = await q.text(); if (t.length > 300000) throw new Err('長すぎます。', 413); try { b = JSON.parse(t || '{}'); } catch { throw new Err('読み取れませんでした。'); } }
  const me = await inside(env, q), go = (post ? 'P' : 'G') + path;
  if (go === 'G/me') return { in: !!me, ready: !!await get(env, 'pw') };
  if (go === 'P/setup') { if (await get(env, 'pw')) throw new Err('パスワードは、もう決まっています。', 403); const ok = await guard(env, q), c = await get(env, 'setup'); if (!c || !same(c, await sha(String(b.code || '').replace(/[\s-]/g, '').toUpperCase()))) throw new Err('はじめの合言葉がちがいます。', 403); await setPw(env, b.pw); await env.DB.prepare("DELETE FROM kanri WHERE k='setup'").run(); await ok(); return { ok: 1, cookie: await begin(env) }; }
  if (go === 'P/login') { const ok = await guard(env, q); if (!await isPw(env, b.pw)) throw new Err('パスワードがちがいます。', 403); await ok(); return { ok: 1, cookie: await begin(env) }; }
  if (!me) throw new Err('もう一度、入り直してください。', 401);
  const all = async (s, ...v) => (await env.DB.prepare(s).bind(...v).all()).results;
  switch (go) {
    case 'P/logout': await env.DB.prepare(b.all ? 'DELETE FROM kanri_in' : 'DELETE FROM kanri_in WHERE id=?').bind(...(b.all ? [] : [me])).run(); return { ok: 1, cookie: cookie('', 0) };
    case 'P/pass': { const ok = await guard(env, q); if (!await isPw(env, b.old)) throw new Err('今のパスワードがちがいます。', 403); await setPw(env, b.pw); await ok(); await env.DB.prepare('DELETE FROM kanri_in').run(); return { ok: 1, cookie: await begin(env) }; }
    case 'G/home': {
      const d = new Date(Date.now() + 9 * 36e5 - 30 * 864e5).toISOString().slice(0, 10);
      return { irai: (await all("SELECT count(*) n FROM irai WHERE state='新着' AND label<>'troll'"))[0].n, anken: (await all("SELECT count(*) n FROM anken WHERE state='新着' AND label<>'spam'"))[0].n, tanomi: (await all("SELECT count(*) n FROM tanomi WHERE state='待ち'"))[0].n, yomu: Object.fromEntries((await all('SELECT slug,SUM(n) n FROM yomu WHERE day>=? GROUP BY slug', d)).map(x => [x.slug, x.n])), gh: !!await get(env, 'gh'), t: await names() };
    }
    case 'G/list': { const t = tbl(P.get('t')); return { rows: await all(`SELECT * FROM ${t} ORDER BY id DESC LIMIT 300`), st: ST[t] }; }
    case 'P/state': { const t = tbl(b.t); if (!ST[t].includes(b.state)) throw new Err('分からない操作です。'); await env.DB.prepare(`UPDATE ${t} SET state=?,memo=? WHERE id=?`).bind(b.state, String(b.memo || '').slice(0, 1000), +b.id).run(); return { ok: 1 }; }
    case 'P/del': await env.DB.prepare(`DELETE FROM ${b.t === 'tanomi' ? 'tanomi' : tbl(b.t)} WHERE id=?`).bind(+b.id).run(); return { ok: 1 };
    case 'G/tanomi': return { rows: await all('SELECT * FROM tanomi ORDER BY id DESC LIMIT 100') };
    case 'P/tanomi': { const x = String(b.body || '').trim(); if (x.length < 5) throw new Err('もう少しくわしく書いてください。'); await env.DB.prepare("INSERT INTO tanomi(at,slug,body) VALUES(?,?,?)").bind(now(), String(b.slug || '').slice(0, 60), x.slice(0, 2000)).run(); return { ok: 1 }; }
    case 'P/token': {
      const t = String(b.token || '').trim(); if (!/^(github_pat_|ghp_)\w{20,255}$/.test(t)) throw new Err('鍵の形がちがいます。「github_pat_」で始まる文字を、全部貼ってください。');
      const r = await fetch(GH, { headers: { authorization: 'Bearer ' + t, accept: 'application/vnd.github+json', 'user-agent': 'yofukashi-kanri' } }); if (!r.ok) throw new Err('GitHubが、この鍵を受け付けませんでした。コピーが途中で切れていないか確かめてください。');
      if (!(await r.json()).permissions?.push) throw new Err('この鍵では、サイトを直せません。手順の「Contents」を「Read and write」にして作り直してください。');
      await put(env, 'gh', await lock(env, t)); return { ok: 1 };
    }
    case 'P/untoken': await env.DB.prepare("DELETE FROM kanri WHERE k='gh'").run(); return { ok: 1 };
    case 'G/site': { const [d, t] = await Promise.all([read(env, DATA), names()]), s = site(d.text); for (const a of s.A) a.t = t[a.k] || ''; return s; }
    case 'G/file': return read(env, okPath(P.get('p') || ''), /^[0-9a-f]{40}$/.test(P.get('ref') || '') ? P.get('ref') : '');
    case 'P/file': { const p = okPath(b.p || ''), ref = /^[0-9a-f]{40}$/.test(b.ref || '') ? b.ref : '', c = await read(env, p), t = ref ? (await read(env, p, ref)).text : String(b.text || '').replace(/\r\n?/g, '\n').replace(/\s*$/, '\n'); if (c.sha !== b.sha) throw new Err('開いているあいだに、ほかの作業でこの記事が変わりました。書いた文をコピーしてから、読み直してください。', 409); if (c.text === t) throw new Err('変わった所がありません。'); const e = ref ? [] : check(t, c.text); if (e.length) throw new Err(e.slice(0, 6).join('\n')); return write(env, p, t, c.sha, `${ref ? '前の版に戻す' : '記事を直す'}（${p.slice(15, -4)}）`); }
    case 'G/hist': return { rows: (await gh(env, '/commits?per_page=15&path=' + encodeURIComponent(okPath(P.get('p') || '')))).map(x => ({ sha: x.sha, at: x.commit.committer.date, m: x.commit.message.split('\n')[0] })) };
    case 'P/data': { const c = await read(env, DATA), t = edit(c.text, b); if (t === c.text) throw new Err('変わった所がありません。'); return write(env, DATA, t, c.sha, { desc: '一覧の説明を直す', order: 'おすすめ順を変える', video: '動画をつなぐ' }[b.op] + (b.slug ? `（${b.slug}）` : '')); }
    case 'G/run': { const h = P.get('sha') || ''; if (!/^[0-9a-f]{40}$/.test(h)) throw new Err('分からない操作です。'); const r = (await gh(env, '/actions/runs?head_sha=' + h)).workflow_runs.find(x => x.path?.includes('kumitate')); return { s: !r ? 'wait' : r.status !== 'completed' ? 'run' : r.conclusion === 'success' ? 'ok' : 'ng' }; }
    case 'G/topics': return { text: (await read(env, LIST)).text };
  }
  throw new Err('ページがありません。', 404);
}
const SAFE = { 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow', 'strict-transport-security': 'max-age=31536000', 'cache-control': 'no-store' };
export default {
  async fetch(q, env) {
    const u = new URL(q.url);
    if (u.pathname.startsWith('/api/')) try {
      const o = await api(u.pathname.slice(4), q, env, u), h = { ...SAFE, 'content-type': 'application/json; charset=utf-8' }; if (o.cookie) { h['set-cookie'] = o.cookie; delete o.cookie; } return new Response(JSON.stringify(o), { headers: h });
    } catch (e) { if (!(e instanceof Err)) console.log(e.message); return new Response(JSON.stringify({ e: e instanceof Err ? e.message : 'うまくいきませんでした。少し待ってから、もう一度試してください。' }), { status: e.s || 500, headers: { ...SAFE, 'content-type': 'application/json; charset=utf-8' } }); }
    if (u.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: SAFE });
    if (u.pathname !== '/' || q.method !== 'GET') return new Response('ありません', { status: 404, headers: { ...SAFE, 'content-type': 'text/plain; charset=utf-8' } });
    const r = await fetch(RAW + APP, { headers: { 'user-agent': 'yofukashi-kanri' } }); if (!r.ok) return new Response('画面を読みこめませんでした。少し待ってから開き直してください。', { status: 503, headers: { ...SAFE, 'content-type': 'text/plain; charset=utf-8' } });
    const n = rnd(16);
    return new Response((await r.text()).replaceAll('__NONCE__', n), { headers: { ...SAFE, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': `default-src 'none'; script-src 'nonce-${n}'; style-src 'nonce-${n}'; img-src https://yofukashi-files.com https://i.ytimg.com data:; connect-src 'self'; manifest-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` } });
  }
};
