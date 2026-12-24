// ViralCity AI — "Vidéos" screen: lists stored creations, plays real MP4s, resumes drafts,
// schedules publications on social platforms and shows real publication statuses.
const $ = (s) => document.querySelector(s);
const DRAFT_KEY = 'viralcity_draft';
const CITY_NAMES = { newyork: 'New York', paris: 'Paris', tokyo: 'Tokyo', dubai: 'Dubaï', london: 'Londres' };
const VC = () => window.VC;
const T = (k) => (window.VC ? window.VC.t(k) : k);
const esc = (s) => (window.VC ? window.VC.esc(s) : String(s ?? ''));
function toast(msg, err = false) { if (window.VC) window.VC.toast(msg, err); }
const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
const PLATFORMS = ['tiktok', 'youtube', 'instagram', 'facebook'];
const STATUS_LABELS = { pending: 'En attente', scheduled: 'Programmée', publishing: 'Publication en cours', published: 'Publiée', error: 'Erreur', paused: 'En pause' };
const STATUS_BADGE = { pending: 'pending', scheduled: 'scheduled', publishing: 'scheduled', published: 'published', error: 'error', paused: 'paused' };
let creations = []; let posts = []; let publishing = null;
let allCreations = [];
const libState = { q: '', filter: 'all', sort: 'recent' };

function creationMatches(c, q) {
  if (!q) return true;
  const hay = [c.title, c.cityName, c.city, c.story, ...(c.characters || []).map(x => x.name)].join(' ').toLowerCase();
  return hay.includes(q.toLowerCase());
}
function renderCreations() {
  const box = $('#my-creations');
  let items = allCreations.filter(c => libState.filter === 'all' || (libState.filter === 'video' ? c.status === 'ready' && c.videoUrl : c.status !== 'ready' || !c.videoUrl));
  items = items.filter(c => creationMatches(c, libState.q));
  if (libState.sort === 'oldest') items.sort((a, b) => new Date(a.updatedAt || a.createdAt || 0) - new Date(b.updatedAt || b.createdAt || 0));
  else if (libState.sort === 'title') items.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'fr'));
  else items.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
  creations = items.filter(c => c.status === 'ready' && c.videoUrl);
  if (!items.length) {
    const empty = allCreations.length
      ? '<b>Aucun résultat.</b><p>Essaie un autre mot-clé ou change le filtre.</p>'
      : `<b>${esc(T('noVideos'))}</b><p>Écris ton idée dans le studio : ton premier projet apparaîtra ici, brouillon ou vidéo terminée.</p><a class="pill sm lime" href="/creer">${esc(T('ctaCreate'))}</a>`;
    box.innerHTML = `<div class="my-empty">${empty}</div>`;
    return;
  }
  box.innerHTML = items.map(c => {
    const ready = c.status === 'ready' && c.videoUrl;
    const engine = c.videoEngine === 'kling' ? '<span class="lib-tag">Kling AI</span>' : (ready ? '<span class="lib-tag local">3D locale</span>' : '<span class="lib-tag draft">Brouillon</span>');
    return `<article class="my-card" data-id="${esc(c.id)}">
      <button type="button" class="my-thumb" ${ready ? `data-watch="${esc(c.id)}"` : `data-resume="${esc(c.id)}"`} aria-label="${ready ? `Regarder ${esc(c.title)}` : `Reprendre ${esc(c.title)}`}">
        <img src="${esc(c.posterUrl || '/placeholder.svg')}" alt="Miniature de ${esc(c.title)}" loading="lazy">
        <span class="my-play" aria-hidden="true">${ready ? '▶' : '✎'}</span>
        ${ready ? `<span class="my-ver">v${c.version || 1}</span>` : ''}
      </button>
      <div class="my-body">
        <div class="lib-tag-row" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">${engine}${c.klingClips ? `<span class="lib-tag">${c.klingClips} plan${c.klingClips > 1 ? 's' : ''} Kling</span>` : ''}</div>
        <h2>${esc(c.title)}</h2>
        <p class="my-meta">${esc(c.cityName || CITY_NAMES[c.city] || c.city || 'Ville non choisie')} · ${esc(c.format)} · ${c.quality}p${c.duration ? ` · ${Number(c.duration).toFixed(1)} s` : ''} · ${c.scenesCount || 0} scène${(c.scenesCount || 0) > 1 ? 's' : ''}</p>
        <p class="my-cast">${(c.characters || []).map(x => `<span>${esc(x.name)}</span>`).join('')}</p>
        <p class="my-date">Mis à jour le ${esc(fmtDate(c.updatedAt))}</p>
        <div class="my-actions">
          ${ready ? `<button type="button" class="pill sm" data-watch="${esc(c.id)}">▶ ${esc(T('watch'))}</button>` : ''}
          <button type="button" class="pill sm ${ready ? '' : 'lime'}" data-resume="${esc(c.id)}">${ready ? esc(T('resume')) : 'Continuer le brouillon'}</button>
          ${ready ? `<button type="button" class="pill sm" data-publish="${esc(c.id)}">${esc(T('publish'))}</button>` : ''}
          <button type="button" class="pill sm" data-delete="${esc(c.id)}" aria-label="Supprimer ${esc(c.title)}">Supprimer</button>
        </div>
      </div>
    </article>`;
  }).join('');
  box.querySelectorAll('[data-watch]').forEach(b => b.addEventListener('click', () => watch(items.find(x => x.id === b.dataset.watch))));
  box.querySelectorAll('[data-resume]').forEach(b => b.addEventListener('click', () => resume(items.find(x => x.id === b.dataset.resume))));
  box.querySelectorAll('[data-publish]').forEach(b => b.addEventListener('click', () => openPublish(items.find(x => x.id === b.dataset.publish))));
  box.querySelectorAll('[data-delete]').forEach(b => b.addEventListener('click', () => deleteCreation(items.find(x => x.id === b.dataset.delete), b)));
}
async function deleteCreation(c, btn) {
  if (!c) return;
  if (!confirm(`Supprimer définitivement « ${c.title || 'ce projet'} » ?\n\nLa vidéo, les scènes et les fichiers Kling liés seront effacés. Cette action est irréversible.`)) return;
  if (btn) { btn.disabled = true; btn.textContent = 'Suppression…'; }
  try {
    await window.VC.api(`/api/creations/${c.id}`, { method: 'DELETE' });
    toast('Projet supprimé.');
    await load();
  } catch (e) { toast(e.message || 'Suppression impossible.', true); if (btn) { btn.disabled = false; btn.textContent = 'Supprimer'; } }
}
async function load() {
  const box = $('#my-creations');
  try {
    if (!window.VC) { await new Promise(r => setTimeout(r, 120)); }
    const res = await fetch('/api/creations', { cache: 'no-store' }); const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Erreur HTTP ${res.status}`);
    allCreations = data.creations || [];
    renderCreations();
  } catch (e) {
    box.innerHTML = `<div class="my-empty"><b>Impossible de charger la bibliothèque.</b><p>${esc(e.message || '')}</p></div>`;
  }
}
$('#lib-search')?.addEventListener('input', (ev) => { libState.q = ev.target.value.trim(); renderCreations(); });
$('#lib-filter')?.addEventListener('change', (ev) => { libState.filter = ev.target.value; renderCreations(); });
$('#lib-sort')?.addEventListener('change', (ev) => { libState.sort = ev.target.value; renderCreations(); });

async function loadPosts() {
  const box = $('#my-posts');
  try {
    const data = await (window.VC ? window.VC.api('/api/posts') : fetch('/api/posts').then(r => r.json()));
    posts = data.posts || [];
    if (!posts.length) { box.innerHTML = `<p class="fine">Aucune publication programmée pour le moment. Clique sur « Publier » sur une vidéo pour choisir les plateformes, la date et l’heure.</p>`; return; }
    box.innerHTML = posts.map(p => {
      const st = p.status; const results = p.platforms.map(pl => { const r = p.results?.[pl] || {}; return `<span class="plat-chip ${esc(r.status || 'pending')}" title="${esc(r.error || r.note || '')}">${pl === 'tiktok' ? 'TikTok' : pl === 'youtube' ? 'YouTube' : pl === 'instagram' ? 'Instagram' : 'Facebook'} · ${esc(STATUS_LABELS[r.status] || r.status || '')}</span>`; }).join('');
      return `<article class="post-row" data-post="${esc(p.id)}">
        <div class="post-main">
          <b>${esc(p.title || 'Vidéo')}</b>
          <span class="badge-status ${STATUS_BADGE[st] || ''}">${esc(STATUS_LABELS[st] || st)}</span>
          <div class="post-meta">${p.episodeNumber ? `Série · épisode ${p.episodeNumber} · ` : ''}${esc(fmtDate(p.scheduledAt))}</div>
          <div class="plat-chips">${results}</div>
          ${p.error ? `<p class="post-err">${esc(p.error)}</p>` : ''}
        </div>
        <div class="post-actions">
          ${st === 'paused' ? `<button class="pill sm" data-post-action="resume" data-post-id="${esc(p.id)}">${esc(T('resumeAction') || 'Relancer')}</button>` : ''}
          ${st === 'scheduled' ? `<button class="pill sm" data-post-action="pause" data-post-id="${esc(p.id)}">${esc(T('pause'))}</button>` : ''}
          ${st === 'error' ? `<button class="pill sm" data-post-action="retry" data-post-id="${esc(p.id)}">Réessayer</button>` : ''}
          ${st !== 'published' ? `<button class="pill sm" data-post-action="delete" data-post-id="${esc(p.id)}">${esc(T('cancel'))}</button>` : ''}
        </div>
      </article>`;
    }).join('');
    box.querySelectorAll('[data-post-action]').forEach(b => b.addEventListener('click', async () => {
      const id = b.dataset.postId, action = b.dataset.postAction;
      try {
        if (action === 'delete') await window.VC.api(`/api/posts/${id}`, { method: 'DELETE' });
        else await window.VC.api(`/api/posts/${id}`, { method: 'PATCH', body: JSON.stringify({ action }) });
        await loadPosts();
      } catch (e) { toast(e.message, true); }
    }));
  } catch (e) { box.innerHTML = `<p class="fine">${esc(e.message || '')}</p>`; }
}

function watch(c) {
  if (!c) return;
  const dlg = $('#my-modal'); const v = $('#my-video');
  $('#my-cat').textContent = `${c.format} · ${c.quality}p · version ${c.version || 1}`;
  $('#my-title').textContent = c.title || 'Histoire sans titre';
  $('#my-specs').innerHTML = [`${c.scenesCount || 0} scènes`, c.duration ? `${Number(c.duration).toFixed(1)} s` : '', `Ville : ${c.cityName || CITY_NAMES[c.city] || c.city}`, 'Rendu réel · H.264 + AAC'].filter(Boolean).map(s => `<span>${esc(s)}</span>`).join('');
  const src = c.videoUrl.includes('?') ? c.videoUrl : `${c.videoUrl}?v=${c.version || 1}`;
  v.src = src; v.poster = c.posterUrl || ''; v.load();
  $('#my-download').href = src; $('#my-download').setAttribute('download', `viral-city-${c.id}-v${c.version || 1}.mp4`);
  $('#my-resume').onclick = (ev) => { ev.preventDefault(); resume(c); };
  $('#my-publish').onclick = () => { closeDialog(dlg, v); openPublish(c); };
  if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
}
function closeDialog(dlg, v) { try { v.pause(); } catch (e) {} if (dlg.open) dlg.close(); else dlg.removeAttribute('open'); }
$('#my-close').addEventListener('click', () => closeDialog($('#my-modal'), $('#my-video')));
$('#my-modal').addEventListener('close', () => { try { $('#my-video').pause(); } catch (e) {} });
$('#my-modal').addEventListener('click', (ev) => { if (ev.target === $('#my-modal')) closeDialog($('#my-modal'), $('#my-video')); });

function localInputValue(date) {
  const d = new Date(date); const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function openPublish(c) {
  if (!c) return;
  publishing = c;
  const dlg = $('#pub-modal');
  $('#pub-video-title').textContent = `${c.title || 'Vidéo'} · ${c.format} · ${c.quality}p`;
  $('#pub-caption').value = c.title || '';
  $('#pub-when').value = localInputValue(Date.now() + 3600 * 1000);
  $('#pub-error').hidden = true;
  if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
}
function closePublish() { const dlg = $('#pub-modal'); if (dlg.open) dlg.close(); else dlg.removeAttribute('open'); }
$('#pub-close').addEventListener('click', closePublish);
$('#pub-cancel').addEventListener('click', closePublish);
$('#pub-modal').addEventListener('click', (ev) => { if (ev.target === $('#pub-modal')) closePublish(); });
$('#pub-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (!publishing) return;
  const errBox = $('#pub-error'); errBox.hidden = true;
  const platforms = [...document.querySelectorAll('#pub-platforms input:checked')].map(i => i.value);
  const when = $('#pub-when').value;
  const caption = $('#pub-caption').value.trim();
  if (!platforms.length) { errBox.textContent = 'Choisis au moins une plateforme.'; errBox.hidden = false; return; }
  if (!when) { errBox.textContent = 'Choisis une date et une heure.'; errBox.hidden = false; return; }
  const btn = $('#pub-submit'); btn.disabled = true;
  try {
    await window.VC.api('/api/posts', { method: 'POST', body: JSON.stringify({ creationId: publishing.id, platforms, scheduledAt: new Date(when).toISOString(), caption }) });
    closePublish();
    toast('Publication programmée. Suis son statut dans le calendrier ou ci-dessous.');
    await loadPosts();
    document.getElementById('posts-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) { errBox.textContent = e.message || 'Programmation impossible.'; errBox.hidden = false; }
  finally { btn.disabled = false; }
});

async function resume(c) {
  if (!c) return;
  try {
    const res = await fetch(`/api/creations/${c.id}`); const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Création introuvable.');
    const cr = data.creation;
    let step = 0;
    if (cr.videoUrl) step = 5; else if (cr.analysis?.scenes?.length) step = 4; else if (cr.city && cr.characters?.length) step = 3; else if (cr.characters?.length) step = 2; else if ((cr.story || '').trim().length >= 20) step = 1;
    const draft = {
      id: cr.id, step, story: cr.story || '', characters: cr.characters || [], city: cr.city || null, format: cr.format || '9:16', quality: cr.quality || 480,
      analysis: cr.analysis || null, stale: false, modeLabel: '', engine: cr.analysis?.engine || null, videoUrl: cr.videoUrl || null, posterUrl: cr.posterUrl || null,
      version: cr.version || 0, audio: cr.audio || null, probe: cr.probe || null, title: cr.title || '', duration: cr.duration || null,
      seriesId: cr.seriesId || null, episodeNumber: cr.episodeNumber || null,
      lastEdit: cr.lastEdit || null, lastJob: null, job: null, editText: '', editFeedback: null, charFilter: 'all', lastSyncedAt: new Date().toISOString()
    };
    if (data.job && ['queued', 'running'].includes(data.job.status)) { draft.job = data.job; draft.step = 4; }
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (e) {}
    window.location.href = '/creer';
  } catch (e) { toast(e.message || 'Impossible de reprendre cette création.', true); }
}

// Trends (real sources) shown on the Videos screen too.
async function loadTrends(refresh = false) {
  const section = $('#trends-section'); const box = $('#trends-list'); if (!section || !box) return;
  section.hidden = false;
  box.innerHTML = `<p class="fine">${esc(T('loading'))}</p>`;
  try {
    const data = await window.VC.api(`/api/trends?geo=FR${refresh ? '&refresh=1' : ''}`);
    const trends = data.trends || [];
    if (!trends.length) { box.innerHTML = `<p class="fine">Aucune tendance récupérée pour le moment.</p>`; return; }
    section.dataset.mode = data.conceptMode || 'local';
    box.innerHTML = trends.slice(0, 8).map(tr => {
      const story = encodeURIComponent(tr.idea?.story || '');
      const trendTitle = encodeURIComponent(tr.title || '');
      const concept = encodeURIComponent(tr.idea?.concept || '');
      return `<article class="trend-card">
        <div class="trend-top"><span class="trend-src">${esc(tr.source)}</span>${tr.heat ? `<span class="trend-heat">${esc(tr.heat)}</span>` : ''}</div>
        <h3>${esc(tr.title)}</h3>
        <p class="fine">${esc(tr.category)} · ${esc(tr.idea?.format || '')}</p>
        <p>${esc(tr.idea?.concept || '')}</p>
        <div class="trend-foot"><span class="trend-tag">${esc(tr.idea?.hashtag || '')}</span><a class="pill sm lime" href="/creer?trend=${trendTitle}&story=${story}&concept=${concept}">${esc(T('createFromTrend'))}</a></div>
      </article>`;
    }).join('');
  } catch (e) { box.innerHTML = `<p class="fine">Tendances indisponibles : ${esc(e.message || '')}</p>`; }
}
$('#trends-refresh')?.addEventListener('click', () => loadTrends(true));

load();
loadPosts();
loadTrends(false);
// Refresh when the language changes in another tab / after returning from settings.
window.addEventListener('focus', () => { if (window.VC) { window.VC.applyI18n(document); } });
