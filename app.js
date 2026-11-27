"use strict";
/* ---------- utilidades ---------- */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-3);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const PAL=['orange','yellow','lime','sky','pink','green','coral','blue'];
const col=i=>'var(--'+PAL[((i%PAL.length)+PAL.length)%PAL.length]+')';
const SEG=['sky','green','yellow','orange','pink'];
const I={
 book:'<svg class="ic" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path d="M24 12c-4-3-10-4-17-3v28c7-1 13 0 17 3 4-3 10-4 17-3V9c-7-1-13 0-17 3z"/><path d="M24 12v28M12 16c3 0 5 .3 8 1.4M12 22c3 0 5 .3 8 1.4M12 28c3 0 5 .3 8 1.4M36 16c-3 0-5 .3-8 1.4M36 22c-3 0-5 .3-8 1.4M36 28c-3 0-5 .3-8 1.4"/></svg>',
 left:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>',
 right:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 5l7 7-7 7"/></svg>',
 plus:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
 x:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 pen:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/></svg>',
 play:'<svg class="ic" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
 check:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
 info:'<svg class="ic" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-6h2zm0-8h-2V7h2z"/></svg>',
 circle:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="9"/></svg>',
 square:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>',
 triangle:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l10 18H2z"/></svg>',
 brain:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><path d="M15 5h4v4M9 19H5v-4"/></svg>',
 pdf:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/></svg>'
};
const SQ='<svg viewBox="0 0 230 120"><path d="M6 70C40 70 60 8 96 24c34 15 4 62-26 44C40 50 78 4 140 14c40 7 52 36 84 26"/></svg>';

/* ---------- armazenamento local ---------- */
const LS='digibook.v1';
function mkTopic(name){return{id:uid(),name,done:false,videos:[],summary:'',shapes:[],memory:[]}}
function mkSubj(name,c,topics){return{id:uid(),name,c,topics:(topics||[]).map(mkTopic)}}
function demo(){
  const b={id:uid(),title:'Exemplo: Concurso Administrativo',c:1,demo:true,edital:null,subjects:[
    mkSubj('Português',0,['Concordância verbal','Uso da crase','Interpretação de texto']),
    mkSubj('Matemática',1,['Porcentagem','Razão e proporção']),
    mkSubj('Informática',3,['Segurança da informação'])]};
  const t=b.subjects[0].topics[0];
  t.summary='O verbo concorda com o <b>sujeito</b> em número e pessoa.<div>Sujeito composto leva o verbo ao plural.</div>';
  t.shapes=[{id:uid(),k:'circle',x:.72,y:150,w:.16,h:70,c:'#ff4fc8'}];
  t.memory=[
    {id:uid(),t:'Sujeito simples',d:'Tem um único núcleo. O verbo concorda com ele.'},
    {id:uid(),t:'Sujeito composto',d:'Tem dois ou mais núcleos. Em geral o verbo vai ao plural.'},
    {id:uid(),t:'Sujeito indeterminado',d:'Não se sabe ou não se quer dizer quem pratica a ação.'},
    {id:uid(),t:'Sujeito oculto',d:'Não aparece na frase, mas pode ser identificado pelo verbo.'}];
  return b;
}
let mem=null,lsOK=true;
function load(){
  try{const r=localStorage.getItem(LS);if(r){const d=JSON.parse(r);if(d&&Array.isArray(d.books))return d}}catch(e){lsOK=false}
  return{profile:'',books:[demo()]};
}
let S=load();
function save(){try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){lsOK=false}}
const idb={
  _db:null,
  open(){return this._db||(this._db=new Promise((res,rej)=>{try{const r=indexedDB.open('digibook',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}))},
  async tx(mode,fn){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('files',mode);const rq=fn(t.objectStore('files'));t.oncomplete=()=>res(rq&&rq.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
  put(k,b){return this.tx('readwrite',s=>s.put(b,k))},
  get(k){return this.tx('readonly',s=>s.get(k))},
  del(k){return this.tx('readwrite',s=>s.delete(k)).catch(()=>{})}
};
function sanitize(html){
  const ok={B:1,I:1,U:1,STRONG:1,EM:1,SPAN:1,DIV:1,P:1,BR:1,FONT:1};
  const t=document.createElement('template');t.innerHTML=String(html||'');
  (function walk(n){
    [...n.childNodes].forEach(c=>{
      if(c.nodeType===1){
        if(!ok[c.tagName]){c.replaceWith(document.createTextNode(c.textContent));return}
        [...c.attributes].forEach(a=>{
          const v=a.value.toLowerCase();
          if(!(a.name==='style'||(a.name==='color'&&c.tagName==='FONT'))||/url\(|expression|javascript/.test(v))c.removeAttribute(a.name)
        });
        walk(c);
      }
    });
  })(t.content);
  return t.innerHTML;
}

/* ---------- consultas ---------- */
const findBook=id=>S.books.find(b=>b.id===id);
function findTopic(id){for(const b of S.books)for(const s of b.subjects)for(const t of s.topics)if(t.id===id)return{b,s,t};return null}
const counts=b=>{let n=0,d=0;b.subjects.forEach(s=>s.topics.forEach(t=>{n++;if(t.done)d++}));return{n,d}};
function ytId(u){const m=String(u).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);return m?m[1]:null}

/* ---------- UI helpers ---------- */
function toast(msg){const e=document.createElement('div');e.className='toast';e.textContent=msg;$('#toasts').append(e);setTimeout(()=>e.remove(),2600)}
function ask({title,text='',fields=[],ok='Salvar',danger=false,extra='',mount,wide=false}){
  return new Promise(res=>{
    const m=$('#modal');
    m.innerHTML='<div class="scrim" data-x></div><form class="dlg'+(wide?' wide':'')+'" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><h2>'+esc(title)+'</h2>'+(text?'<p>'+text+'</p>':'')+
      fields.map(f=>'<label>'+esc(f.label)+(f.type==='area'?'<textarea name="'+f.id+'" rows="3" placeholder="'+esc(f.ph||'')+'">'+esc(f.value||'')+'</textarea>':'<input name="'+f.id+'" value="'+esc(f.value||'')+'" placeholder="'+esc(f.ph||'')+'" autocomplete="off">')+'</label>').join('')+
      extra+'<div class="btns"><button type="button" class="btn ghost" data-x>Cancelar</button><button class="btn '+(danger?'danger':'primary')+'">'+ok+'</button></div></form>';
    m.hidden=false;document.body.classList.add('lock');
    const f=$('form',m);
    const kd=e=>{if(e.key==='Escape')done(null)};
    function done(v){m.hidden=true;m.innerHTML='';document.body.classList.remove('lock');document.removeEventListener('keydown',kd);res(v)}
    document.addEventListener('keydown',kd);
    m.onclick=e=>{if(e.target.closest('[data-x]'))done(null)};
    f.onsubmit=e=>{e.preventDefault();done(Object.fromEntries(new FormData(f)))};
    if(mount)mount(f,done);
    (f.querySelector('input,textarea')||f.querySelector('.btn.primary,.btn.danger')).focus();
  });
}
const confirmDel=(name)=>ask({title:'Excluir?',text:'<b>'+esc(name)+'</b> será removido deste aparelho.',ok:'Excluir',danger:true});
const topbar=(back,extra='')=>'<div class="w top">'+(back?'<button class="back" data-act="go" data-to="'+back+'" aria-label="Voltar">'+I.left+'</button>':'')+'<span class="sp"></span>'+extra+
  '<button class="btn ghost sm edit'+(editing?' on':'')+'" data-act="edit">'+I.pen+' Editar</button><button class="btn sm who" data-act="profile">'+(S.profile?esc(S.profile):'Login')+'</button></div>';

/* ---------- roteamento ---------- */
let editing=false,curVid=null,urls=[],tab='anotar',G=null,selShape=null,curInk='#171f50';
function parse(){const h=(location.hash||'').slice(1)||'inicio';const i=h.indexOf('-');return i<0?[h,'']:[h.slice(0,i),h.slice(i+1)]}
function setBody(v,vars){document.body.dataset.v=v;const st=document.body.style;['--c'].forEach(k=>st.removeProperty(k));if(vars)for(const k in vars)st.setProperty(k,vars[k])}
function render(keep){
  const [name,id]=parse();const y=scrollY;
  urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
  let html='',after=null;
  if(name==='livros'){setBody('livros');html=vLivros()}
  else if(name==='livro'&&findBook(id)){setBody('livro');html=vLivro(findBook(id))}
  else if(name==='topico'&&findTopic(id)){const f=findTopic(id);setBody('topico',{'--c':col(f.s.c)});html=vTopico(f);after=()=>mountTopic(f)}
  else if(name==='memoria'&&findTopic(id)){setBody('memoria');html=vMemoria(findTopic(id))}
  else {setBody('home');html=vHome()}
  const app=$('#app');app.innerHTML='<div class="view">'+html+'</div>';
  if(keep){app.firstChild.style.animation='none';scrollTo(0,y)}else scrollTo(0,0);
  if(after)after();
}
window.addEventListener('hashchange',()=>{G=null;if(parse()[0]!=='topico')curVid=null;render()});
const go=to=>{if(location.hash.slice(1)===to)render();else location.hash=to};

/* ---------- views ---------- */
function vHome(){
  return '<section class="hero"><div class="sq sq1" aria-hidden="true">'+SQ+'</div><div class="w">'+
  '<div><span class="logo">'+I.book+'DIGIBOOK</span>'+
  '<h1 class="st">Tudo em<br>um só <b>Lugar</b></h1>'+
  '<p class="st" style="--i:2">Edital, videoaulas, resumos e jogo da memória de cada matéria. Seus dados ficam salvos neste aparelho.</p>'+
  '<button class="cta st" style="--i:3" data-act="go" data-to="livros">Comece a criar<i>'+I.right+'</i></button></div>'+
  '<div class="art" aria-hidden="true"><div class="t t1"><small>EDITAL</small><i style="--c:var(--orange)">1 · Português</i><i style="--c:var(--yellow)">2 · Matemática</i><i style="--c:var(--lime)">3 · Direito</i><i style="--c:var(--sky)">4 · Informática</i></div>'+
  '<div class="t t2"><b>RESUMO</b><div class="ln"></div><div class="ln"></div><div class="play">'+I.play+'</div></div>'+
  '<div class="t t3"><span style="--c:var(--sky)">?</span><span style="--c:var(--yellow)">A</span><span style="--c:var(--pink)">A</span><span style="--c:var(--sky)">?</span></div></div>'+
  '</div></section><div class="band"><div class="w"><b>Desenvolvido por: Victor Lopes v1.0</b><div class="sq sq2" aria-hidden="true">'+SQ+'</div></div></div>';
}
function vLivros(){
  const cards=S.books.map((b,i)=>{const {n,d}=counts(b);const p=n?Math.round(d/n*100):0;
    return '<div class="book st" style="--i:'+i+';--c:'+col(b.c)+'">'+(editing?'<div class="tools"><button class="mini" data-act="edit-book" data-id="'+b.id+'" aria-label="Renomear">'+I.pen+'</button><button class="mini bad" data-act="del-book" data-id="'+b.id+'" aria-label="Excluir">'+I.x+'</button></div>':'')+
    '<button class="bkb" data-act="go" data-to="livro-'+b.id+'"><div class="cover">'+(b.demo?'<span class="tag">exemplo</span>':'')+I.book+'<h3>'+esc(b.title)+'</h3></div></button>'+
    '<div><div class="meta">'+b.subjects.length+' matérias · '+n+' conteúdos · '+p+'%</div><div class="bar" style="--p:'+p+'%"><i></i></div></div></div>'}).join('');
  return topbar('inicio')+'<div class="w"><h1 class="title st">Seus DigiBooks '+I.book+'</h1>'+(lsOK?'':'<p class="sub">Este navegador bloqueou o armazenamento. Os dados valem só até fechar a página.</p>')+
  '<div class="books">'+cards+'<button class="book newbook st" style="--i:'+S.books.length+'" data-act="new-book"><div class="cover">'+I.plus+'Novo DigiBook</div></button></div></div>';
}
function vLivro(b){
  const e=b.edital;
  const dz='<div class="dz'+(e?' has':'')+'"><div class="dzr">'+I.pdf+'<span class="nm">'+(e?esc(e.name):'Nenhum edital anexado')+'</span>'+
    (e?'<button class="btn ghost sm" data-act="open-edital">Abrir</button><button class="btn ghost sm" data-act="pick-edital">Trocar</button><button class="btn ghost sm" data-act="rm-edital">Remover</button>':'<button class="btn primary sm" data-act="pick-edital">Adicionar PDF</button>')+'</div>'+
    (e?'<div class="dzr"><label class="cg">Cargo ou área<input id="cargo" value="'+esc(b.cargo||'')+'" placeholder="Ex.: Eletromecânico" autocomplete="off"></label><button class="btn primary" data-act="read-edital">Ler edital e organizar</button></div><p class="dzs" id="dzs">O DigiBook procura o seu cargo no edital e monta as matérias e os conteúdos. A leitura acontece no seu aparelho.</p>':'<p class="dzs">Anexe o edital em PDF. Depois digite o cargo ou a área e o DigiBook organiza as matérias para você.</p>')+'</div>';
  const rows=b.subjects.map((s,i)=>'<div class="srow st" style="--i:'+(i+1)+';--c:'+col(s.c)+'"><span class="num">'+(i+1)+'</span>'+
    '<div class="pill">'+esc(s.name)+(editing?'<button class="mini" data-act="edit-subj" data-id="'+s.id+'" aria-label="Renomear matéria">'+I.pen+'</button><button class="mini bad" data-act="del-subj" data-id="'+s.id+'" aria-label="Excluir matéria">'+I.x+'</button>':'')+'</div>'+
    '<span class="arrow"></span><div class="tbox">'+s.topics.map(t=>'<span class="chip-w"><button class="chip'+(t.done?' done':'')+'" data-act="go" data-to="topico-'+t.id+'">'+(t.done?'<span class="ck">'+I.check+'</span>':'')+esc(t.name)+'</button>'+
      (editing?'<button class="mini" data-act="edit-topic" data-id="'+t.id+'" aria-label="Renomear">'+I.pen+'</button><button class="mini bad" data-act="del-topic" data-id="'+t.id+'" aria-label="Excluir">'+I.x+'</button>':'')+'</span>').join('')+
    '<button class="chip add" data-act="new-topic" data-id="'+s.id+'">'+I.plus+' conteúdo</button></div></div>').join('');
  return topbar('livros')+'<div class="w"><h1 class="title st">'+I.right+esc(b.title)+'</h1><p class="sub st" style="--i:1">Anexe o edital, digite o cargo e revise as matérias. Você pode editar tudo à mão.</p><div class="st" style="--i:1">'+dz+'</div>'+
  '<div class="rows">'+(rows||'<div class="empty">Nenhuma matéria ainda.</div>')+'<div><button class="btn primary st" style="--i:'+(b.subjects.length+2)+'" data-act="new-subj">'+I.plus+' Nova matéria</button></div></div></div>';
}
function vTopico({b,s,t}){
  const vl=t.videos.map(v=>'<span class="vchip'+(v.id===(curVid||t.videos[0]&&t.videos[0].id)?' on':'')+'"><button data-act="pickvid" data-id="'+v.id+'">'+esc(v.title)+'</button><button class="x" data-act="delvid" data-id="'+v.id+'" aria-label="Remover vídeo">'+I.x+'</button></span>').join('');
  return '<div class="w thead"><button class="back" data-act="go" data-to="livro-'+b.id+'" aria-label="Voltar">'+I.left+'</button><div class="ttl">'+I.book+'<div><h1>'+esc(s.name)+'</h1><small>'+esc(t.name)+'</small></div></div>'+
    '<div class="acts"><button class="btn dk sm'+(t.done?' on':'')+'" data-act="done">'+(t.done?'Concluído ✓':'Marcar como concluído')+'</button><button class="btn dk sm" data-act="go" data-to="memoria-'+t.id+'">'+I.brain+' Jogo da memória</button></div></div>'+
  '<div class="w"><div class="tgrid"><section class="left"><div class="stage"><div class="player" id="player"></div></div>'+
  '<div class="vbar"><div class="info">'+I.info+' Aqui ficam salvas as suas videoaulas</div><div class="vlist">'+vl+'</div><div class="vlist"><button class="btn dk sm" data-act="vid-link">'+I.plus+' Link</button><button class="btn dk sm" data-act="vid-file">'+I.plus+' Arquivo de vídeo</button></div></div></section>'+
  '<section class="right"><div class="rh"><h2>RESUMO</h2><button class="sw on" id="lines" data-act="lines" aria-label="Mostrar linhas do caderno" title="Linhas do caderno"></button></div>'+
  '<div class="pw" id="pw"><div class="paper" id="paper" contenteditable="true" spellcheck="true" data-ph="Escreva aqui o seu resumo. Use as cores e as formas abaixo."></div><div id="shapes"></div></div>'+
  '<div class="ink" id="ink"><button class="tb" data-act="bold" aria-label="Negrito">B</button>'+
  ['#171f50','#d7261e','#2745d6','#b5126b','#ffffff'].map(c=>'<button class="dot'+(c===curInk?' on':'')+'" style="--k:'+c+'" data-act="ink" data-k="'+c+'" aria-label="Cor '+c+'"></button>').join('')+
  '<span class="sep"></span>'+['circle','square','triangle'].map(k=>'<button class="tb" data-act="shape" data-k="'+k+'" aria-label="Adicionar '+k+'">'+I[k]+'</button>').join('')+'</div></section></div></div>';
}
function vMemoria({b,s,t}){
  const sub={anotar:'Anote os tópicos mais importantes da matéria e tente lembrar deles.',jogar:'Vire duas cartas por vez e combine cada termo com a sua explicação.'}[tab];
  const head='<div class="w"><div class="top" style="padding-inline:0"><button class="back" data-act="go" data-to="topico-'+t.id+'" aria-label="Voltar">'+I.left+'</button><span class="sp"></span></div></div>'+
    '<div class="w"><div class="arc"><div class="in"><h1>Jogo da Memória</h1><p>'+sub+'</p><div class="seg"><button class="'+(tab==='anotar'?'on':'')+'" data-act="tab" data-k="anotar">Anotar</button><button class="'+(tab==='jogar'?'on':'')+'" data-act="tab" data-k="jogar">Jogar</button></div></div></div>';
  if(tab==='anotar'){
    return head+'<div class="mcards">'+t.memory.map((c,i)=>'<div class="mc st" style="--i:'+i+';--c:var(--'+SEG[i%5]+')"><button class="mini" data-act="mem-del" data-id="'+c.id+'" aria-label="Excluir tópico">'+I.x+'</button><span class="d"></span>'+
      '<input data-f="t" data-id="'+c.id+'" value="'+esc(c.t)+'" placeholder="Edite aqui o tópico" aria-label="Tópico"><textarea data-f="d" data-id="'+c.id+'" placeholder="Escreva sobre a matéria" aria-label="Explicação">'+esc(c.d)+'</textarea></div>').join('')+
      '<button class="addm st" style="--i:'+t.memory.length+'" data-act="mem-add">'+I.plus+' Novo tópico</button></div></div>';
  }
  const ready=t.memory.filter(c=>c.t.trim()&&c.d.trim());
  if(ready.length<2)return head+'<p class="empty" style="color:#2d3a45">Preencha pelo menos 2 tópicos com título e explicação para jogar.<br><br><button class="btn primary" data-act="tab" data-k="anotar">Anotar tópicos</button></p></div>';
  if(!G)newGame(t);
  return head+'<div class="hud"><span>Jogadas: <b id="mv">0</b></span><span>Pares: <b id="pr">0</b>/'+G.total+'</span></div><div class="board" id="board">'+
    G.cards.map((c,i)=>'<button class="card st" style="--i:'+i+';--c:var(--'+SEG[c.col%5]+')" data-act="flip" data-i="'+i+'" aria-label="Carta '+(i+1)+'"><span class="in"><span class="f fr">'+I.book+'</span><span class="f bk'+(c.kind==='t'?' t':'')+'">'+esc(c.txt)+'</span></span></button>').join('')+'</div><div id="winbox"></div></div>';
}

/* ---------- jogo ---------- */
function newGame(t){
  const pairs=shuffle(t.memory.filter(c=>c.t.trim()&&c.d.trim())).slice(0,6);
  G={cards:shuffle(pairs.flatMap((c,i)=>[{p:c.id,txt:c.t,kind:'t',col:i},{p:c.id,txt:c.d,kind:'d',col:i}])),open:[],done:0,moves:0,lock:false,total:pairs.length};
}
function flip(btn){
  const i=+btn.dataset.i;if(!G||G.lock||btn.classList.contains('up')||btn.classList.contains('ok'))return;
  btn.classList.add('up');G.open.push(i);
  if(G.open.length<2)return;
  G.moves++;$('#mv').textContent=G.moves;
  const [a,b]=G.open,ca=G.cards[a],cb=G.cards[b],els=[...$('#board').children];
  G.lock=true;
  if(ca.p===cb.p&&ca.kind!==cb.kind){
    setTimeout(()=>{els[a].classList.add('ok');els[b].classList.add('ok');G.open=[];G.lock=false;G.done++;$('#pr').textContent=G.done;
      if(G.done===G.total)$('#winbox').innerHTML='<div class="win"><h2>Você lembrou de tudo!</h2><p>'+G.moves+' jogadas para '+G.total+' pares.</p><br><button class="btn primary" data-act="again">Jogar de novo</button></div>'},450);
  }else setTimeout(()=>{els[a].classList.remove('up');els[b].classList.remove('up');G.open=[];G.lock=false},950);
}

/* ---------- matéria: player, resumo, formas ---------- */
async function mountPlayer(t){
  const box=$('#player');if(!box)return;
  const v=t.videos.find(x=>x.id===curVid)||t.videos[0];
  if(!v){box.style.background='transparent';box.style.border='0';box.innerHTML='<div class="noplay"><h2>Adicione suas videoaulas</h2><p>Cole um link do YouTube ou escolha um vídeo salvo no seu aparelho.</p></div>';return}
  box.style.background='';box.style.border='';
  if(v.kind==='yt'){
    box.innerHTML='<button class="ytface" data-act="yt" data-id="'+esc(v.ref)+'"><span class="pl">'+I.play+'</span><span>'+esc(v.title)+'</span><a href="https://www.youtube.com/watch?v='+esc(v.ref)+'" target="_blank" rel="noopener" data-stop>Abrir no YouTube</a></button>';
  }else if(v.kind==='file'){
    let blob=null;try{blob=await idb.get(v.ref)}catch(e){}
    if(!blob){box.innerHTML='<span>Arquivo de vídeo não encontrado neste aparelho.</span>';return}
    const u=URL.createObjectURL(blob);urls.push(u);box.innerHTML='<video controls playsinline preload="metadata" src="'+u+'"></video>';
  }else{
    box.innerHTML=/\.(mp4|webm|ogg|m4v)(\?|$)/i.test(v.ref)?'<video controls playsinline preload="metadata" src="'+esc(v.ref)+'"></video>':'<div class="ytface"><span>'+esc(v.title)+'</span><a href="'+esc(v.ref)+'" target="_blank" rel="noopener">Abrir link</a></div>';
  }
}
let saveT=0;
function mountTopic({t}){
  mountPlayer(t);
  const ed=$('#paper');ed.innerHTML=sanitize(t.summary);
  ed.addEventListener('input',()=>{clearTimeout(saveT);saveT=setTimeout(()=>{t.summary=ed.innerHTML;save()},350)});
  ed.addEventListener('blur',()=>{t.summary=ed.innerHTML;save()});
  mountShapes(t);
}
function mountShapes(t){
  const layer=$('#shapes'),pw=$('#pw');selShape=null;
  const html=sh=>'<div class="shape '+sh.k+'" data-id="'+sh.id+'" style="left:'+sh.x*100+'%;top:'+sh.y+'px;width:'+sh.w*100+'%;height:'+sh.h+'px"><span class="fill" style="background:'+esc(sh.c)+';'+(sh.c==='#ffffff'?'box-shadow:inset 0 0 0 3px #171f50;':'')+'"></span><i class="rs"></i><i class="del">×</i></div>';
  const draw=()=>{layer.innerHTML=t.shapes.map(html).join('');if(selShape){const e=layer.querySelector('[data-id="'+selShape+'"]');if(e)e.classList.add('sel')}};
  draw();
  mountShapes.add=k=>{
    const w=k==='square'?.18:.2,h=k==='square'?w*pw.clientWidth:w*pw.clientWidth*(k==='triangle'?.9:1);
    const sh={id:uid(),k,x:clamp(.15+Math.random()*.5,0,1-w),y:clamp(40+Math.random()*120,0,pw.clientHeight-h),w,h:Math.round(h),c:curInk};
    t.shapes.push(sh);selShape=sh.id;draw();save();
  };
  let drag=null;
  layer.onpointerdown=e=>{
    const el=e.target.closest('.shape');if(!el)return;
    const sh=t.shapes.find(s=>s.id===el.dataset.id);if(!sh)return;
    e.preventDefault();
    if(e.target.closest('.del')){t.shapes=t.shapes.filter(s=>s!==sh);selShape=null;draw();save();return}
    selShape=sh.id;layer.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));el.classList.add('sel');
    drag={sh,el,mode:e.target.closest('.rs')?'r':'m',x:e.clientX,y:e.clientY,s:{...sh}};
    el.setPointerCapture(e.pointerId);
  };
  layer.onpointermove=e=>{
    if(!drag)return;const W=pw.clientWidth,H=pw.clientHeight,{sh,el,s}=drag,dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(drag.mode==='m'){sh.x=clamp(s.x+dx/W,0,1-sh.w);sh.y=clamp(s.y+dy,0,H-sh.h)}
    else{sh.w=clamp(s.w+dx/W,.06,1-sh.x);sh.h=clamp(s.h+dy,30,H-sh.y)}
    el.style.left=sh.x*100+'%';el.style.top=sh.y+'px';el.style.width=sh.w*100+'%';el.style.height=sh.h+'px';
  };
  const end=()=>{if(drag){drag=null;save()}};
  layer.onpointerup=end;layer.onpointercancel=end;
}
document.addEventListener('pointerdown',e=>{if(selShape&&!e.target.closest('.shape')&&!e.target.closest('#ink')){selShape=null;document.querySelectorAll('.shape.sel').forEach(x=>x.classList.remove('sel'))}});

/* ---------- ações ---------- */
function cur(){const [n,id]=parse();return n==='livro'?findBook(id):findTopic(id)}
const nextColor=arr=>{const used=arr.map(x=>x.c);for(let i=0;i<PAL.length;i++)if(!used.includes(i))return i;return arr.length%PAL.length};
const A={
  go:el=>go(el.dataset.to),
  edit:()=>{editing=!editing;render(true)},
  async profile(){
    const r=await ask({title:'Seu perfil',text:'Tudo fica salvo só neste navegador, sem conta e sem internet. Para levar os dados a outro aparelho, exporte e importe o arquivo (vídeos e PDFs não vão junto).',
      fields:[{id:'name',label:'Como devo te chamar?',value:S.profile,ph:'Seu nome'}],
      extra:'<div class="row"><button type="button" class="btn ghost sm" data-exp>Exportar dados</button><label class="btn ghost sm">Importar<input type="file" accept="application/json,.json" hidden data-imp></label></div>',
      mount(f,done){
        f.querySelector('[data-exp]').onclick=()=>{try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='digibook-backup.json';a.click();toast('Backup gerado')}catch(e){toast('Não foi possível exportar')}};
        f.querySelector('[data-imp]').onchange=async ev=>{try{const d=JSON.parse(await ev.target.files[0].text());if(!d||!Array.isArray(d.books))throw 0;d.books.forEach(b=>b.subjects&&b.subjects.forEach(s=>s.topics&&s.topics.forEach(t=>t.summary=sanitize(t.summary))));S=d;S.profile=S.profile||'';save();done(null);editing=false;render();toast('Dados importados')}catch(e){toast('Arquivo inválido')}};
      }});
    if(r){S.profile=r.name.trim();save();render(true)}
  },
  async 'new-book'(){const r=await ask({title:'Novo DigiBook',fields:[{id:'n',label:'Nome (concurso, curso, vestibular)',ph:'Ex.: Concurso TRT'}],ok:'Criar'});if(r&&r.n.trim()){const b={id:uid(),title:r.n.trim(),c:nextColor(S.books),edital:null,subjects:[]};S.books.push(b);save();go('livro-'+b.id)}},
  async 'edit-book'(el){const b=findBook(el.dataset.id),r=await ask({title:'Renomear DigiBook',fields:[{id:'n',label:'Nome',value:b.title}]});if(r&&r.n.trim()){b.title=r.n.trim();save();render(true)}},
  async 'del-book'(el){const b=findBook(el.dataset.id);if(await confirmDel(b.title)){for(const s of b.subjects)for(const t of s.topics)for(const v of t.videos)if(v.kind==='file')idb.del(v.ref);if(b.edital){idb.del(b.edital.ref);idb.del(b.edital.ref+'t')}S.books=S.books.filter(x=>x!==b);save();render(true)}},
  'pick-edital':()=>$('#fEdital').click(),
  async 'open-edital'(){const b=cur();try{const blob=await idb.get(b.edital.ref);if(!blob)throw 0;const u=URL.createObjectURL(blob);if(!window.open(u,'_blank')){const a=document.createElement('a');a.href=u;a.download=b.edital.name;a.click()}}catch(e){toast('Não consegui abrir o PDF')}},
  async 'rm-edital'(){const b=cur();if(await confirmDel(b.edital.name)){idb.del(b.edital.ref);idb.del(b.edital.ref+'t');b.edital=null;save();render(true)}},
  async 'new-subj'(){const b=cur(),r=await ask({title:'Nova matéria',fields:[{id:'n',label:'Nome da matéria',ph:'Ex.: Direito Constitucional'}],ok:'Adicionar'});if(r&&r.n.trim()){b.subjects.push(mkSubj(r.n.trim(),nextColor(b.subjects)));save();render(true)}},
  async 'edit-subj'(el){const b=cur(),s=b.subjects.find(x=>x.id===el.dataset.id),r=await ask({title:'Renomear matéria',fields:[{id:'n',label:'Nome',value:s.name}]});if(r&&r.n.trim()){s.name=r.n.trim();save();render(true)}},
  async 'del-subj'(el){const b=cur(),s=b.subjects.find(x=>x.id===el.dataset.id);if(await confirmDel(s.name)){s.topics.forEach(t=>t.videos.forEach(v=>v.kind==='file'&&idb.del(v.ref)));b.subjects=b.subjects.filter(x=>x!==s);save();render(true)}},
  async 'new-topic'(el){const b=cur(),s=b.subjects.find(x=>x.id===el.dataset.id),r=await ask({title:'Novo conteúdo em '+s.name,fields:[{id:'n',label:'Nome do conteúdo',ph:'Ex.: Controle de constitucionalidade'}],ok:'Adicionar'});if(r&&r.n.trim()){s.topics.push(mkTopic(r.n.trim()));save();render(true)}},
  async 'edit-topic'(el){const b=cur();let f=null;b.subjects.forEach(s=>s.topics.forEach(t=>{if(t.id===el.dataset.id)f=t}));const r=await ask({title:'Renomear conteúdo',fields:[{id:'n',label:'Nome',value:f.name}]});if(r&&r.n.trim()){f.name=r.n.trim();save();render(true)}},
  async 'del-topic'(el){const b=cur();let s=null,f=null;b.subjects.forEach(x=>x.topics.forEach(t=>{if(t.id===el.dataset.id){s=x;f=t}}));if(await confirmDel(f.name)){f.videos.forEach(v=>v.kind==='file'&&idb.del(v.ref));s.topics=s.topics.filter(t=>t!==f);save();render(true)}},
  done(el){const {t}=cur();t.done=!t.done;save();el.classList.toggle('on',t.done);el.textContent=t.done?'Concluído ✓':'Marcar como concluído'},
  async 'vid-link'(){const {t}=cur(),r=await ask({title:'Adicionar videoaula',fields:[{id:'u',label:'Link do vídeo',ph:'https://youtu.be/...'},{id:'n',label:'Título (opcional)',ph:'Aula 1'}],ok:'Adicionar'});
    if(!r)return;const u=r.u.trim();if(!/^https?:\/\//i.test(u)){toast('Cole um link que comece com http');return}
    const y=ytId(u);t.videos.push({id:uid(),kind:y?'yt':'url',ref:y||u,title:r.n.trim()||'Aula '+(t.videos.length+1)});curVid=t.videos[t.videos.length-1].id;save();render(true)},
  'vid-file':()=>$('#fVideo').click(),
  pickvid(el){curVid=el.dataset.id;const {t}=cur();document.querySelectorAll('.vchip').forEach(c=>c.classList.toggle('on',c.querySelector('button').dataset.id===curVid));mountPlayer(t)},
  async delvid(el){const {t}=cur(),v=t.videos.find(x=>x.id===el.dataset.id);if(await confirmDel(v.title)){if(v.kind==='file')idb.del(v.ref);t.videos=t.videos.filter(x=>x!==v);if(curVid===v.id)curVid=null;save();render(true)}},
  yt(el){const p=$('#player');p.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(el.dataset.id)+'?autoplay=1&rel=0" title="Videoaula" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>'},
  lines(el){el.classList.toggle('on');$('#paper').classList.toggle('plain',!el.classList.contains('on'))},
  bold(){document.execCommand('bold')},
  ink(el){curInk=el.dataset.k;document.querySelectorAll('.dot').forEach(d=>d.classList.toggle('on',d===el));document.execCommand('styleWithCSS',false,true);document.execCommand('foreColor',false,curInk);
    if(selShape){const {t}=cur(),sh=t.shapes.find(s=>s.id===selShape);if(sh){sh.c=curInk;save();mountShapes(t)}}},
  shape(el){mountShapes.add(el.dataset.k)},
  tab(el){tab=el.dataset.k;G=null;render(true)},
  'mem-add'(){const {t}=cur();t.memory.push({id:uid(),t:'',d:''});save();render(true);const i=document.querySelectorAll('.mc input');i[i.length-1].focus()},
  async 'mem-del'(el){const {t}=cur();t.memory=t.memory.filter(c=>c.id!==el.dataset.id);save();render(true)},
  flip,
  again(){const {t}=cur();G=null;render(true)}
};
document.addEventListener('click',e=>{
  if(e.target.closest('[data-stop]'))return;
  const el=e.target.closest('[data-act]');if(!el||!A[el.dataset.act])return;
  A[el.dataset.act](el);
});
document.addEventListener('pointerdown',e=>{if(e.target.closest('#ink .dot,#ink .tb'))e.preventDefault()});
document.addEventListener('input',e=>{
  const el=e.target;if(!el.dataset||!el.dataset.f)return;
  const f=cur();const c=f&&f.t.memory.find(x=>x.id===el.dataset.id);if(c){c[el.dataset.f]=el.value;clearTimeout(saveT);saveT=setTimeout(save,300)}
});
$('#fEdital').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const b=cur();try{if(b.edital){idb.del(b.edital.ref);idb.del(b.edital.ref+'t')}const ref='e'+uid();await idb.put(ref,file);b.edital={name:file.name,ref};save();render(true);toast('Edital salvo')}catch(err){toast('Sem espaço ou armazenamento bloqueado')}
};
$('#fVideo').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const {t}=cur();try{const ref='v'+uid();await idb.put(ref,file);const v={id:uid(),kind:'file',ref,title:file.name.replace(/\.[^.]+$/,'')};t.videos.push(v);curVid=v.id;save();render(true);toast('Vídeo salvo neste aparelho')}catch(err){toast('Sem espaço ou armazenamento bloqueado')}
};

/* ---------- inicialização ---------- */
S.books.forEach(b=>b.subjects.forEach(s=>s.topics.forEach(t=>{t.summary=sanitize(t.summary);t.shapes=t.shapes||[];t.memory=t.memory||[];t.videos=t.videos||[]})));
render();
