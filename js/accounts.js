// ViralCity AI — Accounts screen: real OAuth connections, calendar of scheduled publications,
// series/sagas creation and calendar updates.
import { PREDEFINED_CHARACTERS } from './shared/characters.js';
import { CITIES } from './shared/cities.js';
const $ = (s) => document.querySelector(s);
const VC = () => window.VC;
const T = (k) => (window.VC ? window.VC.t(k) : k);
const esc = (s) => (window.VC ? window.VC.esc(s) : String(s ?? ''));
const PLAT_LABEL = { tiktok: 'TikTok', youtube: 'YouTube', instagram: 'Instagram', facebook: 'Facebook' };
const STATUS_LABELS = { pending: 'En attente', scheduled: 'Programmée', publishing: 'Publication en cours', published: 'Publiée', error: 'Erreur', paused: 'En pause', planned: 'Planifié', rendering: 'En production', ready: 'Prêt' };
const STATUS_BADGE = { pending: 'pending', scheduled: 'scheduled', publishing: 'scheduled', published: 'published', error: 'error', paused: 'paused', planned: 'pending', rendering: 'scheduled', ready: 'published' };
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmtDate = (iso) => { try { return new Date(iso).toLocaleString(VC().getLang() === 'fr' ? 'fr-FR' : undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(iso || ''); } };
function localInput(iso) { const d = iso ? new Date(iso) : new Date(Date.now() + 3600e3); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; }
let calMonth = new Date(); calMonth.setDate(1);
let accounts = [], events = [], seriesList = [], oauthReady = false;

// ---------- accounts ----------
async function loadAccounts() {
  const box = $('#social-accounts');
  try {
    const data = await VC().api('/api/social/accounts');
    accounts = data.accounts || []; oauthReady = !!data.oauthReady;
    $('#oauth-note').textContent = oauthReady ? '' : 'PUBLIC_BASE_URL n’est pas défini : les retours OAuth utiliseront l’adresse locale.';
    box.innerHTML = accounts.map(a => {
      const cls = a.connected ? 'on' : (a.configured ? 'ready' : 'off');
      const badge = a.connected ? T('connected') : (a.configured ? 'Prêt à connecter' : T('notConfigured'));
      const action = a.connected
        ? `<button class="pill sm" data-disconnect="${a.platform}">${esc(T('disconnect'))}</button>`
        : a.configured
          ? `<a class="pill sm lime" href="/api/social/${a.platform}/connect">${esc(T('connect'))}</a>`
          : `<span class="pill sm disabled" aria-disabled="true">${esc(T('connect'))}</span>`;
      return `<article class="social-card ${cls}" data-platform="${a.platform}">
        <div class="social-top"><b>${esc(a.label)}</b><span class="badge-status ${a.connected ? 'published' : (a.configured ? 'scheduled' : 'error')}">${esc(badge)}</span></div>
        <p class="fine">${a.connected ? `Compte : ${esc(a.profile?.name || a.profile?.username || '—')}${a.profile?.pageName ? ' · Page ' + esc(a.profile.pageName) : ''}${a.connectedAt ? ' · connecté le ' + esc(fmtDate(a.connectedAt)) : ''}` : (a.configured ? 'Application configurée. Clique sur Connecter pour autoriser ton compte.' : 'Intégration non configurée sur le serveur.')}</p>
        ${a.note ? `<p class="post-err">${esc(a.note)}</p>` : ''}
        <div class="player-actions">${action}</div>
      </article>`;
    }).join('');
    box.querySelectorAll('[data-disconnect]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm(`Déconnecter ${PLAT_LABEL[b.dataset.disconnect]} ?`)) return;
      try { await VC().api(`/api/social/${b.dataset.disconnect}`, { method: 'DELETE' }); await loadAccounts(); VC().toast('Compte déconnecté.'); } catch (e) { VC().toast(e.message, true); }
    }));
  } catch (e) { box.innerHTML = `<p class="fine">${esc(e.message || '')}</p>`; }
}

// ---------- calendar & upcoming ----------
async function loadCalendar() {
  const from = new Date(calMonth.getFullYear(), calMonth.getMonth(), 1);
  const to = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1);
  try {
    const data = await VC().api(`/api/calendar?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`);
    events = data.events || [];
  } catch (e) { events = []; }
  renderCalendar();
  await loadUpcoming();
}
function renderCalendar() {
  const grid = $('#calendar-grid');
  try { $('#cal-label').textContent = calMonth.toLocaleDateString(VC().getLang() === 'fr' ? 'fr-FR' : undefined, { month: 'long', year: 'numeric' }); } catch (e) { $('#cal-label').textContent = ''; }
  const first = new Date(calMonth.getFullYear(), calMonth.getMonth(), 1);
  const startOffset = (first.getDay() + 6) % 7;
  const start = new Date(first.getFullYear(), first.getMonth(), first.getDate() - startOffset);
  const today = dayKey(new Date());
  const byDay = {};
  for (const ev of events) { const k = dayKey(new Date(ev.at)); (byDay[k] = byDay[k] || []).push(ev); }
  let html = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(d => `<div class="cal-dow">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const k = dayKey(d); const inMonth = d.getMonth() === calMonth.getMonth();
    const evs = byDay[k] || [];
    html += `<div class="cal-cell${inMonth ? '' : ' out'}${k === today ? ' today' : ''}"><span class="cal-day">${d.getDate()}</span><div class="cal-events">${evs.slice(0, 3).map(ev => `<span class="cal-ev ${STATUS_BADGE[ev.status] || ''}" title="${esc(ev.title)} · ${esc(STATUS_LABELS[ev.status] || ev.status)}">${esc(ev.title)}</span>`).join('')}${evs.length > 3 ? `<span class="fine">+${evs.length - 3}</span>` : ''}</div></div>`;
  }
  grid.innerHTML = html;
}
async function loadUpcoming() {
  const box = $('#upcoming-list');
  try {
    const [pd, sd] = await Promise.all([VC().api('/api/posts'), VC().api('/api/series')]);
    seriesList = sd.series || [];
    const posts = (pd.posts || []).slice().sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
    const rows = [];
    for (const p of posts) rows.push({ type: 'post', at: p.scheduledAt, post: p });
    for (const s of seriesList) for (const ep of s.episodes) if (!ep.postId && ep.status !== 'published') rows.push({ type: 'episode', at: ep.scheduledAt, series: s, ep });
    rows.sort((a, b) => new Date(a.at) - new Date(b.at));
    if (!rows.length) { box.innerHTML = `<p class="fine">Aucune publication programmée. Publie une vidéo depuis l’onglet Vidéos ou crée une série ci-dessous.</p>`; return; }
    box.innerHTML = rows.map(r => {
      if (r.type === 'post') {
        const p = r.post;
        return `<article class="post-row">
          <div class="post-main">
            <b>${esc(p.title || 'Vidéo')}</b> <span class="badge-status ${STATUS_BADGE[p.status] || ''}">${esc(STATUS_LABELS[p.status] || p.status)}</span>
            <div class="post-meta">${esc(fmtDate(p.scheduledAt))}${p.seriesId ? ' · série' : ''} · ${p.platforms.map(pl => PLAT_LABEL[pl] || pl).join(', ')}</div>
            ${p.error ? `<p class="post-err">${esc(p.error)}</p>` : ''}
            <div class="post-resched"><label class="fine">Déplacer : <input type="datetime-local" data-resched-input="${esc(p.id)}" value="${localInput(p.scheduledAt)}"></label><button class="pill sm" data-resched="${esc(p.id)}">Déplacer</button></div>
          </div>
          <div class="post-actions">
            ${p.status === 'scheduled' ? `<button class="pill sm" data-post-action="pause" data-post-id="${esc(p.id)}">${esc(T('pause'))}</button>` : ''}
            ${p.status === 'paused' ? `<button class="pill sm" data-post-action="resume" data-post-id="${esc(p.id)}">${esc(T('resumeAction'))}</button>` : ''}
            ${p.status === 'error' ? `<button class="pill sm" data-post-action="retry" data-post-id="${esc(p.id)}">Réessayer</button>` : ''}
            ${p.status !== 'published' ? `<button class="pill sm" data-post-action="delete" data-post-id="${esc(p.id)}">${esc(T('cancel'))}</button>` : ''}
            ${p.status === 'published' && p.results ? Object.entries(p.results).filter(([, r]) => r.url).map(([pl, r]) => `<a class="pill sm" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(PLAT_LABEL[pl] || pl)}</a>`).join('') : ''}
          </div>
        </article>`;
      }
      const ep = r.ep;
      return `<article class="post-row"><div class="post-main"><b>${esc(r.series.title)} — ${esc(ep.title)}</b> <span class="badge-status ${STATUS_BADGE[ep.status] || ''}">${esc(STATUS_LABELS[ep.status] || ep.status)}</span><div class="post-meta">${esc(fmtDate(ep.scheduledAt))} · épisode ${ep.episodeNumber || ep.number}/${r.series.episodeCount}</div>${ep.error ? `<p class="post-err">${esc(ep.error)}</p>` : ''}</div></article>`;
    }).join('');
    bindPostActions(box);
  } catch (e) { box.innerHTML = `<p class="fine">${esc(e.message || '')}</p>`; }
}
function bindPostActions(root) {
  root.querySelectorAll('[data-post-action]').forEach(b => b.addEventListener('click', async () => {
    const id = b.dataset.postId, action = b.dataset.postAction;
    try {
      if (action === 'delete') { if (!confirm('Supprimer cette publication programmée ?')) return; await VC().api(`/api/posts/${id}`, { method: 'DELETE' }); }
      else await VC().api(`/api/posts/${id}`, { method: 'PATCH', body: JSON.stringify({ action }) });
      VC().toast('Publication mise à jour.'); await loadCalendar();
    } catch (e) { VC().toast(e.message, true); }
  }));
  root.querySelectorAll('[data-resched]').forEach(b => b.addEventListener('click', async () => {
    const id = b.dataset.resched; const input = root.querySelector(`[data-resched-input="${CSS.escape(id)}"]`);
    if (!input?.value) return;
    try { await VC().api(`/api/posts/${id}`, { method: 'PATCH', body: JSON.stringify({ scheduledAt: new Date(input.value).toISOString() }) }); VC().toast('Date modifiée.'); await loadCalendar(); } catch (e) { VC().toast(e.message, true); }
  }));
}
$('#cal-prev').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); loadCalendar(); });
$('#cal-next').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); loadCalendar(); });

// ---------- series ----------
function buildSeriesForm() {
  $('#sr-chars').innerHTML = PREDEFINED_CHARACTERS.map(c => `<label class="chk"><input type="checkbox" value="${c.id}" ${c.id === 'hugo' ? 'checked' : ''}> ${esc(c.name)}</label>`).join('');
  $('#sr-city').innerHTML = CITIES.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  $('#sr-start').value = localInput();
}
function syncSeriesFields() {
  const every = $('#sr-every').value;
  $('#sr-weekdays').hidden = every !== 'week';
  $('#sr-custom-wrap').hidden = every !== 'custom';
  $('#sr-interval-wrap').hidden = every === 'custom';
  $('#sr-start-wrap').hidden = every === 'custom';
}
$('#sr-every').addEventListener('change', syncSeriesFields);
$('#series-toggle').addEventListener('click', () => { $('#series-form').hidden = !$('#series-form').hidden; });
$('#sr-cancel').addEventListener('click', () => { $('#series-form').hidden = true; });
$('#series-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const errBox = $('#sr-error'); errBox.hidden = true;
  const ids = [...document.querySelectorAll('#sr-chars input:checked')].map(i => i.value);
  if (!ids.length) { errBox.textContent = 'Choisis au moins un personnage.'; errBox.hidden = false; return; }
  if (ids.length > 4) { errBox.textContent = 'Choisis 4 personnages maximum.'; errBox.hidden = false; return; }
  const characters = ids.map(id => JSON.parse(JSON.stringify(PREDEFINED_CHARACTERS.find(c => c.id === id)))).filter(Boolean);
  const every = $('#sr-every').value;
  const frequency = { every, interval: Math.max(1, Number($('#sr-interval').value) || 1) };
  if (every === 'week') frequency.weekdays = [...document.querySelectorAll('#sr-weekdays input:checked')].map(i => Number(i.value));
  if (every === 'custom') {
    frequency.dates = $('#sr-custom').value.split(/\n+/).map(s => s.trim()).filter(Boolean).map(s => new Date(s).toISOString());
    if (!frequency.dates.length) { errBox.textContent = 'Ajoute au moins une date au format 2026-12-31T18:00.'; errBox.hidden = false; return; }
  }
  const startAt = every === 'custom' ? frequency.dates[0] : new Date($('#sr-start').value).toISOString();
  const body = {
    title: $('#sr-title').value.trim(), premise: $('#sr-premise').value.trim(), characterIds: ids, characters,
    city: $('#sr-city').value, format: $('#sr-format').value, quality: Number($('#sr-quality').value),
    episodeCount: Number($('#sr-count').value), frequency, startAt,
    platforms: [...document.querySelectorAll('#sr-platforms input:checked')].map(i => i.value)
  };
  const btn = ev.submitter || $('#series-form button[type="submit"]'); if (btn) btn.disabled = true;
  try {
    await VC().api('/api/series', { method: 'POST', body: JSON.stringify(body) });
    VC().toast('Série créée : l’épisode 1 est en cours de production.');
    $('#series-form').reset(); buildSeriesForm(); syncSeriesFields(); $('#series-form').hidden = true;
    await loadUpcoming(); await loadCalendar(); renderSeries();
  } catch (e) { errBox.textContent = e.message || 'Création impossible.'; errBox.hidden = false; }
  finally { if (btn) btn.disabled = false; }
});
function renderSeries() {
  const box = $('#series-list');
  if (!seriesList.length) { box.innerHTML = `<p class="fine">${esc(T('noSeries'))}</p>`; return; }
  box.innerHTML = seriesList.map(s => `<article class="series-card" data-series="${esc(s.id)}">
    <div class="series-head"><div><b>${esc(s.title)}</b><p class="fine">${esc(s.premise)}</p></div><button class="pill sm" data-series-delete="${esc(s.id)}">${esc(T('cancel'))}</button></div>
    <div class="series-stats"><span>${s.stats?.total || s.episodes.length} ${esc(T('episodes'))}</span><span>${s.stats?.published || 0} publié(s)</span><span>${s.stats?.ready || 0} prêt(s)</span><span>${s.stats?.rendering || 0} en production</span><span>${s.stats?.planned || 0} planifié(s)</span>${s.stats?.nextAt ? `<span>Prochaine : ${esc(fmtDate(s.stats.nextAt))}</span>` : ''}</div>
    <details class="series-edit"><summary>Modifier le calendrier de la série</summary>
      <form class="series-edit-form" data-series-form="${esc(s.id)}">
        <label class="pub-field"><span>${esc(T('frequency'))}</span><select name="every"><option value="hour" ${s.frequency.every === 'hour' ? 'selected' : ''}>Toutes les N heures</option><option value="day" ${s.frequency.every === 'day' ? 'selected' : ''}>Tous les N jours</option><option value="week" ${s.frequency.every === 'week' ? 'selected' : ''}>Chaque semaine</option><option value="custom" ${s.frequency.every === 'custom' ? 'selected' : ''}>Dates personnalisées</option></select></label>
        <label class="pub-field"><span>Tous les N</span><input type="number" name="interval" min="1" max="30" value="${Number(s.frequency.interval) || 1}"></label>
        <label class="pub-field"><span>Première date</span><input type="datetime-local" name="startAt" value="${localInput(s.startAt)}"></label>
        <button class="pill sm lime" type="submit">Mettre à jour le calendrier</button>
      </form>
      <p class="fine">Les épisodes déjà publiés ne changent pas. Les suivants sont replanifiés et leurs publications sont déplacées automatiquement.</p>
    </details>
    <details class="series-eps" open><summary>${esc(T('episodes'))} (${s.episodes.length})</summary>
      <ol>${s.episodes.map(ep => `<li><span class="ep-num">${String(ep.number).padStart(2, '0')}</span><span class="ep-title"><b>${esc(ep.title)}</b><small>${esc(fmtDate(ep.scheduledAt))}</small></span><span class="badge-status ${STATUS_BADGE[ep.status] || ''}">${esc(STATUS_LABELS[ep.status] || ep.status)}</span>${ep.creationId ? `<a class="fine" href="/creations">Voir</a>` : ''}${ep.error ? `<small class="post-err">${esc(ep.error)}</small>` : ''}</li>`).join('')}</ol>
    </details>
  </article>`).join('');
  box.querySelectorAll('[data-series-delete]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('Supprimer cette série et ses publications non publiées ?')) return;
    try { await VC().api(`/api/series/${b.dataset.seriesDelete}`, { method: 'DELETE' }); VC().toast('Série supprimée.'); await loadCalendar(); renderSeries(); } catch (e) { VC().toast(e.message, true); }
  }));
  box.querySelectorAll('[data-series-form]').forEach(f => f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const id = f.dataset.seriesForm; const fd = new FormData(f);
    const freq = { every: fd.get('every'), interval: Number(fd.get('interval')) || 1 };
    if (freq.every === 'custom') { const s = seriesList.find(x => x.id === id); freq.dates = s.episodes.map(e => e.scheduledAt); }
    try {
      await VC().api(`/api/series/${id}`, { method: 'PATCH', body: JSON.stringify({ frequency: freq, startAt: new Date(fd.get('startAt')).toISOString() }) });
      VC().toast('Calendrier de la série mis à jour.'); await loadCalendar(); renderSeries();
    } catch (e) { VC().toast(e.message, true); }
  }));
}

function initProfile() {
  const KEY = 'viralcity_profile';
  const nameInput = $('#profile-name'); const status = $('#profile-status');
  if (!nameInput) return;
  try { const saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved?.displayName) nameInput.value = saved.displayName; } catch (e) {}
  $('#profile-save')?.addEventListener('click', () => {
    const displayName = nameInput.value.trim().slice(0, 40);
    try { localStorage.setItem(KEY, JSON.stringify({ displayName })); } catch (e) {}
    if (status) status.textContent = displayName ? `Profil enregistré : ${displayName}.` : 'Nom vide enregistré.';
    VC().toast('Profil enregistré dans ce navigateur.');
  });
  $('#profile-clear')?.addEventListener('click', () => {
    try { localStorage.removeItem(KEY); } catch (e) {}
    nameInput.value = ''; if (status) status.textContent = 'Profil effacé.';
    VC().toast('Profil effacé.');
  });
}
(async function init() {
  initProfile(); buildSeriesForm(); syncSeriesFields();
  const q = new URLSearchParams(location.search);
  if (q.get('connected')) { VC().toast(`Compte ${PLAT_LABEL[q.get('connected')] || q.get('connected')} connecté.`); }
  if (q.get('socialError')) { VC().toast(q.get('socialError'), true); }
  if (q.get('connected') || q.get('socialError')) history.replaceState(null, '', '/comptes');
  await loadAccounts();
  await loadUpcoming();
  renderSeries();
  await loadCalendar();
})();
window.addEventListener('focus', () => { if (window.VC) VC().applyI18n(document); });
