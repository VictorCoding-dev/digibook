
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
  const freq={};const nk=x=>norm(x).replace(/\d+/g,'#');pages.forEach(l=>new Set(l.filter(x=>x.length<90).map(nk)).forEach(k=>freq[k]=(freq[k]||0)+1));
  const lim=Math.max(4,pages.length*.3);
  let all=pages.flat().filter(x=>!(x.length<90&&freq[nk(x)]>=lim)&&!/^(p[aá]gina\s+)?\d+(\s*(de|\/)\s*\d+)?$/i.test(x));
  const out=[];
  for(const l of all){const last=out[out.length-1];if(last&&/[A-Za-zÀ-ÿ]-$/.test(last)&&/^[a-zà-ÿ]/.test(l))out[out.length-1]=last.slice(0,-1)+l;else out.push(l)}
  if(out.join('').length<200)throw new Error('scan');
  return out;
}
/* Analisador de editais: lê as linhas do PDF e devolve matérias básicas e específicas por cargo. */
const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const STOP=new Set(['de','da','do','das','dos','e','em','para','com','na','no','a','o','as','os','ao','à','às','ou','por','sobre']);
const letters=s=>s.replace(/[^A-Za-zÀ-ÿ]/g,'');
function upperish(s){const l=letters(s);if(l.length<4)return false;return l.replace(/[^A-ZÀ-Þ]/g,'').length/l.length>.8}
const isHead=s=>{s=s.trim();return s.length>=4&&s.length<=120&&upperish(s)&&!/^\d+[.)]?\s/.test(s)&&!/[.;]$/.test(s)};
function pretty(s){
  s=s.replace(/\s+/g,' ').replace(/^[\s\-–:.]+|[\s:;.,\-–]+$/g,'').trim();
  if(!upperish(s))return s;
  const keep=/^(ABNT|NBR|ISO|NR|CLP|CNEN|SUS|TI|LGPD|SPDA|CC|CA|EPI|EPC|ESG|PGR|PCMSO|AEE|II|III|IV|SST|RH|CTB|CLT|CF|CNC|PLC|IHM|MARPOL|ANSN|INB|CIPA)$/;
  return s.toLowerCase().split(' ').map((w,i)=>{const u=w.toUpperCase();if(/\d/.test(w)||keep.test(u.replace(/[^A-ZÀ-Þ]/g,'')))return u;if(i&&STOP.has(w))return w;return w.split('-').map(p=>p.charAt(0).toUpperCase()+p.slice(1)).join('-')}).join(' ');
}
const cleanName=s=>s.replace(/\((?:\d+\s*h|\d+\s*horas?)\)/gi,'').replace(/\s+/g,' ').replace(/^[\s\-–:.]+|[\s:;.,\-–]+$/g,'').trim();
const coreName=s=>norm(s).replace(/\([^)]*\)/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
const words=s=>coreName(s).split(' ').filter(w=>w&&!STOP.has(w));
const stem=w=>w.length>5?w.slice(0,-1):w;
const base=w=>w.length>4?w.replace(/s$/,''):w;

/* ---------- 1. localizar a região do conteúdo programático ---------- */
function findRegion(lines){
  const N=lines.map(norm);
  const annex=[];
  for(let i=0;i<lines.length;i++)if(/^anexo\s+[ivxlc\d]+\s*([-–—:.]|$)/.test(N[i]))annex.push(i);
  let best=null;
  for(const a of annex){
    const t=N[a]+' '+(N[a+1]||'');
    if(/conteudos?\s+programaticos?|programa\s+das\s+provas|conteudo\s+das\s+provas/.test(t)){
      const next=annex.find(x=>x>a+1);const end=next==null?lines.length:next;
      if(!best||end-a>best.end-best.start)best={start:a,end};
    }
  }
  if(best)return best;
  // sem anexo: procura "MÓDULO I"/"CONHECIMENTOS BÁSICOS" como ponto de partida
  for(let i=0;i<lines.length;i++)if(/^(modulo\s+i\b|conhecimentos\s+(basicos|gerais)\s*$)/.test(N[i]))return{start:i,end:lines.length};
  return null;
}

/* ---------- 2. quebrar linhas em fragmentos (rótulos no meio da linha) ---------- */
function explode(line){
  const re=/(^|[;.]\s+)([A-ZÀ-Þ][^:;.]{2,88}):\s+(?=\S)/g;let m;const cuts=[];
  while((m=re.exec(line))){
    const lead=m[1],label=m[2],at=m.index+lead.length;
    if(lead&&/\d\.\s*$/.test(line.slice(0,m.index+1)))continue;      // "2. CIRCUITOS": o ponto é de numeração
    const rest=line.slice(m.index+m[0].length);
    if(/^\d/.test(label)||label.trim().split(/\s+/).length>10)continue;
    if(!(/^\d/.test(rest)||(at===0&&upperish(label))))continue;
    cuts.push(at);
  }
  if(!cuts.length)return[{t:line}];
  const out=[];
  if(cuts[0]>0)out.push({t:line.slice(0,cuts[0]).trim(),plain:true});
  cuts.forEach((c,i)=>out.push({t:line.slice(c,i+1<cuts.length?cuts[i+1]:undefined).trim(),lab:true,mid:c>0}));
  return out.filter(x=>x.t);
}
function labelOf(frag){
  const m=frag.match(/^([^:.;]{2,90}):\s*(.*)$/);return m?{label:m[1].trim(),rest:m[2]}:null;
}

/* ---------- 3. itens / tópicos ---------- */
function splitItems(text){
  text=text.replace(/\s+/g,' ').trim();if(!text)return[];
  // numeração sequencial 1, 2, 3… (aceita começar em 1 ou 2)
  const marks=[];let exp=null;
  const re=/(^|[\s.;)])(\d{1,2})[.)]?\s+(?=[A-ZÀ-Þ])/g;let m;
  while((m=re.exec(text))){
    const n=+m[2];
    if(m[1]==='.'&&/\d/.test(text[m.index-1]||''))continue;
    if(exp==null?(n===1||n===2):n===exp){marks.push({n,at:m.index+m[1].length,end:m.index+m[0].length});exp=n+1}
  }
  if(marks.length&&marks[0].at>250)marks.length=0;
  let items=[];
  if(marks.length>=2||(marks.length===1&&marks[0].n===1&&marks[0].at===0)){
    if(marks[0].at>0&&marks[0].n===2)items.push(...text.slice(0,marks[0].at).split(/\.\s+(?=[A-ZÀ-Þ])/));
    marks.forEach((k,i)=>items.push(text.slice(k.end,i+1<marks.length?marks[i+1].at:text.length)));
  }else{
    const t2=text.replace(/([.;])\s+([A-ZÀ-Þ][A-ZÀ-Þ0-9 ,\/\-–()]{5,}:\s)/g,'$1\u0001$2');
    items=t2.split(/\u0001|;\s+|\.\s+(?=[A-ZÀ-Þ])/);
    if(items.length<=1&&text.length>150)items=text.split(/,\s+/);
  }
  if(items.length<=2&&items.join('').length>300)items=items.flatMap(it=>it.length>300?it.split(/;\s+/):[it]);
  const seen=new Set(),out=[];
  for(let it of items){
    it=it.replace(/^\d+(?:\.\d+)*[.)]?\s+(?=[A-ZÀ-Þa-zà-þ])/,'').replace(/^[-•–·\s]+|[\s.;,]+$/g,'').trim();
    if(it.length<3)continue;
    let name=it,detail='';
    const lm=it.match(/^([^:]{3,90}):\s+(.+)$/);
    if(lm&&!/^\d/.test(lm[1])){name=lm[1];detail=lm[2]}
    else{
      const sm=it.match(/^([^;]{3,110});\s+(.+)$/);
      const sub=it.search(/\s\d{1,2}\.\d{1,2}\.?\s/);
      const st=it.length>60?it.search(/\.\s+(?=[A-ZÀ-Þ])/):-1;
      if(sm){name=sm[1];detail=it}
      else if(sub>3){name=it.slice(0,sub);detail=it}
      else if(st>8){name=it.slice(0,st);detail=it}
    }
    name=pretty(name.replace(/[.:]+$/,''));
    name=name.charAt(0).toUpperCase()+name.slice(1);
    if(name.length>110){detail=detail||it;name=name.slice(0,107).replace(/\s+\S*$/,'')+'…'}
    const k=norm(name);if(seen.has(k))continue;seen.add(k);
    out.push({n:name,d:detail});
    if(out.length>=80)break;
  }
  return out;
}

/* ---------- 4. máquina de estados ---------- */
function splitTop(s,seps){
  const out=[];let d=0,cur='';
  for(const ch of s){if(ch==='(')d++;if(ch===')')d--;if(d<=0&&seps.includes(ch)){out.push(cur);cur=''}else cur+=ch}
  out.push(cur);return out;
}
function parseCargoList(s){
  let parts=splitTop(s,['/',',',';']).map(x=>x.trim()).filter(Boolean);
  if(parts.length){
    let last=parts[parts.length-1].replace(/^e\s+/i,'');
    parts[parts.length-1]=last;
    const m=last.match(/^(.+?)\s+e\s+([A-ZÀ-Þ].*)$/);
    if(parts.length>1&&m&&!/[–-]/.test(m[1])&&m[1].split(/\s+/).length<=4&&m[2].split(/\s+/).length<=4){parts.splice(parts.length-1,1,m[1],m[2])}
  }
  return parts.map(cleanName).filter(x=>x.length>=3);
}
function isStructural(L){
  const n=norm(L);
  if(/^nivel\s+(superior|medio|tecnico|fundamental|intermediario)/.test(n))return true;
  if(/^modulo\s+(i{1,3}|[12])\b/.test(n))return true;
  if(/^conhecimentos\s+(basicos|gerais|especificos)\s*$/.test(n))return true;
  if(/^cargos?\s*:/.test(n)||/^enfase\s+\d+\s*[:\-–]/.test(n))return true;
  return isHead(L)||(/:$/.test(L)&&isHead(L.replace(/:$/,''))&&L.length<120);
}
const startsUpperLabel=L=>/^[A-ZÀ-Þ][A-ZÀ-Þ0-9 ,\/\-–()ªº]{4,80}:\s+\S/.test(L)&&upperish(L.split(':')[0]);
function prepass(raw){
  const out=[];let plain=false;
  for(const l0 of raw){
    const l=l0.trim();if(!l)continue;
    if(isStructural(l)){out.push(l);plain=false;continue}
    if(plain&&!startsUpperLabel(l))out[out.length-1]+=' '+l;else{out.push(l);plain=true}
  }
  return out;
}
function parseSyllabus(rawLines,from,to){
  const lines=prepass(rawLines.slice(from,to));from=0;to=lines.length;
  const N=lines.map(norm);
  const blocks=[],owners=[];
  let nivel=null,module=null,owner=null,scope=null,cur=null,tail='';
  let knownUnits=[];
  const hasEnfase=lines.slice(from,to).some(l=>/^[êe]nfase\s+\d+\s*[:\-–]/i.test(l));
  const hasDirective=lines.slice(from,to).some(l=>/^cargos?\s*:/i.test(l));
  const nivelIdx=()=>nivel?nivel.idx:-1;
  let nivelCount=0;
  const ownerRec=(names,kind)=>{names.forEach(n=>owners.push({name:n,nivel:nivel?nivel.title:null,nivelIdx:nivelIdx(),kind}));};
  const start=(name,raw,extra)=>{
    cur={name:pretty(name),raw:raw?[raw]:[],module,owner:owner?owner.slice():null,scope:scope?scope.slice():null,nivel:nivel?nivel.title:null,nivelIdx:nivelIdx(),nivelCargos:nivel?nivel.cargos:[],...(extra||{})};
    blocks.push(cur);tail=raw||'';
  };
  const matchKnown=h=>{
    const hw=words(h).map(base);if(!hw.length)return null;let best=null;
    for(const k of knownUnits){
      const kw=words(k).map(base);if(!kw.length)continue;
      const inter=kw.filter(w=>hw.includes(w)).length;
      if(inter/kw.length<.8||kw[0]!==hw[0])continue;
      const exact=coreName(h)===coreName(k)||kw.length===hw.length&&inter===kw.length;
      const sc=inter/Math.max(kw.length,hw.length)+(exact?1:0);
      if(!best||sc>best.sc)best={name:k,sc,extra:hw.length>kw.length&&!exact};
    }
    if(!best||best.sc<.5)return null;
    return best.extra?cleanName(h.replace(/:$/,'')):best.name;
  };
  for(let i=from;i<to;i++){
    let L=lines[i].trim();if(!L)continue;
    const n=N[i];
    // nível
    if(/^nivel\s+(superior|medio|tecnico|fundamental|intermediario)/.test(n)&&L.length<400){
      let t=L,j=i;
      const depth=s=>(s.match(/\(/g)||[]).length-(s.match(/\)/g)||[]).length;
      while(depth(t)>0&&j+1<to&&j<i+4){j++;t+=' '+lines[j].trim()}
      const pm=t.match(/^([^(]*)\((.*)\)\s*[.:]?\s*$/)||t.match(/^([^(]*)\((.*)$/);
      i=j;
      nivelCount++;
      nivel={title:pretty((pm?pm[1]:t).replace(/\s+/g,' ')),cargos:pm?parseCargoList(pm[2]):[],idx:nivelCount};
      knownUnits=nivel.cargos;module=null;owner=null;scope=null;cur=null;
      if(nivel.cargos.length)ownerRec(nivel.cargos,'nivel');
      continue;
    }
    // módulo
    let mm=n.match(/^modulo\s+(i{1,3}|[12])\b(.*)$/)||n.match(/^conhecimentos\s+(basicos|gerais|especificos)\b(.*)$/);
    if(mm&&L.length<140&&(upperish(L)||/^m[oó]dulo/i.test(L))&&(/^modulo/.test(n)||!letters(mm[2]||'').length)){
      const isBasic=/basicos|gerais/.test(n)&&!/especificos/.test(n)||(/^modulo\s+(i|1)\b/.test(n)&&!/especificos/.test(n));
      module=isBasic?'basic':'specific';
      owner=null;scope=null;cur=null;
      const rem=cleanName(L.replace(/^m[oó]dulo\s+(i{1,3}|[12])\b/i,'').replace(/conhecimentos\s+(b[áa]sicos|gerais|espec[íi]ficos)/i,'').replace(/^[\s\-–:]+|[\s\-–:]+$/g,''));
      if(module==='specific'&&letters(rem).length>=4&&!/^[ivx\d\s]+$/i.test(rem)){owner=[pretty(rem)];ownerRec(owner,'module');}
      continue;
    }
    // CARGO(S): lista
    const dm=L.match(/^CARGOS?\s*:\s*(.+)$/i);
    if(dm){
      let t=dm[1],j=i;
      while(j+1<to&&upperish(lines[j+1])&&(/\/\s*$/.test(t)||/,\s*$/.test(t)||/\//.test(lines[j+1]))&&lines[j+1].length<160&&!/^CARGOS?\s*:/i.test(lines[j+1])){j++;t+=' '+lines[j].trim()}
      i=j;
      const names=parseCargoList(t).map(pretty);
      if(module==='basic'||module==null&&!owner){scope=names;if(module==null)module='basic'}
      else{owner=names;ownerRec(names,'cargo');}
      cur=null;continue;
    }
    // ÊNFASE N: NOME
    const em=L.match(/^[ÊE]NFASE\s+\d+\s*[:\-–]\s*(.+)$/i);
    if(em){owner=[pretty(cleanName(em[1]))];ownerRec(owner,'enfase');if(module==null)module='specific';cur=null;continue}
    // título isolado em maiúsculas
    if(isHead(L)||(/:$/.test(L)&&isHead(L.replace(/:$/,''))&&L.length<120)){
      const H=L.replace(/:$/,'').trim();
      if(/^(conteudos?|programa|prova|disciplina|anexo|bibliografia|edital|pagina|quadro|tabela|obs|observa)/.test(norm(H)))continue;
      if(module==='specific'||module==null){
        const kn=matchKnown(H);
        if(kn){owner=[pretty(cleanName(kn))];ownerRec(owner,'known');if(module==null)module='specific';cur=null;continue}
        if(!hasEnfase&&!hasDirective&&!knownUnits.length&&module==='specific'){
          // cada título é um cargo, com o texto logo abaixo
          owner=[pretty(cleanName(H))];ownerRec(owner,'heading');start(H,'',{asOwner:true});continue;
        }
      }
      if(module==null)module=(/portugu|matemat|raciocin|ingles|informat|legisla|conhecimentos de normas/.test(n)?'basic':'specific');
      start(H,'');continue;
    }
    // fragmentos com rótulo no começo ou no meio
    const frags=explode(L);
    for(let f=0;f<frags.length;f++){
      const fr=frags[f];
      const lb=fr.plain?null:labelOf(fr.t);
      let isLabel=false;
      if(lb&&!/^\d/.test(lb.label)&&lb.label.split(/\s+/).length<=10){
        const ended=!cur||!tail||/[.;!?]$/.test(tail)&&!/\d[.)]$/.test(tail);
        if(fr.lab&&fr.mid)isLabel=true;
        else if(fr.lab)isLabel=ended;
        else isLabel=ended&&upperish(lb.label)&&!/^(obs|nota|art|lei|decreto)/.test(norm(lb.label));
      }
      if(isLabel){
        if(module==null)module=/portugu|matemat|raciocin|ingles|informat|legisla|nocoes/.test(norm(lb.label))?'basic':'specific';
        // rótulo que casa com unidade conhecida (ex.: "PROFESSOR A – TRADUTOR E INTÉRPRETE DE LIBRAS:")
        const kn=module==='specific'?matchKnown(lb.label):null;
        if(kn&&!lb.rest){owner=[pretty(cleanName(kn))];ownerRec(owner,'known');cur=null;continue}
        start(lb.label,lb.rest);
      }else{
        if(!cur){
          if(module==='specific'&&owner){start(owner[0],fr.t,{asOwner:true})}
          else if(module==='basic'&&scope&&scope.length){/* texto solto sob CARGOS: */}
          continue;
        }
        cur.raw.push(fr.t);tail=fr.t;
      }
    }
  }
  const out=blocks.map(b=>({...b,items:splitItems(b.raw.join(' '))})).filter(b=>b.items.length||b.asOwner);
  return{blocks:out,owners};
}

/* ---------- 5. escolher o cargo ---------- */
function rank(query,name){
  const qw=words(query),nw=words(name);if(!qw.length||!nw.length)return 0;
  const ok=qw.every(q=>nw.some(w=>q.length<=1?w===q:w.startsWith(stem(q))||stem(w)===stem(q)));
  if(!ok)return 0;
  if(coreName(query)===coreName(name))return 4;
  if(qw.length===nw.length)return 3;
  return 2-Math.min(.9,(nw.length-qw.length)*.1);
}
function analyze(lines,cargoQuery,pick){
  const reg=findRegion(lines);
  if(!reg)return{status:'nosyllabus'};
  const {blocks,owners}=parseSyllabus(lines,reg.start,reg.end);
  if(!blocks.length)return{status:'nosyllabus'};
  // candidatos
  const seen=new Map();
  owners.forEach(o=>{const k=coreName(o.name);if(k&&!seen.has(k))seen.set(k,o)});
  const all=[...seen.values()];
  let cands=all.map(o=>({o,r:rank(cargoQuery,o.name)})).filter(x=>x.r>0).sort((a,b)=>b.r-a.r);
  if(pick){const p=all.find(o=>coreName(o.name)===coreName(pick));if(p)cands=[{o:p,r:9}]}
  if(!cands.length)return{status:'notfound',available:all.map(o=>o.name).slice(0,200)};
  const top=cands[0].r;
  if(!pick&&top<3&&cands.length>1)return{status:'ambiguous',options:cands.slice(0,30).map(c=>c.o.name)};
  const chosen=cands[0].o;
  const key=coreName(chosen.name);
  const isOwner=b=>b.owner&&b.owner.some(n=>coreName(n)===key);
  const specific=blocks.filter(b=>b.module==='specific'&&isOwner(b));
  if(!specific.length&&!pick){
    const fam=all.filter(o=>coreName(o.name).startsWith(key+' ')&&blocks.some(b=>b.owner&&b.owner.some(n=>coreName(n)===coreName(o.name))));
    if(fam.length)return{status:'ambiguous',options:fam.map(o=>o.name)};
  }
  const nIdx=specific.length?specific[0].nivelIdx:chosen.nivelIdx;
  const basicsAll=blocks.filter(b=>b.module==='basic');
  const scopedOK=b=>!b.scope||b.scope.some(n=>rank(chosen.name,n)>=3||coreName(n)===key||rank(n,chosen.name)>=3);
  let basics=basicsAll.filter(b=>scopedOK(b)&&(b.nivelIdx===-1||nIdx===-1||b.nivelIdx===nIdx));
  const merge=arr=>{const m=new Map();arr.filter(b=>b.items.length).forEach(b=>{const k=norm(b.name);if(!m.has(k))m.set(k,{name:b.name,items:[...b.items],asOwner:b.asOwner});else{const e=m.get(k),have=new Set(e.items.map(x=>norm(x.n)));b.items.forEach(x=>{if(!have.has(norm(x.n)))e.items.push(x)})}});return[...m.values()]};
  const spec=merge(specific).map(b=>b.asOwner&&b.name.toLowerCase()===chosen.name.toLowerCase()?{...b,name:'Conhecimentos específicos',items:b.items}:b);
  return{status:'ok',cargo:chosen.name,nivel:chosen.nivel,basic:merge(basics),specific:spec,
    weak:!spec.length,candidates:cands.slice(1,12).map(c=>c.o.name)};
}

async function reviewImport(b,cargo,res){
  const groups=[['Conhecimentos básicos',res.basic,'basic'],['Conhecimentos específicos',res.specific,'specific']];
  const flat=[];groups.forEach(([t,arr,g])=>arr.forEach(s=>flat.push({...s,grp:g})));
  flat.forEach((s,i)=>s.idx=i);
  const card=s=>'<div class="rv"><div class="rvh"><input type="checkbox" name="c'+s.idx+'" checked aria-label="Importar"><input class="nm" name="n'+s.idx+'" value="'+esc(s.name)+'" aria-label="Nome da matéria"></div><textarea name="t'+s.idx+'" rows="'+clamp(s.items.length,3,8)+'" aria-label="Conteúdos">'+esc(s.items.map(x=>x.n).join('\n'))+'</textarea></div>';
  const sect=groups.map(([t,arr,g])=>arr.length?'<h3>'+t+(g==='basic'?' (valem para vários cargos)':' de '+esc(res.cargo))+'</h3>'+flat.filter(s=>s.grp===g).map(card).join(''):'<h3>'+t+'</h3><div class="warn">Não encontrei '+(g==='basic'?'matérias básicas':'matérias específicas')+' para este cargo.</div>').join('');
  const hasS=b.subjects.length>0;
  const alt=res.candidates&&res.candidates.length?'<label>Não é este cargo? Trocar para<select name="alt"><option value="">Manter “'+esc(res.cargo)+'”</option>'+res.candidates.map(c=>'<option>'+esc(c)+'</option>').join('')+'</select></label>':'';
  const extra=(res.weak?'<div class="warn">Achei o cargo, mas não tenho certeza das matérias. Confira com o trecho do edital abaixo.</div>':'')+sect+alt+
    '<details><summary>Ver trecho do edital</summary><pre>Cargo identificado: '+esc(res.cargo)+(res.nivel?' ('+esc(res.nivel)+')':'')+'</pre></details>'+
    '<div class="radios"><label><input type="radio" name="mode" value="add"'+(hasS?' checked':'')+'> Adicionar às matérias que já tenho</label><label><input type="radio" name="mode" value="replace"'+(hasS?'':' checked')+'> Substituir as matérias atuais (apaga as atuais)</label></div>';
  const r=await ask({title:'Revise o que encontrei',text:'Cargo identificado: <b>'+esc(res.cargo)+'</b>'+(res.nivel?' · '+esc(res.nivel):'')+'. Desmarque o que não quer, corrija os nomes e escreva um conteúdo por linha.',extra,ok:'Importar',wide:true});
  if(!r)return;
  if(r.alt)return{again:r.alt};
  const items=[];
  flat.forEach(s=>{if(r['c'+s.idx]==null)return;const name=(r['n'+s.idx]||'').trim(),tp=(r['t'+s.idx]||'').split('\n').map(x=>x.trim()).filter(Boolean);
    if(!name||!tp.length)return;
    const det=new Map(s.items.filter(x=>x.d).map(x=>[x.n,x.d]));
    items.push({name,grp:s.grp,tp:tp.map(n=>({n,d:det.get(n)||''}))})});
  if(!items.length){toast('Nada marcado para importar');return}
  if(r.mode==='replace'){b.subjects.forEach(s=>s.topics.forEach(t=>t.videos.forEach(v=>v.kind==='file'&&idb.del(v.ref))));b.subjects=[]}
  items.forEach(it=>{
    let s=b.subjects.find(x=>norm(x.name)===norm(it.name));
    if(!s){s=mkSubj(it.name,nextColor(b.subjects));s.grp=it.grp;b.subjects.push(s)}
    it.tp.forEach(x=>{if(s.topics.some(t=>norm(t.name)===norm(x.n)))return;const t=mkTopic(x.n);if(x.d)t.summary='<div><i>Do edital:</i> '+esc(x.d)+'</div>';s.topics.push(t)});
  });
  b.cargoRes=res.cargo;save();render(true);toast(items.length+' matérias importadas');
  return{done:true};
}
const similar=(q,names)=>{const qs=norm(q).split(/[^a-z0-9]+/).filter(w=>w.length>=4).map(w=>w.slice(0,4));return names.filter(n=>qs.some(p=>norm(n).includes(p)))};
A['read-edital']=async(el,forced)=>{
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
    let pick=forced||null,res;
    for(let guard=0;guard<4;guard++){
      res=analyze(lines,cargo,pick);
      if(res.status==='ambiguous'){
        const r=await ask({title:'Qual destes?',text:'Encontrei mais de um cargo ou área parecido com “'+esc(cargo)+'”.',ok:'Continuar',
          extra:'<div class="radios">'+res.options.map((o,i)=>'<label><input type="radio" name="opt" value="'+esc(o)+'"'+(i?'':' checked')+'> '+esc(o)+'</label>').join('')+'</div>'});
        if(!r){st.textContent='';return}
        pick=r.opt;continue;
      }
      if(res.status!=='ok')break;
      st.textContent='';
      const out=await reviewImport(b,pick?pick:cargo,res);
      if(out&&out.again){pick=out.again;continue}
      return;
    }
    st.textContent='';
    if(res.status==='nosyllabus'){st.className='dzs err';st.textContent='Não achei o conteúdo programático neste PDF. Ele pode ser só um quadro de vagas ou uma parte do edital. Anexe o edital completo.';return}
    if(res.status==='notfound'){
      st.className='dzs err';
      const sim=similar(cargo,res.available),rest=res.available.filter(n=>!sim.includes(n));
      st.innerHTML='Não encontrei “'+esc(cargo)+'” no conteúdo programático. '+(sim.length?'Parecidos:':'Cargos e áreas encontrados neste edital:')+'<div class="sgs">'+(sim.length?sim:rest).slice(0,40).map(n=>'<button type="button" class="chip sg" style="--c:var(--yellow)" data-act="pickcargo" data-n="'+esc(n)+'">'+esc(n)+'</button>').join('')+'</div>'+(sim.length&&rest.length?'<button type="button" class="chip add" style="--c:var(--yellow);margin-top:8px" data-act="allcargos">Ver todos ('+res.available.length+')</button>':'');
      st.dataset.all=JSON.stringify(res.available);
    }
  }catch(e){
    st.className='dzs err';
    st.textContent=e.message==='scan'?'Esse PDF parece ser uma imagem escaneada, sem texto para ler. Monte as matérias à mão.':e.message==='lib'?'Não consegui carregar o leitor de PDF. Confira a internet e tente de novo (só é preciso na primeira leitura).':e.message==='missing'?'O arquivo do edital não está mais neste aparelho. Anexe de novo.':'Não consegui ler este PDF. Ele pode estar protegido. Monte as matérias à mão.';
  }finally{el.disabled=false}
};
A.pickcargo=el=>{$('#cargo').value=el.dataset.n;A['read-edital']($('[data-act=read-edital]'))};
A.allcargos=()=>{const st=$('#dzs');const all=JSON.parse(st.dataset.all||'[]');st.querySelector('.sgs').innerHTML=all.map(n=>'<button type="button" class="chip sg" style="--c:var(--yellow)" data-act="pickcargo" data-n="'+esc(n)+'">'+esc(n)+'</button>').join('');st.querySelector('.add')?.remove()};
document.addEventListener('input',e=>{if(e.target.id==='cargo'){const b=cur();if(b){b.cargo=e.target.value;save()}}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='cargo'){e.preventDefault();A['read-edital']($('[data-act=read-edital]'))}});
S.books.forEach(b=>b.subjects.forEach(s=>s.topics.forEach(t=>{t.summary=sanitize(t.summary);t.shapes=t.shapes||[];t.memory=t.memory||[];t.videos=t.videos||[]})));
render();
