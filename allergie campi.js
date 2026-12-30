/* Domanda «allergie o intolleranze? Sì / No», usata da form.html e firma.html */
function allergieCampi(box,iniziali){
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  if(!document.getElementById('alg-css')){
    const st=document.createElement('style');st.id='alg-css';
    st.textContent='.alg fieldset{border:0;padding:0;margin:8px 0}.alg legend{font-weight:700;padding:0;margin-bottom:6px}.alg .sn label{display:inline-block;margin-right:24px;font-size:16px}'
      +'.alg .voce{border:1px solid #d5d8e3;border-radius:10px;padding:10px 12px;margin:0 0 10px}.alg .f{display:block;font-size:13px;margin:0 0 10px}'
      +'.alg .f input,.alg .f select,.alg .f textarea{display:block;width:100%;padding:9px;margin-top:3px;border:1px solid #d5d8e3;border-radius:7px;font:inherit;background:#fff}'
      +'.alg .min{width:auto;background:#fff;color:#222d57;border:1px solid #222d57;border-radius:8px;padding:8px 14px;font:700 14px Arial;cursor:pointer;margin:0 0 10px}'
      +'.alg .ck2{display:flex;gap:8px;align-items:flex-start;font-size:14px;margin:6px 0 10px}.alg .ck2 input{margin-top:3px;flex:none}';
    document.head.append(st);
  }
  const prima=(iniziali||[]).slice(0,8);
  box.className='alg';
  box.innerHTML=`<fieldset class="sn"><legend>Ha allergie o intolleranze? *</legend><label><input type="radio" name="alg_sn" value="Sì"> Sì</label><label><input type="radio" name="alg_sn" value="No"> No</label></fieldset>
  <div data-si hidden><div data-voci></div><button type="button" class="min" data-piu>+ Aggiungi un’altra</button>
  <label class="f">Documento (facoltativo, es. certificato medico: PDF o foto, massimo 2)<input type="file" data-file accept="application/pdf,image/*" multiple></label>
  <label class="ck2"><input type="checkbox" data-cons><span>Acconsento al trattamento dei dati sanitari di mio figlio/a (allergie e intolleranze) per tutelarne la sicurezza durante le attività. Le informazioni sono riservate alle persone autorizzate della società; posso modificarle o revocare il consenso scrivendo alla segreteria. *</span></label></div>`;
  const q=s=>box.querySelector(s),voci=q('[data-voci]'),piu=q('[data-piu]');
  const opz=(L,v)=>L.map(o=>`<option${o===v?' selected':''}>${o}</option>`).join('');
  function aggiungi(x){
    x=x||{};const d=document.createElement('div');d.className='voce';
    d.innerHTML=`<label class="f">Tipo<select data-k="Tipo">${opz(['Allergia','Intolleranza'],x.Tipo)}</select></label>
    <label class="f">A cosa (es. arachidi, lattosio, punture di insetti) *<input type="text" data-k="Sostanza" maxlength="80" value="${esc(x.Sostanza)}"></label>
    <label class="f">Quanto è seria<select data-k="Gravità">${opz(['Lieve','Moderata','Grave'],x['Gravità']||'Moderata')}</select></label>
    <label class="f">Sintomi e cosa fare *<textarea data-k="Reazione" rows="3" maxlength="300">${esc(x.Reazione)}</textarea></label>
    <label class="f">Farmaco salvavita, se c’è<input type="text" data-k="Farmaco" maxlength="120" value="${esc(x.Farmaco)}"></label>
    <button type="button" class="min" data-togli>Togli</button>`;
    d.querySelector('[data-togli]').onclick=()=>{d.remove();conta()};
    voci.append(d);conta();
  }
  function conta(){const n=voci.children.length;piu.hidden=n>=8;voci.querySelectorAll('[data-togli]').forEach(b=>b.hidden=n<2)}
  piu.onclick=()=>aggiungi();
  prima.forEach(aggiungi);
  box.querySelectorAll('[name=alg_sn]').forEach(r=>r.onchange=()=>{const si=r.value==='Sì';q('[data-si]').hidden=!si;if(si&&!voci.children.length)aggiungi()});
  const risposta=()=>(box.querySelector('[name=alg_sn]:checked')||{}).value||'';
  const leggi=()=>[...voci.children].map(d=>{const o={};d.querySelectorAll('[data-k]').forEach(i=>o[i.dataset.k]=i.value.trim());return o});
  const b64=f=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=()=>ko(new Error('Lettura del file non riuscita'));r.readAsDataURL(f)});
  async function prepara(f){ /* le foto del telefono si riducono prima dell'invio */
    if(f.type==='application/pdf'){if(f.size>6*1048576)throw new Error('Il PDF supera 6 MB');return{mime:f.type,dati:await b64(f)}}
    let img;try{img=await createImageBitmap(f)}catch(e){throw new Error('Formato non leggibile: usa una foto JPG o PNG, oppure un PDF')}
    const k=Math.min(1,2200/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
    return{mime:'image/jpeg',dati:c.toDataURL('image/jpeg',.85).split(',')[1]};
  }
  return{
    manca(){
      const r=risposta();if(!r)return 'Rispondi Sì o No alla domanda su allergie e intolleranze';
      if(r==='No')return '';
      const L=leggi();if(!L.length||L.some(v=>!v.Sostanza||!v.Reazione))return 'Allergie: scrivi a cosa e quali sintomi (cosa fare)';
      if(q('[data-file]').files.length>2)return 'Allergie: allega al massimo 2 file';
      return q('[data-cons]').checked?'':'Allergie: serve il consenso al trattamento dei dati sanitari';
    },
    async dati(){
      if(risposta()==='No')return{risposta:'No'};
      const files=[];for(const f of q('[data-file]').files)files.push(await prepara(f));
      return{risposta:'Sì',voci:leggi(),consenso:q('[data-cons]').checked,files};
    }
  };
}
