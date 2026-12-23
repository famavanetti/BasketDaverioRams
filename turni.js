/* TURNI E VOLONTARI - in index.html: <script src="turni.js"></script> */
(function () {
  const b = document.createElement('button'); b.dataset.a = 'turni'; b.textContent = 'Turni'; b.hidden = true;
  $('#referto').before(b);
  b.onclick = () => { document.querySelectorAll('nav button[data-a]').forEach(x => x.classList.toggle('on', x === b)); document.body.classList.remove('calw'); turniPage(++viewSeq); };
  const o = navVis;
  navVis = function () { o(); b.hidden = $('#nav [data-a=presenze]').hidden; };
})();
let TU = null;
async function turniPage(seq) {
  $('#msg').innerHTML = LD(); $('#out').innerHTML = '';
  try { const r = await post({ action: 'turni' }); if (seq !== viewSeq) return; $('#msg').textContent = ''; TU = r.data; turniDraw(); }
  catch (e) { if (seq === viewSeq) err(e); }
}
async function turniDo(dati) {
  try { await post(Object.assign({ action: 'turni' }, dati)); turniPage(++viewSeq); } catch (e) { alert(e.message); }
}
function turniDraw() {
  const link = t => new URL('turno.html?t=' + t.token, location.href).href;
  $('#out').innerHTML = '<div class="tools"><button class="rst" id="tun" style="background:var(--yel);font-weight:700">+ Nuovi turni</button></div>'
    + (TU.lista.map((t, i) => `<div class="bc"><div class="bh">${esc(t.titolo)}</div>
      <div class="bm">${esc(t.gruppo)} · ${iFull(t.data)} ${esc(t.ora)} ${esc(t.luogo)}</div>
      ${t.ruoli.map((r, j) => { const L = t.vol.filter(v => v.r === r.n); return `<div class="an"><span><b>${esc(r.n)}</b> <span class="b ${L.length < r.p ? 'o' : 'k'}">${L.length}/${r.p}</span> ${L.map(v => `${esc(v.nome)} ${esc(v.tel)}<button class="mini" data-x="${i}:${v.id}" title="Togli">✕</button>`).join(' ')}${L.length < r.p ? `<button class="mini" data-p="${i}:${j}">+ Aggiungi</button>` : ''}</span></div>`; }).join('')}
      <div style="margin-top:8px"><button class="mini" data-w="${i}">Invia su WhatsApp</button><button class="mini" data-c="${i}">Copia link</button><button class="mini d" data-d="${i}">Elimina</button></div></div>`).join('')
      || '<p style="text-align:center">Nessun turno in programma.</p>');
  const on = (k, f) => document.querySelectorAll(`#out [data-${k}]`).forEach(b => b.onclick = () => f(...b.dataset[k].split(':'), b));
  $('#tun').onclick = turniForm;
  on('x', (i, vid) => { if (confirm('Togliere questo volontario?')) turniDo({ op: 'togli', id: TU.lista[i].id, vid }); });
  on('p', async (i, j) => {
    const t = TU.lista[i], r = t.ruoli[j], liberi = r.p - t.vol.filter(v => v.r === r.n).length;
    const testo = prompt(liberi > 1 ? 'Nomi e cognomi (fino a ' + liberi + '), separati da virgola' : 'Nome e cognome del volontario');
    if (!testo) return;
    const errori = [];
    for (const nome of testo.split(',').map(x => x.trim()).filter(Boolean)) {
      try { await post({ action: 'turni', op: 'aggiungi', id: t.id, ruolo: r.n, nome }); }
      catch (e) { errori.push(nome + ': ' + e.message); }
    }
    await turniPage(++viewSeq);
    if (errori.length) alert(errori.join('\n'));
  });
  on('w', i => { const t = TU.lista[i]; window.open('https://wa.me/?text=' + encodeURIComponent('Cerchiamo volontari per ' + t.titolo + ' del ' + iFull(t.data) + '. Segnatevi qui: ' + link(t)), '_blank', 'noopener'); });
  on('c', async (i, b) => { try { await navigator.clipboard.writeText(link(TU.lista[i])); b.textContent = 'Copiato'; } catch (e) { prompt('Copia il link', link(TU.lista[i])); } });
  on('d', i => { if (confirm('Eliminare i turni di «' + TU.lista[i].titolo + '»?')) turniDo({ op: 'elimina', id: TU.lista[i].id }); });
}
function turniForm() {
  const md = document.createElement('div'); md.id = 'md';
  md.innerHTML = `<div class="box"><h2 style="margin:0">Nuovi turni</h2>
    <label>Gruppo<select id="tg">${TU.gruppi.map(g => `<option>${esc(g)}</option>`).join('')}</select></label>
    <label>Titolo<input id="tt" placeholder="es. Partita vs Varese"></label>
    <label>Data<input id="td" type="date" value="${iToday()}"></label>
    <label>Ora<input id="to" type="time"></label>
    <label>Luogo<input id="tl"></label>
    <label>Turni, uno per riga (nome: posti)<textarea id="tr" rows="4" class="ta">Tavolo: 1\nReferto: 1\nBar: 2\nTrasporto: 2</textarea></label>
    <p id="me" style="color:#b00"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Annulla</button><button class="rst" id="ms" style="background:var(--yel);font-weight:700">Crea turni</button></div></div>`;
  document.body.append(md); $('#mc').onclick = () => md.remove();
  $('#ms').onclick = async () => {
    $('#ms').disabled = true;
    try {
      await post({ action: 'turni', op: 'crea', p: { gruppo: $('#tg').value, titolo: $('#tt').value, data: $('#td').value, ora: $('#to').value, luogo: $('#tl').value, ruoli: $('#tr').value } });
      md.remove(); turniPage(++viewSeq);
    } catch (e) { $('#me').textContent = e.message; $('#ms').disabled = false; }
  };
}
