/* Scheda: sezione Allergie e intolleranze */
(function(){
const base=schedaTab;
schedaTab=function(s,atleta){
  base(s,atleta);
  const bar=document.querySelector('#out .stabs');if(!bar)return;
  const id=s.persona.id,btn=document.createElement('button'),box=document.createElement('div');
  btn.textContent='Allergie';bar.append(btn);box.hidden=true;box.innerHTML=LD();$('#out').append(box);
  btn.onclick=()=>{SCT='Allergie';bar.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===btn));
    for(let e=bar.nextElementSibling;e;e=e.nextElementSibling)e.hidden=e!==box};
  bar.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b!==btn){box.hidden=true;btn.classList.remove('on')}});
  if(SCT==='Allergie')btn.click();
  carica(id,btn,box);
};
async function carica(id,btn,box){
  try{
    const d=(await post({action:'allergie',op:'scheda',id})).data;
    if(!box.isConnected)return;
    const grave=d.voci.some(v=>v['Gravità']==='Grave');
    btn.innerHTML='Allergie'+(d.voci.length?` <i class="${grave?'r':''}"></i>`:'');
    const h=document.querySelector('#out h2');
    let w=h&&h.querySelector('.alw');if(w)w.remove();
    if(grave&&h)h.insertAdjacentHTML('beforeend',' <span class="b r alw">⚠ Allergia grave</span>');
    const nomeG=i=>(d.genitori.find(g=>g.id===i)||{}).nome||'';
    const ref=d.genitori.filter(g=>g.referente),chi=ref.length?ref:d.genitori;
    const tel=chi.map(g=>`${esc(g.nome)} <a href="tel:${esc(g.cell.replace(/[^\d+]/g,''))}">${esc(g.cell)}</a>`).join(' · ');
    box.innerHTML=`<h3>Allergie e intolleranze${d.puo?'<button class="mini" data-n>+ Aggiungi</button>':''}</h3>`
      +(d.voci.length?d.voci.map((v,i)=>{const scad=v['Da riconfermare entro'];return `<div class="card" style="padding:10px 14px;margin-bottom:8px">
        <b>${esc(v['Tipo'])}: ${esc(v['Sostanza'])}</b> <span class="b ${v['Gravità']==='Grave'?'r':v['Gravità']==='Moderata'?'o':'k'}">${esc(v['Gravità'])}</span>
        <div style="white-space:pre-wrap">${esc(v['Reazione e cosa fare'])}</div>
        ${v['Farmaco salvavita']?`<div>Farmaco salvavita: <b>${esc(v['Farmaco salvavita'])}</b></div>`:''}
        <div>Chiamare: ${tel||'nessun genitore collegato'}</div>
        <div class="hint">${v['Segnalato da']?'Segnalato da '+esc(nomeG(v['Segnalato da']))+' ':''}${fd(v['Data segnalazione'])}${scad?' · riconfermare entro '+fd(scad)+(scad<iToday()?' <span class="b r">SCADUTA</span>':''):''}</div>
        ${d.puo?`<button class="mini" data-e="${i}">✏️</button><button class="mini d" data-d="${i}">🗑</button>`:''}</div>`}).join('')
      :'<div class="card"><p>Nessuna allergia registrata.</p></div>');
    const ricarica=()=>carica(id,btn,box);
    if(box.querySelector('[data-n]'))box.querySelector('[data-n]').onclick=()=>modulo(id,d,null,ricarica);
    box.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>modulo(id,d,d.voci[b.dataset.e],ricarica));
    box.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{const v=d.voci[b.dataset.d];
      if(!confirm('Eliminare la voce «'+v['Sostanza']+'»?'))return;
      try{await post({action:'allergie',op:'elimina',id,r:v.r,chk:v['Sostanza']});ricarica()}catch(e){alert(e.message)}});
  }catch(e){if(box.isConnected)box.innerHTML='<div class="ko">'+esc(e.message)+'</div>'}
}
function modulo(id,d,v,fine){
  const n=!v;v=v||{'Data segnalazione':iToday(),'Da riconfermare entro':(+iToday().slice(0,4)+1)+iToday().slice(4)};
  const sel=(k,o)=>`<label>${k}<select data-k="${k}">${o.map(([a,t])=>`<option value="${esc(a)}"${v[k]===a?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const same=a=>a.map(x=>[x,x||'— scegli —']);
  const inp=(k,t)=>`<label>${k}<input data-k="${k}" type="${t||'text'}" value="${esc(v[k]||'')}"></label>`;
  const md=document.createElement('div');md.id='md';
  md.innerHTML=`<div class="box"><h2 style="margin:0">${n?'Aggiungi':'Modifica'} allergia</h2>
    ${sel('Tipo',same(['Allergia','Intolleranza']))}${inp('Sostanza')}${sel('Gravità',same(['','Lieve','Moderata','Grave']))}
    <label>Reazione e cosa fare<textarea class="ta" rows="4" data-k="Reazione e cosa fare">${esc(v['Reazione e cosa fare']||'')}</textarea></label>
    ${inp('Farmaco salvavita')}${sel('Segnalato da',[['','—'],...d.genitori.map(g=>[g.id,g.nome+' ('+g.parentela+')'])])}
    ${inp('Data segnalazione','date')}${inp('Da riconfermare entro','date')}
    <p id="me" style="color:#b00"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Annulla</button><button class="rst" id="ms" style="background:var(--yel);font-weight:700">Salva</button></div></div>`;
  document.body.append(md);$('#mc').onclick=()=>md.remove();
  $('#ms').onclick=async()=>{const dati={};md.querySelectorAll('[data-k]').forEach(x=>dati[x.dataset.k]=x.value);
    $('#ms').disabled=true;
    try{await post({action:'allergie',op:'salva',id,r:v.r||null,chk:v['Sostanza']||'',dati});md.remove();fine()}
    catch(e){$('#me').textContent=e.message;$('#ms').disabled=false}};
}
})();

/* Scadenze e Dashboard */
(function(){
const css=document.createElement('style');
css.textContent='.dg.dg1>.card{flex:1 1 280px}.dg1 .dr{gap:8px}.dg1 .dr>div{flex-basis:120px}.dg1 .dr .b{width:auto}';
document.head.append(css);
AVV.push('Allergia');

const rs=renderScad;
renderScad=function(){rs();const s=$('#st');if(s){s.add(new Option('Allergia','Allergia'));if(SF.t==='Allergia')s.value='Allergia'}};
const ps=paintScad;
paintScad=function(){ps();document.querySelectorAll('#sl td.tp').forEach(t=>{if(t.textContent==='Allergia')t.style.background='#c2185b'})};

const dd=dashDraw;
dashDraw=function(){
  dd();
  const g=document.querySelector('#out .dg');if(!g)return;
  g.classList.add('dg1');
  const fare=g.firstElementChild;fare.classList.remove('w2');
  const L=SCD.filter(i=>i.tipo==='Allergia'&&i.st!=='k');
  if(L.length){
    const sc=L.filter(i=>i.st==='s').length,vuoto=fare.querySelector('p.hint');if(vuoto)vuoto.remove();
    fare.insertAdjacentHTML('beforeend',`<div class="dr"><span class="b ${sc?'r':'o'}">${sc?'SCADUTI':'IN SCADENZA'}</span><div><b>Allergie da riconfermare: ${L.length}</b><small>${sc} scadute · ${L.length-sc} in scadenza</small></div><button data-al>Apri</button></div>`);
    fare.querySelector('[data-al]').onclick=()=>dashGo('scadenze','Allergia');
  }
  const box=document.createElement('div');box.className='card';
  box.innerHTML='<h3>⚠ Allergie gravi</h3>'+LD();
  g.append(box);
  (async()=>{
    try{
      const d=(await post({action:'allergie',op:'importanti'})).data;
      if(!box.isConnected)return;
      let tutte=false;
      const disegna=()=>{
        box.innerHTML='<h3>⚠ Allergie gravi</h3>'+(d.length?(tutte?d:d.slice(0,5)).map((x,i)=>`<div class="dr"><div><b>${esc(x.nome)}</b><small>${esc([x.gruppo,x.cosa,x.farmaco].filter(Boolean).join(' · '))}</small></div><button data-i="${i}">Apri</button></div>`).join('')
          +(d.length>5?`<div class="dr"><div><small>${d.length} in totale</small></div><button data-t>${tutte?'Mostra meno':'Mostra tutte'}</button></div>`:''):'<p class="hint">Nessuna allergia grave registrata.</p>');
        box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{SCT='Allergie';scheda(d[b.dataset.i].id)});
        const t=box.querySelector('[data-t]');if(t)t.onclick=()=>{tutte=!tutte;disegna()};
      };
      disegna();
    }catch(e){if(box.isConnected)box.innerHTML='<h3>⚠ Allergie gravi</h3><p class="hint">'+esc(e.message)+'</p>'}
  })();
};
})();
