"use strict";

/* ---------- leitura do edital ---------- */
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
function loadPdfjs(){
  if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
  return new Promise((ok,no)=>{const sc=document.createElement('script');sc.src=PDFJS+'pdf.min.js';sc.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js';ok(window.pdfjsLib)};sc.onerror=()=>no(new Error('lib'));document.head.append(sc)});
}
const tick=()=>new Promise(r=>setTimeout(r,0));
async function extractLines(blob,cb){
  const lib=await loadPdfjs();
  const pdf=await lib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise;
  const pages=[];
  for(let p=1;p<=pdf.numPages;p++){
    const pg=await pdf.getPage(p),tc=await pg.getTextContent(),lines=[];
    let cur='',y=null,px=0;
    const flush=()=>{const t=cur.replace(/\s+/g,' ').trim();if(t)lines.push(t);cur='';y=null};
    for(const it of tc.items){
      if(typeof it.str!=='string')continue;
      const yy=it.transform[5],xx=it.transform[4];
      if(y!==null&&Math.abs(yy-y)>3)flush();
      if(cur&&xx-px>1&&!/\s$/.test(cur)&&!/^\s/.test(it.str))cur+=' ';
      cur+=it.str;y=yy;px=xx+(it.width||0);
      if(it.hasEOL)flush();
    }
    flush();pages.push(lines);
    if(cb)cb(p,pdf.numPages);
    if(p%3===0)await tick();
  }
  pdf.destroy&&pdf.destroy();
  const freq={};pages.forEach(l=>new Set(l.filter(x=>x.length<90).map(norm)).forEach(k=>freq[k]=(freq[k]||0)+1));
  const lim=Math.max(4,pages.length*.3);
  let all=pages.flat().filter(x=>!(x.length<90&&freq[norm(x)]>=lim)&&!/^(p[aá]gina\s+)?\d+(\s*(de|\/)\s*\d+)?$/i.test(x));
  const out=[];
  for(const l of all){const last=out[out.length-1];if(last&&/[A-Za-zÀ-ÿ]-$/.test(last)&&/^[a-zà-ÿ]/.test(l))out[out.length-1]=last.slice(0,-1)+l;else out.push(l)}
  if(out.join('').length<200)throw new Error('scan');
  return out;
}
const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const SUBJ=/(portugu|matemat|raciocin|informat|conhecimentos? (gerais|basicos|especificos|tecnicos|pedagogicos)|legisla|direito|atualidades|nocoes|etica|ingles|espanhol|historia|geografia|fisica|quimica|biologia|redacao|administra|contabil|logica|estatistica|economia|eletric|mecanic|manutencao|seguranca do trabalho|saude|lingua|disciplina)/;
const BASIC=/(portugu|matemat|raciocin|informat|conhecimentos? (gerais|basicos)|legisla|atualidades|ingles|etica|nocoes de)/;
const SKIP=/^(conteudo|programa|prova|disciplina|anexo|bibliografia|edital|pagina|quadro|nivel|tabela|obs)/;
function upperish(s){const l=s.replace(/[^A-Za-zÀ-ÿ]/g,'');if(l.length<4)return false;return l.replace(/[^A-ZÀ-Þ]/g,'').length/l.length>.8}
const isHead=s=>{s=s.trim();return s.length>=4&&s.length<=90&&upperish(s)&&!/^\d+[.)]?\s/.test(s)};
function pretty(s){s=s.replace(/[:.\s]+$/,'').trim();if(!upperish(s))return s;const sm=/^(de|da|do|das|dos|e|em|para|a|o|com|na|no)$/;return s.toLowerCase().split(' ').map((w,i)=>i&&sm.test(w)?w:w.charAt(0).toUpperCase()+w.slice(1)).join(' ')}
function splitTopics(raw){
  let t=raw.join(' ').replace(/\s+/g,' ').trim();if(!t)return[];
  let parts=t.split(/(?:^|\s)\d{1,2}(?:\.\d{1,2}){0,2}[.)]?\s+(?=[A-ZÀ-Þ])/).filter(Boolean);
  parts=parts.flatMap(x=>x.split(/;\s*/));
  parts=parts.flatMap(x=>x.length>150?x.split(/\.\s+(?=[A-ZÀ-Þ])/):[x]);
  if(parts.length<=1&&t.length>150)parts=t.split(/,\s*/);
  const seen=new Set();
  return parts.map(x=>x.replace(/^[-•–·\s]+|[\s.;,:]+$/g,'').trim()).filter(x=>x.length>=3&&(seen.has(norm(x))?false:seen.add(norm(x)))).map(x=>x.length>160?x.slice(0,157)+'…':x).slice(0,60);
}
function parseSubjects(lines,from,to,skip){
  const out=[];let cur=null;
  for(let i=from;i<to;i++){
    const L=lines[i].trim();if(!L)continue;
    const n=norm(L),m=L.match(/^([^:]{3,80}?):\s*(.*)$/);
    if(m&&!/^\d/.test(m[1])&&m[1].trim().split(/\s+/).length<=9&&(upperish(m[1])||(SUBJ.test(norm(m[1]))&&(i===from||/[.;:!?]$/.test(lines[i-1].trim())&&!/\d[.)]$/.test(lines[i-1].trim()))))&&!SKIP.test(norm(m[1]))&&!(skip&&skip(norm(m[1])))){cur={name:pretty(m[1]),raw:[m[2]],at:i};out.push(cur);continue}
    if(isHead(L)){if(SKIP.test(n)||(skip&&skip(n))){cur=null;continue}cur={name:pretty(L),raw:[],at:i};out.push(cur);continue}
    if(cur)cur.raw.push(L);
  }
  return out.map(s=>({name:s.name,topics:splitTopics(s.raw),at:s.at})).filter(s=>s.topics.length);
}
function analyze(lines,cargo){
  const N=lines.map(norm);
  const toks=norm(cargo).split(/[^a-z0-9]+/).filter(w=>w.length>=3).map(w=>w.length>5?w.slice(0,-1):w);
  if(!toks.length)return null;
  const match=n=>toks.every(t=>n.includes(t));
  const endOf=i=>{
    const cap=Math.min(lines.length,i+700);
    const seen=new Set();
    for(let j=i+1;j<cap;j++){
      if(/^anexo\s+[ivxlc\d]+/.test(N[j]))return j;
      const nm=N[j].match(/^([^:]{3,60}):/);
      if(nm&&SUBJ.test(nm[1])){if(seen.has(nm[1].trim()))return j-(isHead(lines[j-1])&&!match(N[j-1])&&!seen.has(N[j-1].trim())?1:0);seen.add(nm[1].trim())}
      if(isHead(lines[j])&&SUBJ.test(N[j])){if(seen.has(N[j].trim()))return j;seen.add(N[j].trim())}
      if(isHead(lines[j])&&!SUBJ.test(N[j])&&!SKIP.test(N[j])&&!match(N[j])){
        let k=0;for(let q=j+1;q<Math.min(cap,j+5);q++)if((isHead(lines[q])&&SUBJ.test(N[q]))||(/^[^:]{3,60}:/.test(lines[q])&&SUBJ.test(N[q])))k++;
        if(k>0||/^(cargo|nivel|ensino|funcao)/.test(N[j]))return j;
      }
    }
    return cap;
  };
  let best=null;
  for(let i=0;i<lines.length;i++){
    if(N[i].length>=200||!match(N[i]))continue;
    const e=endOf(i);let score=0;
    for(let j=i+1;j<Math.min(e,i+80);j++){
      if(isHead(lines[j])&&SUBJ.test(N[j]))score+=2;
      else if(SUBJ.test(N[j])&&/^[^:]{3,70}:/.test(lines[j]))score+=1;
    }
    if(isHead(lines[i])||/^(cargo|area|funcao|emprego)/.test(N[i]))score+=1;
    if(!best||score>=best.score)best={i,score,end:e};
  }
  if(!best)return null;
  const end=best.end;
  const mine=parseSubjects(lines,best.i+1,end,match).map(s=>({...s,mine:true}));
  const have=new Set(mine.map(s=>norm(s.name)));
  const others=new Map();
  parseSubjects(lines,0,lines.length,match).forEach(s=>{
    const k=norm(s.name);
    if((s.at>=best.i&&s.at<end)||have.has(k)||!BASIC.test(k)||s.topics.length<2)return;
    const o=others.get(k);if(!o||o.topics.length<s.topics.length)others.set(k,{...s,mine:false});
  });
  return{subjects:[...mine,...[...others.values()].slice(0,10)],weak:best.score<2||!mine.length,excerpt:lines.slice(best.i,end).join('\n').slice(0,4000)};
}
async function reviewImport(b,cargo,res){
  const grp=(arr,off)=>arr.map(s=>{const i=s.idx;return'<div class="rv'+(s.mine?'':' off')+'"><div class="rvh"><input type="checkbox" name="c'+i+'"'+(s.mine?' checked':'')+' aria-label="Importar"><input class="nm" name="n'+i+'" value="'+esc(s.name)+'" aria-label="Nome da matéria"></div><textarea name="t'+i+'" rows="'+clamp(s.topics.length,3,8)+'" aria-label="Conteúdos">'+esc(s.topics.join('\n'))+'</textarea></div>'}).join('');
  res.subjects.forEach((s,i)=>s.idx=i);
  const mine=res.subjects.filter(s=>s.mine),oth=res.subjects.filter(s=>!s.mine);
  const hasS=b.subjects.length>0;
  const extra=(res.weak?'<div class="warn">Encontrei o cargo, mas não tenho certeza das matérias. Confira com o trecho do edital abaixo.</div>':'')+
    (mine.length?grp(mine):'<div class="warn">Nenhuma matéria encontrada no trecho do cargo.</div>')+
    (oth.length?'<h3>Matérias comuns achadas em outras partes do edital (marque as que valem para você)</h3>'+grp(oth):'')+
    '<details><summary>Ver trecho do edital</summary><pre>'+esc(res.excerpt)+'</pre></details>'+
    '<div class="radios"><label><input type="radio" name="mode" value="add"'+(hasS?' checked':'')+'> Adicionar às matérias que já tenho</label><label><input type="radio" name="mode" value="replace"'+(hasS?'':' checked')+'> Substituir as matérias atuais (apaga as atuais)</label></div>';
  const r=await ask({title:'Revise o que encontrei',text:'Cargo: <b>'+esc(cargo)+'</b>. Marque o que quer importar. Corrija os nomes e escreva um conteúdo por linha.',extra,ok:'Importar',wide:true});
  if(!r)return;
  const items=[];
  res.subjects.forEach((s,i)=>{if(r['c'+i]==null)return;const name=(r['n'+i]||'').trim(),tp=(r['t'+i]||'').split('\n').map(x=>x.trim()).filter(Boolean);if(name)items.push({name,tp})});
  if(!items.length){toast('Nada marcado para importar');return}
  if(r.mode==='replace'){b.subjects.forEach(s=>s.topics.forEach(t=>t.videos.forEach(v=>v.kind==='file'&&idb.del(v.ref))));b.subjects=[]}
  items.forEach(it=>{
    let s=b.subjects.find(x=>norm(x.name)===norm(it.name));
    if(!s){s=mkSubj(it.name,nextColor(b.subjects));b.subjects.push(s)}
    it.tp.forEach(n=>{if(!s.topics.some(t=>norm(t.name)===norm(n)))s.topics.push(mkTopic(n))});
  });
  save();render(true);toast(items.length+' matérias importadas');
}
A['read-edital']=async el=>{
  const b=cur(),inp=$('#cargo'),cargo=(inp.value||'').trim(),st=$('#dzs');
  if(!cargo){toast('Digite o cargo ou a área');inp.focus();return}
  b.cargo=cargo;save();st.className='dzs';el.disabled=true;
  try{
    let lines=null;
    try{const c=await idb.get(b.edital.ref+'t');if(c)lines=c.split('\n')}catch(e){}
    if(!lines){
      const blob=await idb.get(b.edital.ref);if(!blob)throw new Error('missing');
      st.textContent='Carregando o leitor de PDF…';
      lines=await extractLines(blob,(p,n)=>{st.textContent='Lendo o PDF… página '+p+' de '+n});
      idb.put(b.edital.ref+'t',lines.join('\n')).catch(()=>{});
    }
    st.textContent='Procurando “'+cargo+'” no edital…';await tick();
    const res=analyze(lines,cargo);
    st.textContent='';
    if(!res){st.className='dzs err';st.textContent='Não encontrei “'+cargo+'” no texto do edital. Tente outra palavra (por exemplo, só “eletro”) ou monte as matérias à mão.';return}
    await reviewImport(b,cargo,res);
  }catch(e){
    st.className='dzs err';
    st.textContent=e.message==='scan'?'Esse PDF parece ser uma imagem escaneada, sem texto para ler. Monte as matérias à mão.':e.message==='lib'?'Não consegui carregar o leitor de PDF. Confira a internet e tente de novo (só é preciso na primeira leitura).':e.message==='missing'?'O arquivo do edital não está mais neste aparelho. Anexe de novo.':'Não consegui ler este PDF. Ele pode estar protegido. Monte as matérias à mão.';
  }finally{el.disabled=false}
};
document.addEventListener('input',e=>{if(e.target.id==='cargo'){const b=cur();if(b){b.cargo=e.target.value;save()}}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='cargo'){e.preventDefault();A['read-edital']($('[data-act=read-edital]'))}});
