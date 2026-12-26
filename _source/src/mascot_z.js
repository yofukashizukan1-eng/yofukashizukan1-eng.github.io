let page=null;const boot=()=>{page=pageWorld();worlds.add(page);if(location.hash==='#mk-test')window.__mk={page,worlds,openGame,Cat,Owl,Toy,POSE};last=performance.now();kick()};
D.addEventListener('click',e=>{if(e.target.closest('[data-game]')){D.querySelectorAll('.mn[open]').forEach(x=>x.open=false);openGame(false)}});
const go=()=>(window.requestIdleCallback||(f=>setTimeout(f,300)))(boot,{timeout:1500});D.readyState==='complete'?go():addEventListener('load',go);
