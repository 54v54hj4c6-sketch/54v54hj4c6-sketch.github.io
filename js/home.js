import { PREDEFINED_CHARACTERS } from '/js/shared/characters.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ----- character gallery (20 predefined, real engine thumbnails) -----
const castGrid = $('#cast-grid');
if (castGrid) {
  castGrid.innerHTML = PREDEFINED_CHARACTERS.map(c => `
    <a class="cast" href="/creer#personnages" title="Personnaliser ${c.name} dans l'éditeur">
      <img src="/assets/characters/${c.id}.jpg" width="480" height="480" alt="${c.name}, personnage 3D en blocs : ${c.tagline}" loading="lazy">
      <b>${c.name}</b><span>${c.tagline}</span>
    </a>`).join('');
}

// ----- gallery from real rendered examples -----
const grid = $('#gallery-grid');
const note = $('#gallery-note');
let examples = [];
const modal = $('#gmodal'); const modalVideo = $('#gmodal-video');
const fmtIcon = { '9:16': '▯', '16:9': '▭', '1:1': '◻' };

function renderGallery(list) {
  examples = list;
  if (!list.length) {
    grid.innerHTML = '<div class="gal-empty" style="grid-column:1/-1"><b>Les exemples sont en cours de rendu.</b><br>Le moteur prépare les vidéos de démonstration. Reviens dans un instant ou crée la tienne.</div>';
    if (note) note.style.display = 'none';
    return;
  }
  grid.innerHTML = list.map((e, i) => `
    <button class="gcard" type="button" data-i="${i}" aria-label="Lire l'exemple : ${e.title}">
      <span class="thumb ${e.format === '9:16' ? 'portrait' : ''}">
        <img src="${e.poster}" alt="Aperçu de la vidéo : ${e.title}" loading="lazy">
        <span class="fmt">${fmtIcon[e.format] || ''} ${e.format}</span>
        <span class="dur">${Math.round(e.duration)} s</span>
        <span class="play" aria-hidden="true"><span><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span></span>
      </span>
      <span class="meta"><span class="cat">${e.category}</span><h3>${e.title}</h3><span class="who">${e.cityName} · ${e.cast.map(c => c.name).join(' & ')}</span></span>
    </button>`).join('');
  $$('.gcard', grid).forEach(btn => btn.addEventListener('click', () => openModal(Number(btn.dataset.i))));
  // use the first portrait example as a hero visual
  const heroLast = $('#hero-last');
  const firstPortrait = list.find(e => e.format === '9:16');
  if (heroLast && firstPortrait) {
    heroLast.innerHTML = `<video muted loop playsinline autoplay preload="metadata" poster="${firstPortrait.poster}" aria-label="Exemple de vidéo créée par ViralCity AI : ${firstPortrait.title}"><source src="${firstPortrait.video}" type="video/mp4"></video>`;
  }
}

function openModal(i) {
  const e = examples[i]; if (!e) return;
  $('#gm-cat').textContent = e.category + ' · exemple généré par le moteur';
  $('#gm-title').textContent = e.title;
  $('#gm-story').textContent = '« ' + e.story + ' »';
  $('#gm-specs').innerHTML = [`${e.format}`, `${e.width}×${e.height}`, `${e.duration} s`, `${e.scenes.length} scènes`, `${e.cityName}`, `Analyse ${e.mode === 'llm' ? 'IA' : 'locale'}`].map(s => `<span>${s}</span>`).join('');
  $('#gm-scenes').innerHTML = e.scenes.map(s => `<li><b>${String(s.number).padStart(2, '0')}</b><span>${s.title} · ${s.duration} s</span></li>`).join('');
  modalVideo.src = e.video; modalVideo.poster = e.poster;
  if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
  modalVideo.play().catch(() => {});
}
function closeModal() {
  try { modalVideo.pause(); } catch (e) {}
  modalVideo.removeAttribute('src'); modalVideo.load();
  if (modal.isOpen) modal.close(); else modal.removeAttribute('open');
}
$('#gmodal-close')?.addEventListener('click', closeModal);
modal?.addEventListener('cancel', (ev) => { ev.preventDefault(); closeModal(); });
modal?.addEventListener('click', (ev) => { if (ev.target === modal) closeModal(); });

fetch('/api/gallery').then(r => r.json()).then(d => renderGallery(d.examples || [])).catch(() => renderGallery([]));

// ----- real trends (Google Trends + Google News TikTok), refreshed from the server -----
const homeTrends = $('#home-trends');
const homeTrendsNote = $('#home-trends-note');
async function loadHomeTrends(refresh = false) {
  if (!homeTrends) return;
  homeTrends.innerHTML = `<p class="fine">Chargement des tendances réelles…</p>`;
  try {
    const res = await fetch(`/api/trends?geo=FR${refresh ? '&refresh=1' : ''}`); const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    const list = data.trends || [];
    if (!list.length) { homeTrends.innerHTML = `<p class="fine">Aucune tendance récupérée pour le moment.</p>`; return; }
    homeTrends.innerHTML = list.slice(0, 8).map(tr => {
      const q = (s) => encodeURIComponent(s || '');
      const href = `/creer?trend=${q(tr.title)}&story=${q(tr.idea?.story || '')}&concept=${q(tr.idea?.concept || '')}`;
      return `<article class="trend-card"><div class="trend-top"><span class="trend-src">${String(tr.source || '').replace(/</g, '&lt;')}</span>${tr.heat ? `<span class="trend-heat">${String(tr.heat).replace(/</g, '&lt;')}</span>` : ''}</div><h3>${String(tr.title || '').replace(/</g, '&lt;')}</h3><p class="fine">${String(tr.category || '').replace(/</g, '&lt;')} · ${String(tr.idea?.format || '').replace(/</g, '&lt;')}</p><p>${String(tr.idea?.concept || '').replace(/</g, '&lt;')}</p><div class="trend-foot"><span class="trend-tag">${String(tr.idea?.hashtag || '').replace(/</g, '&lt;')}</span><a class="pill sm lime" href="${href}">Créer une vidéo à partir de cette tendance</a></div></article>`;
    }).join('');
    if (homeTrendsNote) {
      const src = (data.sources || []).filter(s => s.available).map(s => `${s.name} (${s.count})`).join(' · ');
      const off = (data.sources || []).filter(s => !s.available).map(s => s.name).join(', ');
      homeTrendsNote.textContent = `Sources consultées : ${src || 'indisponibles'}. ${off ? 'Indisponible : ' + off + ' (aucune donnée simulée). ' : ''}Mise à jour : ${new Date(data.fetchedAt).toLocaleTimeString('fr-FR')} · idées ${data.conceptMode === 'llm' ? 'générées par IA' : 'générées localement'}${data.cached ? ' · cache 20 min' : ''}.`;
    }
  } catch (e) { homeTrends.innerHTML = `<p class="fine">Tendances indisponibles : ${String(e.message || '').replace(/</g, '&lt;')}</p>`; }
}
$('#home-trends-refresh')?.addEventListener('click', () => loadHomeTrends(true));
loadHomeTrends(false);

// ----- archive loops (original site's visual demos) -----
const loops = $$('[data-loop]');
if (loops.length) {
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => { const v = en.target; if (en.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); });
    }, { threshold: 0.35 });
    loops.forEach(v => io.observe(v));
  } else {
    loops.forEach(v => { v.controls = true; });
  }
}
