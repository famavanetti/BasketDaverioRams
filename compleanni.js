/* =====================================================================
   COMPLEANNI - scheda nella Dashboard
   Da caricare dopo convocazioni.js (usa waNum e WA_ICON se presenti):
   <script src="convocazioni.js"></script> ... <script src="compleanni.js"></script>
   ===================================================================== */
const CMP = { g: 14 };
const cmpWa = s => (typeof waNum === 'function' ? waNum(s) : (() => { const n = String(s || '').replace(/[^\d+]/g, ''); return n.startsWith('+') ? n.slice(1) : n.length >= 9 ? '39' + n : ''; })());
const cmpQuando = x => x.giorni === 0 ? 'OGGI' : x.giorni === 1 ? 'domani' : 'tra ' + x.giorni + ' gg';

(function () {
  const o = dashDraw;
  dashDraw = function () {
    o();
    const dg = document.querySelectorAll('#out .dg'), host = dg.length ? dg[dg.length - 1] : $('#out');
    host.insertAdjacentHTML('beforeend', `<div class="card" id="cmpc"><h3>🎂 Compleanni
      <select id="cmpd" style="font-size:13px;margin-left:8px;font-weight:400">${[7, 14, 30, 60].map(n => `<option value="${n}"${n === CMP.g ? ' selected' : ''}>${n} giorni</option>`).join('')}</select></h3><div id="cmpl">${LD('Compleanni…')}</div></div>`);
    $('#cmpd').onchange = e => { CMP.g = +e.target.value; cmpLoad(); };
    cmpLoad();
  };
})();

async function cmpLoad() {
  const seq = viewSeq, box = () => seq === viewSeq && $('#cmpl');
  if (!box()) return;
  box().innerHTML = LD('Compleanni…');
  try {
    const r = await post({ action: 'compleanni', giorni: CMP.g });
    const el = box(); if (!el) return;
    const L = r.data.lista;
    el.innerHTML = L.length ? L.map((x, i) => `<div class="dr"><span class="b ${x.giorni === 0 ? 'o' : ''}"${x.giorni === 0 ? '' : ' style="background:#e6e8f0"'}>${cmpQuando(x)}</span>
        <div><b>${esc(x.nome)}</b><small>${esc(x.gruppo)}${x.ruolo && !/atlet|giocator/i.test(x.ruolo) ? ' · ' + esc(x.ruolo) : ''} · ${x.giorni === 0 ? 'compie' : 'compirà'} ${x.anni} anni${x.giorni > 1 ? ' · ' + esc(GS[iDow(x.data)] + ' ' + iDm(x.data)) : ''}</small></div>
        ${x.cell ? `<button class="mini wa" data-cw="${i}" title="Manda gli auguri su WhatsApp" aria-label="Manda gli auguri su WhatsApp">${typeof WA_ICON !== 'undefined' ? WA_ICON : 'WhatsApp'}</button>` : ''}</div>`).join('')
      : `<p class="hint">Nessun compleanno nei prossimi ${CMP.g} giorni.</p>`;
    el.querySelectorAll('[data-cw]').forEach(b => b.onclick = () => {
      const x = L[b.dataset.cw], t = x.giorni === 0
        ? 'Buongiorno, oggi ' + x.nome1 + ' compie ' + x.anni + ' anni: tanti auguri da tutta la società! 🎂'
        : 'Buongiorno, ' + x.nome1 + ' compirà ' + x.anni + ' anni il ' + iDm(x.data) + ': tanti auguri in anticipo da tutta la società! 🎂';
      window.open('https://wa.me/' + cmpWa(x.cell) + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
    });
  } catch (e) { const el = box(); if (el) el.innerHTML = '<p class="hint">Compleanni non disponibili: controlla di aver aggiornato Code.gs.</p>'; }
}
