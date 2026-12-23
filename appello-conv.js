/* APPELLO collegato alle CONVOCAZIONI (solo «Partita»).
   In index.html va caricato dopo sondaggi.js: <script src="appello-conv.js"></script> */
appelloRosa = async function () {
  const n = ++pseq; $('#pr').innerHTML = LD();
  try {
    const r = (await post({ action: 'appello', op: 'rosa', data: PA.d, tipo: PA.t, gruppo: PA.g })).data;
    if (n !== pseq || !$('#pr')) return;
    PD = r; drawRosa();
  } catch (e) { if (n === pseq && $('#pr')) $('#pr').innerHTML = '<div class="ko">' + esc(e.message) + '</div>'; }
};

drawRosa = function (msg) {
  const r = PD, box = $('#pr'), ed = r.modificabile, extra = r.extra || [];
  if (!r.atleti.length && !extra.length) { box.innerHTML = '<p style="text-align:center">Nessun atleta in questo gruppo.</p>'; return; }
  const conv = r.conv ? `<p style="margin:4px 0"><b>Convocazione: ${esc(r.conv)}</b></p>`
    : (PA.t === 'Partita' && 'conv' in r ? '<p class="hint">Nessuna convocazione per questa data: è elencato ' + (r.esiste ? 'l’appello salvato.' : 'tutto il gruppo.') + '</p>' : '');
  const nota = !ed ? `<div class="ko">${PA.d > PI.oggi ? 'Non puoi registrare presenze future.' : 'Puoi correggere solo gli ultimi ' + r.giorni + ' giorni: chiedi alla segreteria.'}</div>`
    : r.esiste ? '<p class="hint">Appello già salvato: puoi correggerlo e salvare di nuovo.</p>'
    : r.conv ? '<p class="hint">Giallo = presente, bianco = assente. Chi ha risposto «Non ci sarà» è già bianco; «?» indica chi non ha risposto.</p>'
    : '<p class="hint">Tutti segnati presenti (giallo): tocca il nome di chi è assente, diventa bianco.</p>';
  box.innerHTML = `<div id="pm">${msg || ''}</div>${conv}${nota}<div class="card"><div class="pg">${r.atleti.map((a, i) => `<button type="button" class="pb${a.p ? ' on' : ''}" data-i="${i}" aria-pressed="${!!a.p}"${ed ? '' : ' disabled'}>${esc(a.nome)}${a.nr ? ' (?)' : ''}</button>`).join('')}</div></div>
    ${ed && extra.length ? `<div class="tools" style="margin-top:8px"><select id="padd"><option value="">+ Aggiungi atleta non convocato</option>${extra.map((a, i) => `<option value="${i}">${esc(a.nome)}</option>`).join('')}</select></div>` : ''}
    <div class="pr-f"><b id="pcnt"></b>${ed ? '<button class="rst" id="pall">Tutti presenti</button><button class="rst" id="pnon">Nessuno</button><button class="rst" id="ps" style="background:var(--yel);font-weight:700">Salva appello</button>' : ''}</div>`;
  const bt = [...box.querySelectorAll('.pb')];
  const cnt = () => { $('#pcnt').textContent = r.atleti.filter(a => a.p).length + ' presenti su ' + r.atleti.length; };
  const paint = b => { const a = r.atleti[b.dataset.i]; b.classList.toggle('on', a.p); b.setAttribute('aria-pressed', !!a.p); };
  cnt();
  if (!ed) return;
  bt.forEach(b => b.onclick = () => { const a = r.atleti[b.dataset.i]; a.p = !a.p; paint(b); cnt(); });
  $('#pall').onclick = () => { r.atleti.forEach(a => a.p = true); bt.forEach(paint); cnt(); };
  $('#pnon').onclick = () => { r.atleti.forEach(a => a.p = false); bt.forEach(paint); cnt(); };
  if ($('#padd')) $('#padd').onchange = e => {
    if (e.target.value === '') return;
    const a = extra.splice(Number(e.target.value), 1)[0]; a.p = true; r.atleti.push(a); drawRosa();
  };
  $('#ps').onclick = async () => {
    const ids = r.atleti.filter(a => a.p).map(a => a.id);
    $('#ps').disabled = true; $('#pm').innerHTML = '';
    try {
      const x = (await post({ action: 'appello', op: 'salva', data: PA.d, tipo: PA.t, gruppo: PA.g, presenti: ids,
        elenco: PA.t === 'Partita' ? r.atleti.map(a => a.id) : null })).data;
      r.esiste = true;
      $('#pm').innerHTML = '<div class="ok">✓ Appello salvato: ' + x.presenti + ' presenti su ' + x.totale + '</div>';
    } catch (e) { $('#pm').innerHTML = '<div class="ko">' + esc(e.message) + '</div>'; }
    $('#pm').scrollIntoView({ behavior: 'smooth', block: 'center' });
    if ($('#ps')) $('#ps').disabled = false;
  };
};
