/* Pulsante «Accesso genitori» nella sezione Legami della scheda atleta (usa post, esc, LD, $ di index.html) */
function genBtn(p){
  const h=[...$('#out').querySelectorAll(':scope>h3')].find(x=>x.textContent.includes('Legami'));if(!h)return;
  const b=document.createElement('button');b.className='mini';b.textContent='📱 Accesso genitori';b.onclick=()=>genApri(p);h.append(b);
}
async function genApri(p){
  const md=document.createElement('div');md.id='md';
  md.innerHTML=`<div class="box"><h2 style="margin:0">Accesso genitori</h2><p class="hint">${esc(p.nome)}</p><div id="gab"></div><div id="gar"></div><p id="me" style="color:#b00"></p><button class="rst" id="mc">Chiudi</button></div>`;
  document.body.append(md);$('#mc').onclick=()=>md.remove();
  const base={action:'accessogen',id:p.id};
  const elenco=async()=>{
    $('#gab').innerHTML=LD();
    try{
      const L=(await post({...base,op:'stato'})).data;
      $('#gab').innerHTML=L.map(g=>`<div class="cons"><b>${esc(g.nome)}</b><div class="hint">${esc(g.stato)}</div><button class="mini" data-g="${esc(g.id)}" data-o="wa">Link WhatsApp</button>${g.email?`<button class="mini" data-g="${esc(g.id)}" data-o="mail">Invia email</button>`:''}<button class="mini d" data-g="${esc(g.id)}" data-o="rev">Revoca</button></div>`).join('')||'<p>Nessun genitore collegato nei Legami.</p>';
      md.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>fai(b.dataset.g,b.dataset.o));
    }catch(e){$('#gab').innerHTML='';$('#me').textContent=e.message}
  };
  const fai=async(g,o)=>{
    if(o==='rev'&&!confirm('Revocare l’accesso di questo genitore?'))return;
    $('#me').textContent='';$('#gar').innerHTML=LD();
    md.querySelectorAll('[data-o]').forEach(b=>b.disabled=true);
    try{
      const r=(await post({...base,op:o==='rev'?'revoca':'crea',genitore:g,mail:o==='mail',base:new URL('genitori.html',location.href).href})).data;
      $('#gar').innerHTML=o==='rev'?'<p>Accesso revocato.</p>'
        :(r.inviata?`<p>Email inviata a ${esc(r.inviata)}.</p>`:`<a class="rst" style="display:inline-block;margin:8px 0;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${esc(r.wa)}?text=${encodeURIComponent(r.testo)}">Apri WhatsApp</a>`)
        +`<label>Link<input readonly value="${esc(r.url)}" onfocus="this.select()"></label>`;
    }catch(e){$('#gar').innerHTML='';$('#me').textContent=e.message}
    elenco();
  };
  elenco();
}
