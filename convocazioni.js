/* =====================================================================
   CONVOCAZIONI CON CONFERMA - interfaccia del gestionale
   Va nella stessa cartella di index.html e caricato con
   <script src="convocazioni.js"></script> dopo allergie.js
   ===================================================================== */
const CV = { d: null, sel: null };
const CVB = () => new URL('conferma.html', location.href).href;

const WA_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="display:block"><path fill="#25D366" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.23 8.23zm4.52-6.17c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07s.89 2.4 1.01 2.56c.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.16-.48-.29z"/></svg>';

(function () {
  const s = document.createElement('style');
  s.textContent = '.mini.wa{display:inline-flex;align-items:center;justify-content:center;padding:4px 8px;min-width:34px}'
    + '@media(max-width:700px){.mini.wa{min-width:40px;min-height:36px}}';
  document.head.append(s);
})();

// il pulsante «Convocazioni» compare a chi vede «Presenze» (allenatori, admin, segreteria con modifica)
(function () {
  const o = navVis;
  navVis = function () { o(); const b = $('#nav [data-a=convocazioni]'); if (b) b.hidden = $('#nav [data-a=presenze]').hidden; };
})();

const waNum = s => { const n = String(s || '').replace(/[^\d+]/g, ''); if (n.startsWith('+')) return n.slice(1); if (n.startsWith('00')) return n.slice(2); return n.length >= 9 ? '39' + n : ''; };
const cvQuando = c => iFull(c.data) + (c.ora ? ' ore ' + c.ora : '');

async function convPage(seq) {
  $('#msg').innerHTML = LD(); $('#out').innerHTML = '';
  try {
    const r = await post({ action: 'convoca', op: 'lista' });
    if (seq !== viewSeq) return;
    $('#msg').textContent = ''; setU(r.user); CV.d = r.data; convDraw();
  } catch (e) { if (seq === viewSeq) err(e); }
}

function convDraw() {
  const L = CV.d.lista;
  $('#out').innerHTML = `<div class="tools"><button class="rst" id="cvn" style="background:var(--yel);font-weight:700">+ Nuova convocazione</button><button class="rst" id="cvr">↻ Aggiorna</button></div>`
    + (L.length ? L.map(x => `<div class="bc${x.passata ? ' old' : ''}" data-cv="${esc(x.id)}" style="cursor:pointer">
        <div class="bh">${esc(x.titolo)}</div>
        <div class="bm">${esc(x.gruppo)} · ${esc(cvQuando(x))}${x.luogo ? ' · ' + esc(x.luogo) : ''}</div>
        <span class="b k">✓ ${x.si}</span> <span class="b r">✗ ${x.no}</span> <span class="b o">${x.nr} senza risposta</span></div>`).join('')
      : '<p style="text-align:center;color:#5b6280">Nessuna convocazione. Creane una con «+ Nuova convocazione».</p>');
  $('#cvn').onclick = convForm;
  $('#cvr').onclick = () => convPage(++viewSeq);
  document.querySelectorAll('[data-cv]').forEach(b => b.onclick = () => convDet(b.dataset.cv));
}

async function convDet(id) {
  const seq = ++viewSeq; $('#msg').innerHTML = LD(); $('#out').innerHTML = '';
  try {
    const r = await post({ action: 'convoca', op: 'dettaglio', id, base: CVB() });
    if (seq !== viewSeq) return;
    $('#msg').textContent = ''; setU(r.user); CV.sel = r.data; convDetDraw();
  } catch (e) { if (seq === viewSeq) err(e); }
}

function convDetDraw(msg) {
  const d = CV.sel, c = d.conv, R = d.righe;
  const si = R.filter(r => r.risposta === 'Sì').length, no = R.filter(r => r.risposta === 'No').length, nr = R.length - si - no;
  const st = r => r.risposta === 'Sì' ? '<span class="b k">✓ Ci sarà</span>' : r.risposta === 'No' ? '<span class="b r">✗ Non ci sarà</span>' : '<span class="b o">In attesa</span>';
  $('#out').innerHTML = `<button class="back bkp" id="cvb">← Convocazioni</button>
    <h2 style="margin:0 0 4px">${esc(c.titolo)}</h2>
    <p class="hint" style="font-size:14px;margin:0 0 8px">${esc(c.gruppo)} · ${esc(cvQuando(c))}${c.ritrovo ? ' · ritrovo ' + esc(c.ritrovo) : ''}${c.luogo ? ' · ' + esc(c.luogo) : ''}</p>
    <div class="dk"><div class="t"><small>Ci sono</small><b>${si}</b></div><div class="t"><small>Non ci sono</small><b class="${no ? 'rd' : ''}">${no}</b></div><div class="t"><small>Senza risposta</small><b>${nr}</b></div></div>
    <div class="tools"><button class="rst" id="cvm" style="background:var(--yel);font-weight:700"${nr ? '' : ' disabled'}>✉ Email a chi non ha risposto (${nr})</button><button class="rst" id="cvu">↻ Aggiorna</button><button class="rst" id="cvx" style="background:#f8cbad;margin-left:auto">🗑 Elimina</button></div>
    <div id="cvs">${msg || ''}</div>
    <div class="card"><table class="rt"><tr class="hd"><th>Atleta</th><th>Risposta</th><th>Motivo</th><th>Quando</th><th></th></tr>`
    + R.map((r, i) => `<tr><td data-l="Atleta"><b>${esc(r.nome)}</b>${r.invio ? '<br><small style="color:#5b6280">email inviata il ' + esc(r.invio) + '</small>' : ''}</td>
        <td data-l="Risposta">${st(r)}</td><td data-l="Motivo">${esc(r.motivo)}</td>
        <td data-l="Quando">${r.quando ? esc(r.quando) + (r.da && r.da !== 'Genitore' ? ' · ' + esc(r.da) : '') : ''}</td>
      <td class="ac" style="white-space:nowrap"><button class="mini wa" data-w="${i}" title="Apri WhatsApp con il messaggio pronto" aria-label="Invia su WhatsApp">${WA_ICON}</button><button class="mini" data-m="${i}" title="Invia email"${r.dest.some(z => z.email) ? '' : ' disabled'}>✉</button><button class="mini" data-k="${i}" title="Copia link">🔗</button><button class="mini" data-s="${i}:Sì" title="Segna: ci sarà">✓</button><button class="mini" data-s="${i}:No" title="Segna: non ci sarà">✗</button><button class="mini" data-s="${i}:" title="Azzera">↺</button></td></tr>`).join('')

(function () {
  const s = document.createElement('style');
  s.textContent = '.mini.wa{display:inline-flex;align-items:center;justify-content:center;padding:4px 8px;min-width:34px}'
    + '@media(max-width:700px){.mini.wa{min-width:40px;min-height:36px}}';
  document.head.append(s);
})();<button class="mini" data-m="${i}" title="Invia email"${r.dest.some(z => z.email) ? '' : ' disabled'}>✉</button><button class="mini" data-k="${i}" title="Copia link">🔗</button><button class="mini" data-s="${i}:Sì" title="Segna: ci sarà">✓</button><button class="mini" data-s="${i}:No" title="Segna: non ci sarà">✗</button><button class="mini" data-s="${i}:" title="Azzera">↺</button></td></tr>`).join('')
    + '</table></div><p class="hint">✓ ✗ ↺ servono per inserire a mano la risposta (es. il genitore ha telefonato). Le email non contengono dati sensibili.</p>';

  const note = (t, ok) => { $('#cvs').innerHTML = `<div class="${ok ? 'ok' : 'ko'}" style="${ok ? 'font-size:15px;padding:10px' : ''}">${t}</div>`; };
  $('#cvb').onclick = () => convPage(++viewSeq);
  $('#cvu').onclick = () => convDet(c.id);
  $('#cvx').onclick = async () => {
    if (!confirm('Eliminare la convocazione «' + c.titolo + '» con tutte le risposte?\nI link già inviati smettono di funzionare.')) return;
    try { await post({ action: 'convoca', op: 'elimina', id: c.id }); convPage(++viewSeq); } catch (e) { note(esc(e.message), false); }
  };
  const invia = async (ids, btn) => {
    if (btn) btn.disabled = true;
    try {
      const x = (await post({ action: 'convoca', op: 'invia', id: c.id, ids, base: CVB() })).data;
      await convDet(c.id);
      convDetDraw('<div class="ok" style="font-size:15px;padding:10px">✓ Email inviate: ' + x.sent + (x.skip.length ? '</div><div class="ko">Senza email in anagrafica (usa WhatsApp): ' + esc(x.skip.join(', ')) : '') + '</div>');
    } catch (e) { note(esc(e.message), false); if (btn) btn.disabled = false; }
  };
  $('#cvm').onclick = e => { if (confirm('Inviare l’email a ' + nr + ' famiglie che non hanno ancora risposto?')) invia(null, e.target); };
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => invia([R[b.dataset.m].pid], b));
  document.querySelectorAll('[data-w]').forEach(b => b.onclick = () => {
    const r = R[b.dataset.w], t = 'Buongiorno, ' + r.nome + ' è convocato/a: ' + c.titolo + ' (' + c.gruppo + ') ' + iFull(c.data) + (c.ora ? ' ore ' + c.ora : '')
      + (c.ritrovo ? ', ritrovo ' + c.ritrovo : '') + (c.luogo ? ' - ' + c.luogo : '') + '. Conferma la presenza qui: ' + r.link;
    const n = waNum((r.dest.find(z => waNum(z.cell)) || {}).cell);
    window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
  });
  document.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => {
    try { await navigator.clipboard.writeText(R[b.dataset.k].link); note('Link copiato.', true); } catch (e) { note('Copia non riuscita: ' + esc(R[b.dataset.k].link), false); }
  });
  document.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
    const [i, v] = b.dataset.s.split(':'), r = R[i];
    try {
      await post({ action: 'convoca', op: 'imposta', id: c.id, pid: r.pid, risposta: v });
      r.risposta = v; r.motivo = ''; r.da = 'tu'; r.quando = v ? 'ora' : ''; convDetDraw();
    } catch (e) { note(esc(e.message), false); }
  });
}

async function convForm() {
  const G = CV.d.gruppi;
  if (!G.length) return err(new Error('Nessun gruppo disponibile.'));
  const md = document.createElement('div'); md.id = 'md';
  md.innerHTML = `<div class="box"><h2 style="margin:0">Nuova convocazione</h2>
    <label>Gruppo<select id="cvg">${G.map(g => `<option>${esc(g)}</option>`).join('')}</select></label>
    <label>Dal calendario (partite e tornei)<select id="cve"><option value="">— compila a mano —</option></select></label>
    <label>Titolo<input id="cvt" maxlength="120" placeholder="es. Partita vs Varese"></label>
    <label>Data<input id="cvd" type="date" value="${iToday()}"></label>
    <div style="display:flex;gap:8px"><label style="flex:1">Ora gara<input id="cvo" type="time"></label><label style="flex:1">Ritrovo<input id="cvr" type="time"></label></div>
    <label>Luogo<input id="cvl" maxlength="150"></label>
    <label>Note (facoltative)<textarea id="cvn" rows="2" maxlength="600" class="ta"></textarea></label>
    <h3 class="sub">Convocati</h3><p class="hint"><button class="mini" id="cvall" type="button">Tutti</button><button class="mini" id="cvno" type="button">Nessuno</button></p><div class="cks wd" id="cva"></div>
    <p id="me" style="color:#b00;margin:8px 0"></p>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Annulla</button><button class="rst" id="ms" style="background:var(--yel);font-weight:700">Crea e prepara i link</button></div></div>`;
  document.body.append(md); $('#mc').onclick = () => md.remove();
  let R = null;
  const carica = async () => {
    $('#cva').textContent = 'Caricamento…';
    try {
      R = (await post({ action: 'documenti', op: 'rosa', gruppo: $('#cvg').value })).data;
      $('#cva').innerHTML = R.atleti.length ? R.atleti.map(a => `<label><input type="checkbox" data-a="${esc(a.id)}" checked> ${esc(a.nome)}</label>`).join('') : 'Nessun atleta in questo gruppo.';
      $('#cve').innerHTML = '<option value="">— compila a mano —</option>' + R.eventi.map((e, i) => `<option value="${i}">${esc(fiso(e.giorno) + ' ' + (e.inizio || '') + ' · ' + e.titolo)}</option>`).join('');
    } catch (e) { $('#cva').textContent = e.message; }
  };
  $('#cvg').onchange = carica; carica();
  $('#cve').onchange = () => { const e = R && R.eventi[$('#cve').value]; if (!e) return; $('#cvd').value = e.giorno; $('#cvo').value = e.inizio || ''; $('#cvl').value = e.luogo || ''; $('#cvt').value = e.titolo || ''; };
  $('#cvall').onclick = () => md.querySelectorAll('[data-a]').forEach(x => x.checked = true);
  $('#cvno').onclick = () => md.querySelectorAll('[data-a]').forEach(x => x.checked = false);
  $('#ms').onclick = async () => {
    $('#me').textContent = ''; $('#ms').disabled = true;
    try {
      const p = { gruppo: $('#cvg').value, titolo: $('#cvt').value, data: $('#cvd').value, ora: $('#cvo').value, ritrovo: $('#cvr').value, luogo: $('#cvl').value, note: $('#cvn').value,
        atleti: [...md.querySelectorAll('[data-a]:checked')].map(x => x.dataset.a) };
      const r = (await post({ action: 'convoca', op: 'crea', p })).data;
      md.remove(); convDet(r.id);
    } catch (e) { $('#me').textContent = e.message; $('#ms').disabled = false; }
  };
}
