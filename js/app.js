// ViralCity AI — creation studio controller (6 guided steps, local draft + server persistence).
import {
  PREDEFINED_CHARACTERS, CHARACTERS_BY_ID, cloneCharacter, makeCustomCharacter, EDITOR_GROUPS,
  HAIR_STYLES, COLOR_PALETTE, SKIN_TONES, HAIR_COLORS, EYE_COLORS
} from '/js/shared/characters.js';
import { CITIES, CITIES_BY_ID, LOCATION_LABELS } from '/js/shared/cities.js';
import { STORY_EXAMPLES } from '/js/shared/stories.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DRAFT_KEY = 'viralcity_draft';
const MAX_CAST = 4;
const LOC_LABELS = { ...LOCATION_LABELS, street: 'Rue principale', park: 'Parc', modest_home: 'Petite maison', villa: 'Grande villa', luxury_apartment: 'Appartement luxueux', school: 'École', shop: 'Magasin', restaurant: 'Restaurant', office: 'Bureau' };
const TIME_LABELS = { morning: 'Matin', day: 'Journée', sunset: 'Coucher de soleil', night: 'Nuit', rain: 'Pluie' };
const CAM_LABELS = { wide: 'Plan large', push: 'Zoom avant', pull: 'Zoom arrière', pan: 'Panoramique', orbit: 'Orbite', close: 'Gros plan', low: 'Contre-plongée', high: 'Vue de haut', tracking: 'Suivi', side: 'Plan latéral' };
const ACTION_LABELS = { idle: 'Présentation', walk: 'Marche', run: 'Course', jump: 'Saut', cheer: 'Célébration', wave: 'Salut', work: 'Action', surprise: 'Surprise', sad: 'Tristesse', dance: 'Danse', point: 'Geste', sit: 'Assis', celebrate: 'Fête', give: 'Don', think: 'Réflexion' };
const EMOTION_LABELS = { neutral: 'Neutre', smile: 'Sourire', sad: 'Tristesse', angry: 'Colère', surprised: 'Surprise' };

const STEPS = [
  { key: 'story', label: 'Histoire', eyebrow: 'Étape 1 sur 6 · Histoire', heading: 'Quelle histoire veux-tu raconter ?', lead: "Décris ton histoire avec tes propres mots. L'intelligence artificielle comprendra les événements, les personnages, les changements de situation et les différentes scènes." },
  { key: 'characters', label: 'Personnages', eyebrow: 'Étape 2 sur 6 · Personnages', heading: 'Choisis tes personnages.', lead: "Sélectionne un ou plusieurs personnages (4 maximum) puis personnalise-les. Le premier personnage sélectionné est le héros principal de l'histoire." },
  { key: 'city', label: 'Ville', eyebrow: 'Étape 3 sur 6 · Ville', heading: 'Choisis ta ville.', lead: "Une seule ville principale donne son univers à la vidéo. Les scènes seront construites à partir de ses rues, de son architecture et de son ambiance." },
  { key: 'analysis', label: 'Analyse', eyebrow: 'Étape 4 sur 6 · Analyse', heading: 'Analyse ton histoire.', lead: "Vérifie le découpage en scènes, les personnages, les émotions et les changements d'apparence avant de générer la vidéo. Tu peux revenir en arrière à tout moment." },
  { key: 'generate', label: 'Génération', eyebrow: 'Étape 5 sur 6 · Génération', heading: 'Génère ta vidéo.', lead: "Choisis le format et la qualité de rendu. Chaque étape de progression correspond à une opération réelle sur le serveur : aucune avancée simulée." },
  { key: 'preview', label: 'Aperçu', eyebrow: 'Étape 6 sur 6 · Aperçu', heading: 'Ton aperçu.', lead: "Regarde ta vidéo, navigue de scène en scène et demande des modifications en texte libre. Seules les scènes concernées sont régénérées." }
];

const emptyState = () => ({
  id: null, step: 0, story: '', characters: [], city: null, format: '9:16', quality: 480,
  analysis: null, stale: false, modeLabel: '', engine: null, videoUrl: null, posterUrl: null, version: 0,
  audio: null, probe: null, title: '', duration: null, lastEdit: null, lastJob: null, job: null,
  editText: '', editFeedback: null, charFilter: 'all', lastSyncedAt: null, kling: null, credits: null
});
let state = emptyState();
let status = null;
let klingStatus = null;
let klingPollTimer = null;
let editor = null;
let eventSource = null;
let pollTimer = null;
let syncTimer = null;
let syncPromise = Promise.resolve();
let jobHandledKey = '';
let switching = false;
// Only fields that really changed are sent to the server: PATCHing characters clears the stored analysis.
const dirty = { content: false, options: false };

function toast(msg, err = false) {
  const el = $('#toast'); if (!el) return;
  el.textContent = msg; el.classList.toggle('err', !!err); el.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 3600);
}
function saveLocal() {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(state)); } catch (e) {}
}
function loadLocal() {
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      state = { ...emptyState(), ...raw };
      if (!Array.isArray(state.characters)) state.characters = [];
      if (state.step < 0 || state.step > 5) state.step = 0;
    }
  } catch (e) { state = emptyState(); }
}
async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
  let data = {}; try { data = await res.json(); } catch (e) {}
  if (!res.ok) { const e = new Error(data.error || `Erreur serveur (${res.status})`); e.status = res.status; throw e; }
  return data;
}
function storyValid() { return (state.story || '').trim().length >= 20; }
function castValid() { return state.characters.length >= 1; }
function cityValid() { return !!state.city && !!CITIES_BY_ID[state.city]; }
function analysisReady() { return !!(state.analysis && state.analysis.scenes?.length && !state.stale); }
function jobActive() { return !!state.job && ['queued', 'running'].includes(state.job.status); }
function sumDur(scenes) { return (scenes || []).reduce((a, s) => a + (Number(s.duration) || 0), 0); }
function avatar(charOrId, cls = '') {
  const c = typeof charOrId === 'string' ? (state.characters.find(x => x.id === charOrId) || CHARACTERS_BY_ID[charOrId]) : charOrId;
  const id = c?.id || 'x'; const name = c?.name || '?';
  if (CHARACTERS_BY_ID[id] || state.characters.some(x => x.id === id && !x.custom) || CHARACTERS_BY_ID[id]) return `<img class="${cls}" src="/assets/characters/${id}.jpg" alt="${name}" loading="lazy">`;
  return `<span class="${cls} avatar-fb" title="${name}" style="display:inline-flex;align-items:center;justify-content:center;background:${c?.appearance?.topColor || '#3B82F6'};color:#fff;font-weight:700;font-size:12px">${name.slice(0, 1).toUpperCase()}</span>`;
}

// ---------- server persistence ----------
async function ensureDraft() {
  await syncPromise;
  syncPromise = (async () => {
    let res;
    if (state.id) {
      const body = {};
      if (dirty.content) {
        body.story = state.story;
        if (state.city) body.city = state.city;
        if (state.characters.length) body.characters = state.characters;
        if (state.stale && state.analysis) body.resetAnalysis = true;
      }
      if (dirty.options) { body.format = state.format; body.quality = state.quality; }
      res = await api(`/api/creations/${state.id}`, { method: 'PATCH', body: JSON.stringify(body) });
    } else {
      res = await api('/api/creations', { method: 'POST', body: JSON.stringify({ story: state.story, characters: state.characters, city: state.city || 'newyork', format: state.format, quality: state.quality }) });
      state.id = res.creation.id;
    }
    dirty.content = false; dirty.options = false;
    state.lastSyncedAt = new Date().toISOString();
    saveLocal();
    return res;
  })();
  try { return await syncPromise; } catch (e) { console.warn('sync failed', e); throw e; }
}
function scheduleSync() { clearTimeout(syncTimer); syncTimer = setTimeout(() => { ensureDraft().catch(() => {}); }, 600); }
function dataChanged({ resetVideo = true } = {}) {
  dirty.content = true;
  if (state.analysis) state.stale = true;
  if (resetVideo) { state.videoUrl = null; state.posterUrl = null; state.probe = null; state.audio = null; state.lastEdit = null; state.editFeedback = null; state.title = ''; state.duration = null; state.job = null; state.version = 0; }
  saveLocal(); scheduleSync();
}

// ---------- init ----------
function applyTrendParams() {
  const q = new URLSearchParams(location.search);
  const trend = q.get('trend'), story = q.get('story'), concept = q.get('concept');
  if (!trend && !story) return;
  const banner = $('#trend-banner');
  const clean = (v) => { try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; } };
  const trendTitle = clean(trend), storyText = clean(story), conceptText = clean(concept);
  if (storyText && (!(state.story || '').trim() || !state.id)) { state.story = storyText.slice(0, 6000); saveLocal(); }
  if (banner) {
    banner.hidden = false;
    banner.innerHTML = `<b>Tendance :</b> ${escapeHtml(trendTitle || 'Idée de tendance')}${conceptText ? ` · ${escapeHtml(conceptText)}` : ''} <button type="button" class="pill sm" id="trend-use">Utiliser cette histoire</button>`;
    banner.querySelector('#trend-use')?.addEventListener('click', () => { state.story = storyText.slice(0, 6000); state.step = 0; state.stale = !!state.analysis; saveLocal(); renderStep(); });
  }
}

async function init() {
  loadLocal();
  applyTrendParams();
  if (location.hash === '#personnages' && state.step === 0) state.step = 1;
  renderStoryExamples();
  bindStaticEvents();
  renderStepper(); renderCharacters(); renderCities();
  renderStep();
  try {
    status = await api('/api/status');
    const chip = $('#chip-llm');
    chip.textContent = status.llm.configured ? `IA connectée · ${status.llm.model}` : 'Analyse locale';
    chip.classList.toggle('on', !!status.llm.configured);
    chip.title = `${status.llm.label} · ${status.tts.label}`;
  } catch (e) { $('#chip-llm').textContent = 'Serveur indisponible'; }
  await loadKlingStatus();
  renderGenSummary(); renderGenLaunchNote();
  // Reconnect to an existing server creation and job
  if (state.id) {
    try {
      const { creation, job } = await api(`/api/creations/${state.id}`).then(r => { if (r.kling) state.kling = r.kling; if (r.credits) state.credits = r.credits; return r; });
      mergeServerCreation(creation);
      if (job && ['queued', 'running'].includes(job.status)) {
        state.job = job; saveLocal();
        if (state.step < 4) state.step = 4;
        renderStep(); attachJobStream(job);
      } else if (job && job.status === 'done' && creation.videoUrl) {
        state.job = { ...job, status: 'done' }; saveLocal();
      } else if (job && job.status === 'error') {
        state.job = job; saveLocal();
        if (state.step === 4) { renderStep(); }
      }
      if (creation.videoUrl && !state.videoUrl) { state.videoUrl = creation.videoUrl; state.step = 5; }
      if (state.videoUrl && state.step === 4 && !jobActive()) state.step = 5;
      renderStepper(); renderStep();
    } catch (e) { if (e.status === 404) { state.id = null; saveLocal(); } }
  }
  // Draft exists on server without id? create it silently on first step navigation or data change.
}
function mergeServerCreation(creation) {
  if (!creation) return;
  state.id = creation.id;
  const localStory = (state.story || '').trim();
  const serverStory = (creation.story || '').trim();
  const keepLocalStory = localStory && localStory !== serverStory && !creation.analysis && !creation.videoUrl && state.stale;
  if (!keepLocalStory) {
    state.story = creation.story || '';
    state.characters = Array.isArray(creation.characters) && creation.characters.length ? creation.characters : state.characters;
    state.city = creation.city || state.city;
  }
  state.format = creation.format || state.format;
  state.quality = creation.quality || state.quality;
  state.analysis = creation.analysis || state.analysis;
  state.videoUrl = creation.videoUrl || null;
  state.posterUrl = creation.posterUrl || null;
  state.version = creation.version || 0;
  state.audio = creation.audio || null;
  state.probe = creation.probe || null;
  state.title = creation.title || (state.analysis?.title) || '';
  state.duration = creation.duration || (state.analysis ? sumDur(state.analysis.scenes) : null);
  state.lastEdit = creation.lastEdit || state.lastEdit || null;
  state.stale = !!(state.analysis && ((state.story || '').trim() !== serverStory || !state.analysis.scenes?.length));
  state.modeLabel = creation.analysis ? (creation.analysis.mode === 'llm' ? `IA connectée (${creation.analysis.engine?.model || 'modèle configuré'})` : creation.analysis.mode === 'local-fallback' ? 'Analyse locale (IA configurée indisponible)' : 'Analyse locale (aucune clé IA configurée)') : state.modeLabel;
  state.lastSyncedAt = new Date().toISOString();
  saveLocal();
}

// ---------- stepper & navigation ----------
function canGo(i) {
  if (i < 0 || i > 5) return false;
  if (i === 0) return true;
  if (i === 1) return storyValid() || state.step > 0;
  if (i === 2) return (storyValid() && castValid()) || state.step > 2;
  if (i === 3) return cityValid() || !!state.analysis || state.step > 3;
  if (i === 4) return analysisReady() || !!state.videoUrl || state.step > 4;
  if (i === 5) return !!state.videoUrl || jobActive();
  return false;
}
function renderStepper() {
  const ol = $('#stepper');
  ol.innerHTML = STEPS.map((s, i) => `<li><button type="button" data-step="${i}" class="${i === state.step ? 'current' : i < state.step ? 'done' : ''}" ${canGo(i) ? '' : 'disabled'}><i>${i < state.step ? '✓' : i + 1}</i>${s.label}</button></li>`).join('');
  $$('button', ol).forEach(b => b.addEventListener('click', () => { const i = Number(b.dataset.step); if (canGo(i) && !jobActive()) goStep(i); else if (jobActive()) toast('Un rendu est en cours : suis sa progression avant de changer d’étape.'); }));
  $('#app-progress-fill').style.width = `${((state.step + 1) / 6) * 100}%`;
}
async function goStep(i) {
  if (switching) return;
  if (!canGo(i)) { toast('Complète d’abord les étapes précédentes.'); return; }
  switching = true;
  try {
    if (i === 3 || i === 4) { if (!state.id || state.stale) await ensureDraft().catch(() => {}); }
    state.step = i; saveLocal(); renderStep();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } finally { switching = false; }
}
function renderStep() {
  const s = STEPS[state.step];
  $('#step-eyebrow').textContent = s.eyebrow; $('#step-heading').textContent = s.heading; $('#step-lead').textContent = s.lead;
  $$('.panel').forEach(p => { p.hidden = Number(p.dataset.step) !== state.step; });
  renderStepper();
  updateBottomNav();
  if (state.step === 0) { const ta = $('#story-input'); if (ta.value !== state.story) ta.value = state.story; updateStoryCount(); }
  if (state.step === 1) renderCharacters();
  if (state.step === 2) { renderCities(); renderAnalysisContext(); }
  if (state.step === 3) { renderAnalysis(); }
  if (state.step === 4) { renderGenSummary(); renderProgress(); }
  if (state.step === 5) { renderPreview(); renderProgress(); renderKling(); }
}
function updateBottomNav() {
  const nav = $('#app-navbtns'); const back = $('#btn-back'); const next = $('#btn-next');
  const hideNav = state.step >= 4;
  nav.classList.toggle('hide', hideNav);
  back.style.visibility = state.step === 0 ? 'hidden' : 'visible';
  const labels = ['Choisir mes personnages →', 'Choisir ma ville →', 'Analyser mon histoire →', 'Choisir le format →'];
  next.textContent = labels[state.step] || 'Continuer →';
  if (state.step === 0) next.disabled = !storyValid();
  else if (state.step === 1) next.disabled = !castValid();
  else if (state.step === 2) next.disabled = false;
  else if (state.step === 3) next.disabled = !analysisReady();
}
function updateNext() { updateBottomNav(); renderStepper(); }

// ---------- STEP 1 : story ----------
function updateStoryCount() {
  const n = ($('#story-input').value || '').length;
  $('#story-count').textContent = `${n} signe${n > 1 ? 's' : ''} · ${(state.story || '').trim().split(/\s+/).filter(Boolean).length} mot${(state.story || '').trim().split(/\s+/).filter(Boolean).length > 1 ? 's' : ''}`;
}
function renderStoryExamples() {
  $('#story-examples').innerHTML = STORY_EXAMPLES.map(e => `<button type="button" class="example" data-example="${e.id}">${e.label}<small>${e.story.slice(0, 56)}…</small></button>`).join('');
  $$('#story-examples .example').forEach(b => b.addEventListener('click', () => {
    const ex = STORY_EXAMPLES.find(x => x.id === b.dataset.example); if (!ex) return;
    state.story = ex.story; $('#story-input').value = ex.story; updateStoryCount(); dataChanged(); updateNext();
    toast('Exemple chargé. Modifie-le comme tu veux.');
    $('#story-input').focus();
  }));
}

// ---------- STEP 2 : characters ----------
function selectedIds() { return state.characters.map(c => c.id); }
function renderCharacters() {
  const grid = $('#char-grid');
  const filter = state.charFilter || 'all';
  const custom = state.characters.filter(c => c.custom);
  let list = PREDEFINED_CHARACTERS.map(c => ({ char: state.characters.find(x => x.id === c.id) || c, base: c }));
  if (filter === 'male') list = [...list.filter(x => x.base.gender === 'male'), ...custom.filter(c => c.gender === 'male').map(c => ({ char: c, base: c }))];
  if (filter === 'female') list = [...list.filter(x => x.base.gender === 'female'), ...custom.filter(c => c.gender === 'female').map(c => ({ char: c, base: c }))];
  if (filter === 'all') list = [...list, ...custom.map(c => ({ char: c, base: c }))];
  if (filter === 'custom') list = custom.map(c => ({ char: c, base: c }));
  $$('#char-filters button').forEach(b => b.classList.toggle('on', b.dataset.filter === filter));
  if (!list.length) {
    grid.innerHTML = `<div class="char-empty">${filter === 'custom' ? 'Aucun personnage personnalisé pour le moment. Clique sur « Créer un personnage » pour inventer le tien.' : 'Aucun personnage dans cette catégorie.'}</div>`;
  } else {
    grid.innerHTML = list.map(({ char, base }) => {
      const sel = selectedIds().includes(char.id); const isCustom = !!char.custom; const idx = selectedIds().indexOf(char.id);
      return `<button type="button" class="char-card ${sel ? 'sel' : ''}" data-char="${char.id}" aria-pressed="${sel}">
        <span class="imgwrap">${isCustom ? `<span style="display:flex;width:100%;aspect-ratio:1/1;align-items:center;justify-content:center;background:linear-gradient(160deg,${char.appearance?.topColor || '#3B82F6'},#15151A);font-size:64px;font-weight:700;color:#fff">${(char.name || 'M').slice(0, 1).toUpperCase()}</span>` : `<img src="/assets/characters/${char.id}.jpg" width="480" height="480" alt="${char.name}, personnage 3D en blocs" loading="lazy">`}
          <span class="badge-g ${isCustom ? 'custom' : ''}">${isCustom ? 'Sur mesure' : char.gender === 'female' ? 'Féminin' : 'Masculin'}${sel && idx === 0 ? ' · Héros' : ''}</span>
          <span class="check">✓</span></span>
        <span class="info"><b>${char.name}</b><small>${char.tagline || 'Personnage personnalisé'}</small><span class="edit-hint">${sel ? 'Modifier dans l’éditeur' : 'Sélectionner et personnaliser'} →</span></span>
      </button>`;
    }).join('');
    $$('.char-card', grid).forEach(card => card.addEventListener('click', () => onCharCardClick(card.dataset.char)));
  }
  renderSelectedBar(); updateCharCount();
}
function updateCharCount() { $('#sel-count').textContent = `${state.characters.length} / ${MAX_CAST} sélectionné${state.characters.length > 1 ? 's' : ''}`; }
function renderSelectedBar() {
  const bar = $('#selected-bar'); if (!bar) return;
  if (!state.characters.length) { bar.classList.remove('on'); bar.innerHTML = ''; return; }
  bar.classList.add('on');
  bar.innerHTML = `<span class="fine" style="margin-right:2px">Ta sélection :</span>` + state.characters.map((c, i) => `<span class="selected-pill" data-edit="${c.id}">${avatar(c, '')}<span>${c.name}${i === 0 ? ' <em>· héros</em>' : ''}</span><b role="button" tabindex="0" data-remove="${c.id}" aria-label="Retirer ${c.name}">×</b></span>`).join('');
  $$('[data-edit]', bar).forEach(p => p.addEventListener('click', (ev) => { if (ev.target.closest('[data-remove]')) return; const c = state.characters.find(x => x.id === p.dataset.edit); if (c) openEditor(c, false); }));
  $$('[data-remove]', bar).forEach(b => {
    const rm = (ev) => { ev.stopPropagation(); removeCharacter(b.dataset.remove); };
    b.addEventListener('click', rm); b.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') rm(ev); });
  });
}
function removeCharacter(id) {
  const i = state.characters.findIndex(c => c.id === id); if (i < 0) return;
  state.characters.splice(i, 1); dataChanged(); renderCharacters(); updateNext();
}
function onCharCardClick(id) {
  const idx = selectedIds().indexOf(id);
  if (idx >= 0) { openEditor(state.characters[idx], false); return; }
  if (state.characters.length >= MAX_CAST) { toast(`Maximum ${MAX_CAST} personnages. Retire-en un pour en ajouter un autre.`); return; }
  const base = id.startsWith('custom-') ? state.characters.find(c => c.id === id) : PREDEFINED_CHARACTERS.find(c => c.id === id);
  if (!base) return;
  const obj = cloneCharacter(base);
  state.characters.push(obj); dataChanged(); renderCharacters(); updateNext(); renderCharacters();
  openEditor(obj, false);
}
$$('#char-filters button').forEach(b => b.addEventListener('click', () => { state.charFilter = b.dataset.filter; saveLocal(); renderCharacters(); }));
$('#btn-custom').addEventListener('click', () => {
  if (state.characters.length >= MAX_CAST) { toast(`Maximum ${MAX_CAST} personnages.`); return; }
  let n = 1; while (state.characters.some(c => c.id === `custom-${n}`)) n++;
  const c = makeCustomCharacter(`custom-${n}`, `Mon personnage ${n}`, 'male');
  openEditor(c, true);
});

// ---------- character editor ----------
function selOptions(options, value) { return options.map(o => `<option value="${o.id}" ${o.id === value ? 'selected' : ''}>${o.label}</option>`).join(''); }
function swatchRow(scope, field, colors, current) {
  return `<div class="swatches" data-swatches="${scope}.${field}">${colors.map(c => `<button type="button" class="swatch ${String(c).toLowerCase() === String(current).toLowerCase() ? 'on' : ''}" data-swatch="${scope}" data-field="${field}" data-color="${c}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join('')}</div>`;
}
function buildEditorControls() {
  const g = EDITOR_GROUPS; const c = editor.working; const id = c.identity; const ap = c.appearance;
  const hairLen = id.hairLength || HAIR_STYLES.find(h => h.id === id.hairStyle)?.length || 'short';
  $('#ed-controls').innerHTML = `
    <section class="ed-group"><h4><i></i>Identité · peau, visage, silhouette</h4>
      <div class="ed-field"><label>Peau</label>${swatchRow('identity', 'skin', SKIN_TONES, id.skin)}</div>
      <div class="ed-row" style="margin-top:9px">
        <div class="ed-field"><label for="ed-face">Forme du visage</label><select id="ed-face" data-scope="identity" data-field="faceShape">${selOptions(g.face, id.faceShape)}</select></div>
        <div class="ed-field"><label for="ed-build">Silhouette</label><select id="ed-build" data-scope="identity" data-field="build">${selOptions(g.build, id.build)}</select></div>
        <div class="ed-field"><label for="ed-height">Taille</label><select id="ed-height" data-scope="identity" data-field="height">${selOptions(g.height, id.height)}</select></div>
      </div>
    </section>
    <section class="ed-group"><h4><i></i>Cheveux · couleur, coiffure, longueur, style</h4>
      <div class="ed-row">
        <div class="ed-field"><label for="ed-hair">Coiffure</label><select id="ed-hair" data-scope="identity" data-field="hairStyle">${selOptions(g.hair.style, id.hairStyle)}</select></div>
        <div class="ed-field"><label for="ed-hairlen">Longueur</label><select id="ed-hairlen" data-scope="identity" data-field="hairLength">${selOptions(g.hair.length, hairLen)}</select></div>
      </div>
      <div class="ed-field" style="margin-top:9px"><label>Couleur des cheveux</label>${swatchRow('identity', 'hairColor', HAIR_COLORS, id.hairColor)}</div>
    </section>
    <section class="ed-group"><h4><i></i>Yeux et expression</h4>
      <div class="ed-row">
        <div class="ed-field"><label for="ed-eyeshape">Forme des yeux</label><select id="ed-eyeshape" data-scope="identity" data-field="eyeShape">${selOptions(g.eyes.shape, id.eyeShape)}</select></div>
        <div class="ed-field"><label for="ed-expr">Expression</label><select id="ed-expr" data-scope="identity" data-field="defaultExpression">${selOptions(g.eyes.expression, id.defaultExpression || 'neutral')}</select></div>
      </div>
      <div class="ed-field" style="margin-top:9px"><label>Couleur des yeux</label>${swatchRow('identity', 'eyeColor', EYE_COLORS, id.eyeColor)}</div>
    </section>
    <section class="ed-group"><h4><i></i>Tenue · haut, bas, chaussures, veste, robe</h4>
      <div class="ed-row">
        <div class="ed-field"><label for="ed-top">Haut</label><select id="ed-top" data-scope="appearance" data-field="topStyle">${selOptions(g.top, ap.topStyle)}</select></div>
        <div class="ed-field"><label for="ed-bottom">Bas</label><select id="ed-bottom" data-scope="appearance" data-field="bottomStyle">${selOptions(g.bottom, ap.bottomStyle)}</select></div>
        <div class="ed-field"><label for="ed-shoes">Chaussures</label><select id="ed-shoes" data-scope="appearance" data-field="shoesStyle">${selOptions(g.shoes, ap.shoesStyle)}</select></div>
        <div class="ed-field"><label for="ed-outer">Veste / manteau</label><select id="ed-outer" data-scope="appearance" data-field="outerStyle">${selOptions(g.outer, ap.outerStyle)}</select></div>
      </div>
      <div class="ed-row" style="margin-top:9px">
        <div class="ed-field"><label>Couleur du haut</label>${swatchRow('appearance', 'topColor', COLOR_PALETTE, ap.topColor)}</div>
        <div class="ed-field"><label>Couleur du bas</label>${swatchRow('appearance', 'bottomColor', COLOR_PALETTE, ap.bottomColor)}</div>
        <div class="ed-field"><label>Couleur des chaussures</label>${swatchRow('appearance', 'shoesColor', COLOR_PALETTE, ap.shoesColor)}</div>
        <div class="ed-field"><label>Couleur de la veste</label>${swatchRow('appearance', 'outerColor', COLOR_PALETTE, ap.outerColor)}</div>
        <div class="ed-field full"><label>Couleur de la robe (si bas = Robe)</label>${swatchRow('appearance', 'dressColor', COLOR_PALETTE, ap.dressColor || ap.topColor)}</div>
      </div>
    </section>
    <section class="ed-group"><h4><i></i>Accessoires · lunettes, chapeaux, sacs, bijoux</h4>
      <div class="ed-row">
        <div class="ed-field"><label for="ed-glasses">Lunettes</label><select id="ed-glasses" data-scope="appearance" data-field="glasses">${selOptions(g.glasses, ap.glasses || 'none')}</select></div>
        <div class="ed-field"><label for="ed-headwear">Couvre-chef</label><select id="ed-headwear" data-scope="appearance" data-field="headwear">${selOptions(g.headwear, ap.headwear || 'none')}</select></div>
        <div class="ed-field"><label for="ed-bag">Sac</label><select id="ed-bag" data-scope="appearance" data-field="bag">${selOptions(g.bags, ap.bag || 'none')}</select></div>
        <div class="ed-field"><label for="ed-chain">Chaîne</label><select id="ed-chain" data-scope="appearance" data-field="chain">${selOptions(g.chains, ap.chain || 'none')}</select></div>
      </div>
      <div class="ed-row" style="margin-top:9px">
        <div class="ed-field"><label>Couleur du couvre-chef</label>${swatchRow('appearance', 'headwearColor', COLOR_PALETTE, ap.headwearColor || '#EF4444')}</div>
        <div class="ed-field"><label>Couleur du sac</label>${swatchRow('appearance', 'bagColor', COLOR_PALETTE, ap.bagColor || '#7C3AED')}</div>
      </div>
      <div class="checks" style="margin-top:10px">
        <label class="check"><input type="checkbox" data-scope="appearance" data-field="watch" ${ap.watch ? 'checked' : ''}> Montre</label>
        <label class="check"><input type="checkbox" data-scope="appearance" data-field="earrings" ${ap.earrings ? 'checked' : ''}> Boucles d'oreilles</label>
      </div>
    </section>`;
}
function refreshEditorUI() {
  if (!editor) return;
  const c = editor.working;
  $$('.swatch', $('#ed-controls')).forEach(sw => {
    const val = c[sw.dataset.swatch]?.[sw.dataset.field];
    sw.classList.toggle('on', String(val || '').toLowerCase() === String(sw.dataset.color).toLowerCase());
  });
  $('#ed-name').value = c.name || '';
}
function pushPreview(action) {
  const frame = $('#editor-frame');
  if (!frame || !frame.contentWindow || !editor) return;
  frame.contentWindow.postMessage({ type: action === 'pose' ? 'vc-action' : 'vc-character', character: editor.working, action: action || editor.pose || 'wave' }, '*');
}
function openEditor(character, isNew) {
  editor = { working: cloneCharacter(character), isNew: !!isNew, pose: 'wave' };
  buildEditorControls(); refreshEditorUI();
  const dlg = $('#editor');
  if (!dlg.open) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
  setTimeout(() => pushPreview('wave'), 60);
  setTimeout(() => pushPreview('wave'), 350);
}
function closeEditor() { const dlg = $('#editor'); if (dlg.open) dlg.close(); else dlg.removeAttribute('open'); }
window.addEventListener('message', (ev) => { if (ev.data?.type === 'vc-stage-ready' && editor) pushPreview(editor.pose); });
$('#editor-frame').addEventListener('load', () => { if (editor) setTimeout(() => pushPreview(editor.pose), 120); });
$('#editor').addEventListener('close', () => { editor = null; renderCharacters(); });
$('#ed-close').addEventListener('click', closeEditor);
$$('[data-pose]').forEach(b => b.addEventListener('click', () => { if (!editor) return; editor.pose = b.dataset.pose; pushPreview(editor.pose); }));
$('#ed-controls').addEventListener('change', (ev) => {
  if (!editor) return; const t = ev.target; const scope = t.dataset.scope, field = t.dataset.field;
  if (scope && field) {
    if (t.type === 'checkbox') editor.working[scope][field] = t.checked; else editor.working[scope][field] = t.value;
    if (field === 'hairStyle') { const h = HAIR_STYLES.find(x => x.id === t.value); if (h) { editor.working.identity.hairLength = h.length; const hl = $('#ed-hairlen'); if (hl) hl.value = h.length; } }
    refreshEditorUI(); pushPreview(editor.pose);
  }
});
$('#ed-controls').addEventListener('click', (ev) => {
  const sw = ev.target.closest('.swatch'); if (!sw || !editor) return;
  ev.preventDefault();
  editor.working[sw.dataset.swatch][sw.dataset.field] = sw.dataset.color;
  refreshEditorUI(); pushPreview(editor.pose);
});
$('#ed-name').addEventListener('input', (ev) => { if (editor) { editor.working.name = ev.target.value; } });
$('#ed-validate').addEventListener('click', () => {
  if (!editor) return;
  const w = editor.working; w.name = (w.name || '').trim() || 'Mon personnage';
  w.tagline = w.tagline || 'Personnage personnalisé'; if (w.custom) w.custom = true;
  const i = state.characters.findIndex(c => c.id === w.id);
  if (i >= 0) state.characters[i] = cloneCharacter(w);
  else { if (state.characters.length >= MAX_CAST) { toast(`Maximum ${MAX_CAST} personnages.`); return; } state.characters.push(cloneCharacter(w)); }
  dataChanged(); saveLocal(); renderCharacters(); updateNext(); closeEditor();
  toast(`${w.name} est prêt${state.characters.length ? '· ' + state.characters.length + ' personnage(s) sélectionné(s)' : ''}.`);
});
$('#ed-remove').addEventListener('click', () => {
  if (!editor) return; const id = editor.working.id; const wasNew = !state.characters.some(c => c.id === id);
  if (!wasNew) state.characters = state.characters.filter(c => c.id !== id);
  if (!wasNew) dataChanged();
  closeEditor(); updateNext(); toast(wasNew ? 'Personnage non ajouté.' : 'Personnage retiré de la sélection.');
});

// ---------- STEP 3 : city ----------
function renderCities() {
  const grid = $('#city-grid'); if (!grid) return;
  grid.innerHTML = CITIES.map(c => `<button type="button" class="city-card ${state.city === c.id ? 'sel' : ''}" data-city="${c.id}" aria-pressed="${state.city === c.id}">
    <span class="imgwrap"><img src="/assets/cities/${c.id}.jpg" width="720" height="480" alt="${c.name} en 3D : ${c.tagline}" loading="lazy"><span class="selmark">${state.city === c.id ? '✓ Sélectionnée' : 'Choisir'}</span></span>
    <span class="body"><h3>${c.name}<small>${c.country}</small></h3><span class="tagline">${c.tagline}</span><p>${c.description}</p></span>
  </button>`).join('');
  $$('.city-card', grid).forEach(b => b.addEventListener('click', () => {
    state.city = b.dataset.city; dataChanged(); renderCities(); renderAnalysisContext(); renderGenSummary(); updateNext();
  }));
}

// ---------- STEP 4 : analysis ----------
function renderAnalysisContext() {
  const el = $('#analyze-context'); if (!el) return;
  const chips = [];
  chips.push(`<span class="ctx-chip"><b>Histoire</b> ${(state.story || '').trim().length} signes</span>`);
  for (const c of state.characters) chips.push(`<span class="ctx-chip">${avatar(c, '')} <b>${c.name}</b></span>`);
  if (state.city) chips.push(`<span class="ctx-chip"><b>Ville</b> ${CITIES_BY_ID[state.city]?.name || state.city}</span>`);
  el.innerHTML = chips.join('');
}
function renderAnalysis() {
  renderAnalysisContext();
  const btn = $('#btn-analyze'); const loading = $('#analyze-loading'); const err = $('#analyze-error'); const result = $('#analysis-result');
  const a = state.analysis;
  if (!a || state.stale) {
    result.hidden = true; result.innerHTML = '';
    btn.disabled = !(storyValid() && castValid() && cityValid());
    btn.textContent = state.stale && a ? 'Relancer l’analyse' : 'Analyser mon histoire';
    err.hidden = true; loading.hidden = true;
    if (state.stale && a) { err.hidden = false; err.textContent = 'L’histoire, les personnages ou la ville ont changé depuis la dernière analyse. Relance l’analyse pour mettre à jour les scènes.'; }
    return;
  }
  err.hidden = true; loading.hidden = true; btn.disabled = false; btn.textContent = 'Relancer l’analyse';
  result.hidden = false;
  const castMap = Object.fromEntries(state.characters.map(c => [c.id, c]));
  const relations = (a.relations || []).map(r => `${castMap[r.from]?.name || r.from} & ${castMap[r.to]?.name || r.to} : ${r.label}`).join(' · ');
  const isLlm = a.mode === 'llm';
  const castHtml = state.characters.map(c => {
    const ac = a.characters?.find(x => x.id === c.id) || {};
    const init = ac.initialAppearance || 'Apparence personnalisée'; const fin = ac.finalAppearance || 'Apparence personnalisée';
    return `<div class="an-char">${avatar(c, '')}<div class="who"><b>${c.name}</b><small>${ac.role || 'Personnage'}${c === state.characters[0] ? ' · héros' : ''}</small></div><div class="evo">${ac.initialWealth || ac.finalWealth ? `Début : <b>${init}</b><br>Fin : <b>${fin}</b>` : 'Apparence personnalisée'}</div></div>`;
  }).join('');
  const scenesHtml = a.scenes.map((sc, i) => {
    const ids = (sc.characters || []).map(x => x.id);
    const wealth = Object.values(sc.variants || {}).find(v => v?.wealth)?.wealth || sc.characters?.[0]?.variant?.wealth;
    const chg = (sc.appearanceChanges || []).map(x => x.description).filter(Boolean);
    return `<li class="sb-card">
      <span class="sb-num">${String(sc.number || i + 1).padStart(2, '0')}</span>
      <div class="sb-main">
        <h4>${sc.title || `Scène ${i + 1}`}</h4>
        <div class="sb-tags">
          <span>${LOC_LABELS[sc.locationType] || sc.locationType}</span>
          <span>${TIME_LABELS[sc.timeOfDay] || sc.timeOfDay}</span>
          <span>${CAM_LABELS[sc.camera] || sc.camera}</span>
          <span>${sc.duration} s</span>
          <span>${ACTION_LABELS[sc.action] || sc.action}</span>
          <span>${EMOTION_LABELS[sc.emotion] || sc.emotion}</span>
          ${wealth ? `<span class="${wealth === 'rich' ? 'rich' : ''}">${wealth === 'rich' ? 'Apparence riche / élégante' : 'Apparence modeste'}</span>` : ''}
          ${chg.length ? `<span class="chg">Changement d’apparence</span>` : ''}
        </div>
        ${(sc.lines && sc.lines.length ? sc.lines : [{ speakerName: 'Narrateur', text: sc.narration }]).map(l => `<p class="sb-line sb-dialogue"><b>${escapeHtml(l.speakerName || (l.narrator ? 'Narrateur' : 'Personnage'))} :</b> « ${escapeHtml(l.text || '')} »</p>`).join('')}
        ${(sc.shots && sc.shots.length > 1) ? `<p class="sb-line sb-shots"><b>Plans (${sc.shots.length}) :</b> ${sc.shots.map(s => `${CAM_LABELS[s.camera] || s.camera} ${Number(s.start).toFixed(1)}–${Number(s.end).toFixed(1)} s`).join(' · ')}</p>` : ''}
        ${(sc.crowd && sc.crowd.count > 0) ? `<p class="sb-line sb-crowd"><b>Arrière-plan :</b> ${sc.crowd.count} figurant(s) animent le décor</p>` : ''}
        ${chg.length ? `<p class="sb-line"><b>Évolution :</b> ${chg.join(' ')}</p>` : ''}
        <div class="sb-cast">${ids.map(id => { const c = castMap[id]; return c ? avatar(c, '') : ''; }).join('')}<small>${ids.map(id => castMap[id]?.name || id).join(' & ')}</small></div>
      </div>
    </li>`;
  }).join('');
  result.innerHTML = `<div class="analysis-head">
      <div class="analysis-title"><div><p class="eyebrow">Découpage avant génération</p><h2>${a.title || state.title || 'Ton histoire'}</h2></div><span class="mode-badge ${isLlm ? 'llm' : ''}"><i></i>${state.modeLabel || (isLlm ? 'IA connectée' : 'Analyse locale')}</span></div>
      <div class="hook-box"><small>Accroche des premières secondes</small>${a.hook || ''}</div>
      <div class="analysis-cast">${castHtml}</div>
      ${relations ? `<p class="fine"><b style="color:var(--mute)">Relations :</b> ${relations}</p>` : ''}
      ${(() => { const v = a.meta?.voices; const configured = !!status?.tts?.configured; const names = v ? state.characters.map(c => `${c.name} : ${v.byCharacter?.[c.id] ? 'voix « ' + v.byCharacter[c.id] + ' »' : 'voix dédiée'}`).concat([`Narrateur : voix « ${v.narrator} »`]).join(' · ') : ''; return `<p class="fine"><b style="color:var(--mute)">Voix par personnage :</b> ${configured ? names : 'une voix distincte est attribuée à chaque personnage ; activez la voix IA en ajoutant une clé TTS sur le serveur (' + (v ? names : 'attribution prête') + ')'}</p>`; })()}
      <p class="fine">${isLlm ? 'Analyse produite par le modèle IA configuré sur le serveur.' : 'Analyse produite localement par les règles de langue française : aucune clé IA n’est configurée, aucun modèle n’a été appelé.'} ${scenesCountLabel(a.scenes)}</p>
    </div>
    <ol class="scene-breakdown">${scenesHtml}</ol>
    <div class="analysis-actions"><button type="button" class="pill sm" data-edit-story>Modifier l’histoire</button><button type="button" class="pill sm" data-edit-cast>Modifier les personnages</button><button type="button" class="pill sm" data-edit-city>Modifier la ville</button></div>`;
  $$('[data-edit-story]', result).forEach(b => b.addEventListener('click', () => goStep(0)));
  $$('[data-edit-cast]', result).forEach(b => b.addEventListener('click', () => goStep(1)));
  $$('[data-edit-city]', result).forEach(b => b.addEventListener('click', () => goStep(2)));
  updateNext();
}
function scenesCountLabel(scenes) { return `${scenes.length} scène${scenes.length > 1 ? 's' : ''} · ${sumDur(scenes).toFixed(1)} s · ${scenes.map(s => s.duration + ' s').join(' + ')}`; }
$('#btn-analyze').addEventListener('click', runAnalysis);
async function runAnalysis() {
  if (!storyValid()) { toast('Écris d’abord ton histoire (20 signes minimum).', true); return; }
  if (!castValid()) { toast('Choisis au moins un personnage.', true); return; }
  if (!cityValid()) { toast('Choisis une ville.', true); return; }
  const btn = $('#btn-analyze'); const loading = $('#analyze-loading'); const err = $('#analyze-error'); const text = $('#analyze-loading-text');
  btn.disabled = true; err.hidden = true; loading.hidden = false; text.textContent = state.analysis ? 'Nouvelle lecture du récit et mise à jour des scènes…' : 'Lecture du récit et découpage en scènes…';
  try {
    await ensureDraft();
    text.textContent = 'Identification des personnages, émotions, lieux et changements d’apparence…';
    const res = await api(`/api/creations/${state.id}/analyze`, { method: 'POST', body: JSON.stringify({ story: state.story, characters: state.characters, city: state.city }) });
    state.analysis = res.analysis; state.modeLabel = res.modeLabel; state.engine = res.engine; state.stale = false;
    state.title = res.analysis.title; state.duration = sumDur(res.analysis.scenes);
    state.videoUrl = null; state.probe = null; state.audio = null; state.job = null; state.lastEdit = null; state.editFeedback = null;
    saveLocal(); loading.hidden = true; renderAnalysis(); renderGenSummary(); renderStepper(); updateNext();
    toast(`Analyse terminée : ${res.analysis.scenes.length} scènes prêtes à vérifier.`);
  } catch (e) {
    loading.hidden = true; btn.disabled = false; err.hidden = false; err.textContent = e.message || 'L’analyse a échoué.'; toast('L’analyse a échoué : ' + (e.message || ''), true);
  }
}

// ---------- STEP 5 : generation ----------
function renderGenSummary() {
  const el = $('#gen-summary'); if (!el) return;
  const a = state.analysis; const city = state.city ? CITIES_BY_ID[state.city] : null;
  const dur = a ? sumDur(a.scenes) : 0;
  const dims = { '9:16': { 480: '480 × 854', 720: '720 × 1280', 1080: '1080 × 1920' }, '16:9': { 480: '854 × 480', 720: '1280 × 720', 1080: '1920 × 1080' }, '1:1': { 480: '480 × 480', 720: '720 × 720', 1080: '1080 × 1080' } }[state.format][state.quality];
  const voiceLabel = status?.tts?.configured ? `Voix off active (${status.tts.provider})` : 'Voix off non configurée (musique et bruitages seuls)';
  el.innerHTML = `<h3>Récapitulatif</h3>
    <div class="sum-row"><span>Histoire</span><b>${state.title || a?.title || '—'}</b></div>
    <div class="sum-row"><span>Ville</span><b>${city ? city.name : '—'}</b></div>
    <div class="sum-row"><span>Format</span><b>${state.format} · ${dims}</b></div>
    <div class="sum-row"><span>Qualité</span><b>${state.quality}p</b></div>
    <div class="sum-row"><span>Scènes</span><b>${a ? a.scenes.length : 0} scènes · ${dur.toFixed(1)} s</b></div>
    <div class="sum-row"><span>Analyse</span><b>${state.modeLabel || (a?.mode === 'llm' ? 'IA connectée' : 'Analyse locale')}</b></div>
    <div class="sum-row"><span>Audio</span><b>Musique + bruitages + sous-titres incrustés<br>${voiceLabel}</b></div>
    <div class="sum-cast">${state.characters.map(c => avatar(c, '')).join('')}</div>
    ${!status?.llm?.configured ? `<p class="fine" style="margin-top:10px">Analyse locale active : aucune clé IA n’est configurée sur ce serveur. Tout le rendu 3D, l’audio et l’encodage fonctionnent sans clé.</p>` : ''}`;
}
function renderGenLaunchNote() {
  const note = $('#gen-launch-note'); if (!note) return;
  const llm = status?.llm?.configured ? 'IA connectée' : 'analyse locale';
  const tts = status?.tts?.configured ? 'voix off active' : 'voix off non configurée (musique et bruitages seuls)';
  note.textContent = `Le rendu démarre sur le serveur : ${llm} · ${tts}. Chaque image est rendue en 3D puis encodée en MP4.`;
}
$$('.format-card').forEach(b => b.addEventListener('click', () => {
  if (jobActive()) { toast('Un rendu est en cours.'); return; }
  state.format = b.dataset.format; $$('.format-card').forEach(x => x.classList.toggle('on', x === b)); dirty.options = true; saveLocal(); renderGenSummary(); scheduleSync();
}));
$$('#quality-list input').forEach(r => r.addEventListener('change', () => {
  if (jobActive()) return;
  state.quality = Number(r.value); dirty.options = true; saveLocal(); renderGenSummary(); scheduleSync();
}));
function syncFormatUI() { $$('.format-card').forEach(x => x.classList.toggle('on', x.dataset.format === state.format)); $$('#quality-list input').forEach(r => { r.checked = Number(r.value) === Number(state.quality); }); }
$('#btn-generate').addEventListener('click', startGeneration);
async function startGeneration() {
  if (jobActive()) return;
  if (!analysisReady()) { toast('Analyse d’abord ton histoire.', true); return; }
  const btn = $('#btn-generate');
  btn.disabled = true; btn.textContent = 'Démarrage du rendu…';
  $('#gen-progress').hidden = false; $('#gen-progress').innerHTML = '<div class="prog-head"><b>Mise en file du rendu…</b><span></span></div><div class="prog-bar"><i></i></div>';
  try {
    await ensureDraft();
    const res = await api(`/api/creations/${state.id}/generate`, { method: 'POST', body: JSON.stringify({ format: state.format, quality: state.quality }) });
    state.job = res.job; state.videoUrl = null; state.editFeedback = null; jobHandledKey = ''; saveLocal();
    renderProgress(); attachJobStream(res.job);
  } catch (e) {
    btn.disabled = false; btn.innerHTML = 'Générer ma vidéo'; $('#gen-progress').hidden = true; toast(e.message || 'Impossible de démarrer le rendu.', true);
  }
}

// ---------- job progress (SSE + polling fallback) ----------
function stepIcon(status) { return status === 'done' ? '✓' : status === 'error' ? '!' : status === 'running' ? '' : ''; }
function renderJobInto(el, job, context) {
  if (!el) return;
  if (!job) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const steps = job.steps || [];
  const overall = Math.round(steps.reduce((a, s) => a + (s.status === 'done' ? 100 : s.status === 'running' ? (s.progress || 0) : 0), 0) / Math.max(1, steps.length));
  const running = steps.find(s => s.status === 'running');
  const isEdit = job.reason === 'edit' || context === 'edit';
  const title = job.status === 'done' ? (isEdit ? 'Nouvelle version prête' : 'Vidéo prête') : job.status === 'error' ? 'Le rendu a échoué' : job.status === 'queued' ? 'Rendu en file d’attente' : isEdit ? 'Modification en cours' : 'Rendu en cours';
  const pctText = job.status === 'done' ? '100 %' : job.status === 'error' ? '—' : `${overall} %`;
  const current = job.status === 'queued' ? 'Un autre rendu est en cours sur le serveur. Ton rendu démarre dès qu’une place se libère.' : job.status === 'error' ? (job.error || 'Erreur inconnue') : job.status === 'done' ? (isEdit ? 'Les scènes ciblées ont été régénérées et la vidéo réassemblée.' : 'Fichier MP4 vérifié avec ffprobe. Tu peux passer à l’aperçu.') : running ? `${running.label} — ${running.detail || 'en cours…'}` : 'Préparation…';
  el.innerHTML = `<div class="prog-head"><b>${title}</b><span>${pctText}${job.version && job.status !== 'done' && job.status !== 'error' ? ` · prochaine version v${(job.version || 0) + 1}` : job.status === 'done' && job.version ? ` · version v${(job.version || 0) + 1}` : ''}</span></div>
    <div class="prog-bar"><i style="width:${job.status === 'done' ? 100 : overall}%"></i></div>
    <div class="prog-current">${escapeHtml(current)}</div>
    ${job.status === 'queued' ? '<div class="prog-queue">File d’attente : le serveur rend une vidéo à la fois pour rester stable.</div>' : ''}
    <ol class="prog-steps">${steps.map((s, i) => `<li class="pstep ${s.status}"><span class="st">${s.status === 'running' ? '' : s.status === 'done' ? '✓' : s.status === 'error' ? '!' : i + 1}</span><span class="lbl"><b>${i + 1}. ${s.label}</b>${s.detail ? `<small>${escapeHtml(s.detail)}</small>` : ''}</span><span class="val">${s.status === 'done' ? 'Terminé' : s.status === 'running' ? `${s.progress || 0} %` : s.status === 'error' ? 'Erreur' : 'En attente'}</span></li>`).join('')}</ol>
    ${job.status === 'error' ? `<div class="error-box" style="margin-top:12px">${escapeHtml(job.error || 'Le rendu a échoué.')}</div>` : ''}
    <p class="prog-note">Chaque étape avance uniquement quand le travail réel correspondant est terminé (analyse, personnages, décors, images 3D, encodage ffmpeg, vérification ffprobe). Une vidéo n’est jamais annoncée prête sans fichier MP4 lisible.</p>`;
}
function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function renderProgress() {
  const job = state.job;
  renderJobInto($('#gen-progress'), state.step === 4 ? job : null, 'gen');
  renderJobInto($('#edit-progress'), state.step === 5 && job?.reason === 'edit' ? job : null, 'edit');
  const btn = $('#btn-generate');
  if (btn) {
    if (jobActive()) { btn.disabled = true; btn.textContent = 'Rendu en cours…'; }
    else if (job && job.status === 'error') { btn.disabled = false; btn.innerHTML = 'Relancer la génération'; }
    else { btn.disabled = false; btn.innerHTML = 'Générer ma vidéo <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'; }
  }
  const eb = $('#btn-edit'); if (eb) { eb.disabled = jobActive(); eb.textContent = jobActive() && job?.reason === 'edit' ? 'Modification en cours…' : 'Appliquer la modification'; }
}
function stopJobStream() {
  if (eventSource) { try { eventSource.close(); } catch (e) {} eventSource = null; }
  if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
}
function attachJobStream(job) {
  stopJobStream();
  if (!state.id) return;
  state.job = job; renderProgress();
  const handle = (j) => handleJobUpdate(j).catch(e => console.warn('job update', e));
  let pollCount = 0;
  try {
    eventSource = new EventSource(`/api/creations/${state.id}/events`);
    eventSource.onmessage = (ev) => { try { handle(JSON.parse(ev.data)); } catch (e) {} };
    eventSource.onerror = () => { /* polling fallback below keeps the UI accurate */ };
  } catch (e) { eventSource = null; }
  pollTimer = setInterval(async () => {
    pollCount++;
    try { const { job: j } = await api(`/api/creations/${state.id}/job`); if (j) await handle(j); } catch (e) { if (pollCount > 60) stopJobStream(); }
  }, 1500);
}
async function handleJobUpdate(job) {
  if (!job || !state.job) { state.job = job; }
  if (job.id !== state.id) return;
  // never downgrade a handled done/error state because of a late poll
  if (state.job?.status === 'done' && state.job?.finishedAt && job.status !== 'done' && !job.finishedAt) return;
  state.job = { ...state.job, ...job }; renderProgress(); saveLocal();
  if (job.status === 'done') {
    const key = `${job.id}:v${job.version}:${job.finishedAt || ''}`;
    if (jobHandledKey === key) return; jobHandledKey = key;
    await finishJob(job);
  } else if (job.status === 'error') {
    const key = `${job.id}:err:${job.finishedAt || ''}`; if (jobHandledKey === key) return; jobHandledKey = key;
    stopJobStream(); renderProgress(); toast('Le rendu a échoué : ' + (job.error || 'erreur inconnue'), true);
  }
}
async function finishJob(job) {
  stopJobStream();
  const wasEdit = job.reason === 'edit' || (state.job && state.job.reason === 'edit');
  let creation = null;
  try { const full = await api(`/api/creations/${state.id}`); creation = full.creation; if (full.kling) state.kling = full.kling; if (full.credits) state.credits = full.credits; } catch (e) {}
  if (creation) {
    if (creation.analysis) { state.analysis = creation.analysis; state.modeLabel = creation.analysis.mode === 'llm' ? `IA connectée (${creation.analysis.engine?.model || 'modèle configuré'})` : creation.analysis.mode === 'local-fallback' ? 'Analyse locale (IA configurée indisponible)' : 'Analyse locale (aucune clé IA configurée)'; }
    state.story = creation.story || state.story; state.characters = creation.characters?.length ? creation.characters : state.characters; state.city = creation.city || state.city;
    state.videoUrl = creation.videoUrl || state.videoUrl; state.posterUrl = creation.posterUrl || state.posterUrl; state.version = creation.version || state.version;
    state.audio = creation.audio || state.audio; state.probe = creation.probe || state.probe; state.title = creation.title || state.title; state.duration = creation.duration || state.duration; state.lastEdit = creation.lastEdit || state.lastEdit;
    if (wasEdit) state.editFeedback = { ok: true, text: state.editFeedback?.text || (creation.lastEdit?.interpretation || ''), scenes: state.editFeedback?.scenes || [] };
    else state.editFeedback = null;
  }
  state.stale = false; state.job = { ...state.job, ...job, status: 'done' }; saveLocal();
  if (wasEdit) {
    renderProgress(); renderPreview(); renderStepMetaOnly();
    toast(`Nouvelle version prête (v${state.version}) : seules les scènes ciblées ont été régénérées.`);
  } else {
    state.step = 5; saveLocal(); renderStep(); window.scrollTo({ top: 0, behavior: 'smooth' });
    toast(`Vidéo prête (v${state.version}) : ${state.probe?.width || ''}×${state.probe?.height || ''}, ${Number(state.duration || 0).toFixed(1)} s.`);
  }
}
function renderStepMetaOnly() { /* refresh scene list and meta without reloading video */ renderSceneList(); renderVideoMeta(); }

// ---------- STEP 6 : preview & edit ----------
const EDIT_SUGGESTIONS = [
  'Change la tenue du personnage principal dans la troisième scène.',
  'Ajoute une maison plus grande.',
  'Fais en sorte que le personnage ait l’air plus heureux à la fin.',
  'Remplace le décor de la dernière scène par un appartement luxueux.'
];
function sceneStarts() { const out = []; let t = 0; for (const s of state.analysis?.scenes || []) { out.push(t); t += Number(s.duration) || 0; } return out; }
function renderPreview() {
  if (!state.videoUrl) {
    $('#player-frame').innerHTML = `<div class="gal-empty" style="border:0;margin:0;padding:30px"><b>Aucune vidéo pour le moment.</b><br>Lance la génération pour voir ton aperçu ici.</div>`;
    $('#video-meta').innerHTML = ''; $('#audio-note').innerHTML = ''; $('#scene-list').innerHTML = '<li class="fine">Aucune scène.</li>'; $('#edit-chips').innerHTML = '';
    $('#edit-progress').hidden = true; $('#edit-feedback').hidden = true; $('#edit-error').hidden = true;
    return;
  }
  const frame = $('#player-frame');
  if (!$('video', frame)) frame.innerHTML = '<video id="final-video" controls playsinline preload="metadata"></video>';
  const v = $('#final-video');
  const src = state.videoUrl.includes('?') ? state.videoUrl : `${state.videoUrl}?v=${state.version}`;
  if (v.dataset.src !== src) { v.dataset.src = src; v.src = src; v.poster = state.posterUrl || `/storage/creations/${state.id}/poster.jpg?v=${state.version}`; v.load(); }
  renderVideoMeta(); renderAudioNote(); renderSceneList(); renderEditChips(); renderEditFeedback();
  $('#btn-download').href = src; $('#btn-download').setAttribute('download', `viral-city-${state.id}-v${state.version}.mp4`);
  const eb = $('#btn-edit'); eb.disabled = jobActive();
  if (!v.dataset.bound) {
    v.dataset.bound = '1';
    v.addEventListener('timeupdate', () => {
      const starts = sceneStarts(); const t = v.currentTime; let idx = 0;
      for (let i = 0; i < starts.length; i++) if (t >= starts[i] - 0.02) idx = i;
      $$('#scene-list .scene-item').forEach((el, i) => el.classList.toggle('on', i === idx));
    });
    v.addEventListener('error', () => toast('Impossible de lire la vidéo. Vérifie que le fichier est bien généré.', true));
  }
}
function renderVideoMeta() {
  const el = $('#video-meta'); if (!el) return;
  const p = state.probe; const probeW = p?.width || (state.analysis && state.format ? ({ '9:16': { 480: 480, 720: 720, 1080: 1080 }, '16:9': { 480: 854, 720: 1280, 1080: 1920 }, '1:1': { 480: 480, 720: 720, 1080: 1080 } }[state.format]?.[Number(state.quality)] || 0) : 0);
  const w = p?.width || probeW; const h = p?.height || (state.format === '16:9' ? { 480: 480, 720: 720, 1080: 1080 }[Number(state.quality)] : Math.round((probeW || 0) * (state.format === '9:16' ? 16 / 9 : 1)));
  const chips = [`Format ${state.format}`, w && h ? `${w} × ${h}` : '', `${Number(state.duration || sumDur(state.analysis?.scenes)).toFixed(1)} s`, `Version v${state.version || 1}`, p ? `${p.videoCodec?.toUpperCase() || 'H.264'} + ${p.audioCodec ? p.audioCodec.toUpperCase() : 'sans audio'}` : '', analysisReady() ? (state.analysis.mode === 'llm' ? 'Analyse IA' : 'Analyse locale') : ''];
  if (state.lastEdit?.affectedScenes?.length) chips.push(`Dernière modification : scène${state.lastEdit.affectedScenes.length > 1 ? 's' : ''} ${state.lastEdit.affectedScenes.map(i => i + 1).join(', ')}`);
  el.innerHTML = chips.filter(Boolean).map((c, i) => `<span class="${i < 4 ? 'ok' : ''}">${escapeHtml(c)}</span>`).join('');
}
function renderAudioNote() {
  const el = $('#audio-note'); if (!el) return;
  const a = state.audio; const voice = !!a?.voice;
  const llm = state.analysis?.mode === 'llm' ? 'IA connectée' : 'analyse locale';
  el.innerHTML = `<b>Audio et accessibilité :</b> musique et bruitages générés localement, sous-titres mot par mot incrustés dans l’image (fichier <a href="/storage/creations/${state.id}/subtitles.vtt" target="_blank" rel="noopener" style="color:var(--lime)">.vtt</a> disponible). ${voice ? `<b>Voix off active</b> (${escapeHtml(a.voiceProvider || 'TTS')}).` : `<b>Voix off non configurée</b> : cette vidéo contient la musique, les bruitages et les sous-titres, sans voix. Pour l’activer, configure une clé TTS sur le serveur (OPENAI_API_KEY avec TTS_PROVIDER=openai, ou ELEVENLABS_API_KEY).`} Analyse : ${llm}.`;
}
function renderSceneList() {
  const el = $('#scene-list'); if (!el) return;
  const scenes = state.analysis?.scenes || []; const starts = sceneStarts();
  $('#scenes-count').textContent = scenes.length ? `${scenes.length} scènes · ${Number(state.duration || sumDur(scenes)).toFixed(1)} s` : '';
  el.innerHTML = scenes.map((sc, i) => `<li><button type="button" class="scene-item" data-scene="${i}">
    <span class="thumb"><img src="/storage/creations/${state.id}/scenes/scene-${String(i + 1).padStart(2, '0')}.jpg?v=${state.version}" alt="" loading="lazy" onerror="this.style.display='none'"></span>
    <span class="txt"><b>${String(i + 1).padStart(2, '0')} · ${escapeHtml(sc.title || 'Scène')}</b><small>${LOC_LABELS[sc.locationType] || sc.locationType} · ${Number(sc.duration).toFixed(1)} s · ${CAM_LABELS[sc.camera] || sc.camera}</small></span>
    <span class="go">▶</span>
  </button></li>`).join('');
  $$('.scene-item', el).forEach(btn => btn.addEventListener('click', () => {
    const i = Number(btn.dataset.scene); const v = $('#final-video'); if (!v) return;
    v.currentTime = Math.min(starts[i] + 0.05, Math.max(0, v.duration || 9999));
    v.play().catch(() => {});
    $$('.scene-item', el).forEach((x, xi) => x.classList.toggle('on', xi === i));
  }));
}
function renderEditChips() {
  const el = $('#edit-chips'); if (!el) return;
  el.innerHTML = EDIT_SUGGESTIONS.map(s => `<button type="button" class="edit-chip" data-suggestion="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join('');
  $$('.edit-chip', el).forEach(b => b.addEventListener('click', () => { const ta = $('#edit-input'); ta.value = b.dataset.suggestion; state.editText = ta.value; saveLocal(); ta.focus(); }));
  const ta = $('#edit-input'); if (ta && document.activeElement !== ta && ta.value !== (state.editText || '')) ta.value = state.editText || '';
}
function renderEditFeedback() {
  const el = $('#edit-feedback'); if (!el) return;
  const fb = state.editFeedback;
  if (!fb) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const sceneTxt = (fb.scenes || []).length ? (fb.scenes.length > 1 ? 'Scènes ciblées' : 'Scène ciblée') + ' : ' + fb.scenes.map(i => i + 1).join(', ') : '';
  el.innerHTML = `${fb.ok ? '<b>Nouvelle version prête.</b> ' : '<b>Modification comprise.</b> '}${escapeHtml(fb.text || '')}<small>${sceneTxt ? sceneTxt + ' · ' : ''}${fb.planLabel || ''}${fb.ok ? ' Les autres scènes et les personnages sont conservés.' : ' Seules les scènes ciblées seront régénérées ; les autres sont conservées telles quelles.'}</small>`;
}
$('#edit-input').addEventListener('input', (ev) => { state.editText = ev.target.value; saveLocal(); });
$('#btn-edit').addEventListener('click', applyEdit);
async function applyEdit() {
  if (jobActive()) { toast('Un rendu est déjà en cours.'); return; }
  const req = ($('#edit-input').value || '').trim();
  if (req.length < 5) { toast('Décris la modification en quelques mots.', true); return; }
  const errEl = $('#edit-error'); errEl.hidden = true;
  const btn = $('#btn-edit'); btn.disabled = true; btn.textContent = 'Analyse de la demande…';
  state.editText = req; state.editFeedback = null; saveLocal(); renderEditFeedback();
  try {
    const res = await api(`/api/creations/${state.id}/edit`, { method: 'POST', body: JSON.stringify({ request: req }) });
    state.lastEdit = res.creation.lastEdit || state.lastEdit;
    state.editFeedback = { ok: false, text: res.plan.interpretation, scenes: res.plan.affectedScenes || [], planLabel: res.plan.planner === 'llm' ? 'Planifié par IA' : 'Planifié en local (règles)' };
    state.job = res.job; jobHandledKey = ''; saveLocal(); renderEditFeedback(); renderProgress(); attachJobStream(res.job);
    toast(`Demande comprise : ${res.plan.affectedScenes.length} scène${res.plan.affectedScenes.length > 1 ? 's' : ''} ciblée${res.plan.affectedScenes.length > 1 ? 's' : ''}.`);
  } catch (e) {
    errEl.hidden = false; errEl.textContent = e.message || 'La modification n’a pas pu être appliquée.'; btn.disabled = false; btn.textContent = 'Appliquer la modification';
  }
}
$('#btn-restart-video')?.addEventListener('click', () => { const v = $('#final-video'); if (v) { v.currentTime = 0; v.play().catch(() => {}); } });

// ---------- Kling AI (API officielle, suivi asynchrone) ----------
function updateKlingChip() {
  const el = $('#chip-kling'); if (!el) return;
  const k = klingStatus; const cr = state.credits || k?.credits;
  if (!k) { el.textContent = 'Kling indisponible'; return; }
  el.textContent = k.configured ? `Kling · ${cr ? cr.remaining : '?'} crédit${(cr?.remaining ?? 0) > 1 ? 's' : ''}` : 'Kling · démo (3D local)';
  el.classList.toggle('on', !!k.configured);
  el.classList.toggle('warn', !k.configured);
  el.title = k.message || '';
}
async function loadKlingStatus() {
  try { klingStatus = await api('/api/kling/status'); state.credits = klingStatus.credits; }
  catch (e) { klingStatus = null; }
  updateKlingChip(); renderKling();
}
function stopKlingPoll() { if (klingPollTimer) { clearInterval(klingPollTimer); klingPollTimer = null; } }
function ensureKlingPoll() {
  if (klingPollTimer) return;
  klingPollTimer = setInterval(() => { syncKling(true).catch(() => {}); }, 5000);
}
async function syncKling(silent = false) {
  if (!state.id) return;
  const res = await api(`/api/creations/${state.id}/kling/sync`, { method: 'POST' });
  state.kling = res.kling; state.credits = res.credits; updateKlingChip();
  if (state.step === 5) renderKling();
  if (!silent) toast('État des tâches Kling mis à jour.');
}
function renderKling() {
  const ui = $('#kling-ui'); if (!ui) return;
  const scenes = state.analysis?.scenes || [];
  const k = klingStatus; const credits = state.credits || k?.credits;
  const credEl = $('#kling-credits');
  if (credEl) credEl.textContent = credits ? `${credits.remaining} crédit(s) disponible(s) · 1 crédit = 1 clip de 5 s` : '';
  updateKlingChip();
  if (!scenes.length) { ui.innerHTML = '<p class="kling-note">Analyse ton histoire pour afficher les scènes à générer avec Kling.</p>'; stopKlingPoll(); return; }
  const tasks = state.kling?.tasks || [];
  const active = tasks.some(t => ['submitted', 'processing'].includes(t.status));
  const ready = tasks.filter(t => t.status === 'ready').length;
  let html = '';
  if (!k) html += '<div class="kling-demo">Serveur injoignable : impossible de lire l’état de Kling AI.</div>';
  else if (!k.configured) html += '<div class="kling-demo"><b>Mode démonstration.</b> Aucune clé Kling AI n’est configurée sur le serveur. Les boutons Kling sont désactivés : aucune vidéo Kling n’est simulée. Le moteur 3D local ci-contre crée une vraie vidéo, gratuitement.</div>';
  else html += `<div class="kling-ready-note"><b>${escapeHtml(k.label || 'Kling AI connecté')}.</b> ${active ? 'Génération en cours : le suivi se met à jour tout seul.' : 'Prêt à générer.'} ${credits ? `Crédits : ${credits.remaining}/${credits.allowance}.` : ''}</div>`;
  if (credits && credits.remaining === 0 && k?.configured) html += '<div class="kling-demo">Aucun crédit disponible : augmente KLING_CREDITS sur le serveur ou attends la fin des tâches en cours.</div>';
  const canGen = !!(k && k.configured && credits && credits.remaining > 0);
  scenes.forEach((sc, i) => {
    const t = tasks.filter(x => x.sceneIndex === i).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
    const st = t ? t.status : 'idle';
    const busy = st === 'submitted' || st === 'processing';
    const label = { idle: 'Non généré', submitted: 'Envoyé à Kling', processing: 'En cours', ready: 'Prêt', error: 'Échec' }[st];
    const btnLabel = st === 'ready' ? 'Régénérer avec Kling (1 crédit)' : busy ? 'En cours…' : 'Générer avec Kling (1 crédit)';
    html += `<div class="kling-scene" data-kling-scene="${i}">
      <div class="kling-scene-top"><b>Scène ${i + 1} · ${escapeHtml(sc.title || 'Scène')}</b><span class="kling-state ${st}">${label}</span></div>
      ${t?.error ? `<p class="kling-note">${escapeHtml(t.error)}</p>` : ''}
      ${t?.videoUrl ? `<video class="kling-clip" controls playsinline preload="metadata" src="${t.videoUrl}"></video>` : ''}
      <div class="kling-btn-row"><button type="button" class="pill sm ${st === 'ready' ? '' : 'lime'}" data-kling-gen="${i}" ${canGen && !busy ? '' : 'disabled'}>${btnLabel}</button><span class="kling-note">Scène scénarisée : ${Number(sc.duration || 0).toFixed(1)} s · clip Kling : 5 s</span></div>
    </div>`;
  });
  html += `<div class="kling-btn-row"><button type="button" class="pill sm" data-kling-sync ${tasks.length ? '' : 'disabled'}>Actualiser les tâches</button><button type="button" class="pill sm lime" data-kling-assemble ${ready && !active ? '' : 'disabled'}>Assembler la vidéo Kling${ready ? ` (${ready} plan${ready > 1 ? 's' : ''})` : ''}</button></div>`;
  ui.innerHTML = html;
  $$('[data-kling-gen]', ui).forEach(b => b.addEventListener('click', () => genKlingScene(Number(b.dataset.klingGen), b)));
  $('[data-kling-sync]', ui)?.addEventListener('click', async () => { try { await syncKling(false); } catch (e) { toast(e.message, true); } });
  $('[data-kling-assemble]', ui)?.addEventListener('click', () => assembleKling());
  if (active) ensureKlingPoll(); else stopKlingPoll();
}
async function genKlingScene(i, btn) {
  if (!analysisReady()) { toast('Analyse d’abord ton histoire.', true); return; }
  if (btn) { btn.disabled = true; btn.textContent = 'Envoi à Kling…'; }
  try {
    await ensureDraft();
    const res = await api(`/api/creations/${state.id}/scenes/${i}/kling`, { method: 'POST', body: JSON.stringify({ duration: 5, requestId: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) }) });
    state.kling = res.kling; state.credits = res.credits;
    renderKling();
    toast(`Scène ${i + 1} envoyée à Kling AI. Le suivi est automatique.`);
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = 'Générer avec Kling (1 crédit)'; }
    toast(e.message || 'Impossible de lancer Kling AI.', true);
    try { await loadKlingStatus(); } catch (e2) {}
  }
}
async function assembleKling() {
  const btn = $('[data-kling-assemble]'); if (btn) { btn.disabled = true; btn.textContent = 'Assemblage en cours…'; }
  try {
    const res = await api(`/api/creations/${state.id}/kling/assemble`, { method: 'POST' });
    const cr = res.creation;
    state.kling = res.kling; state.videoUrl = cr.videoUrl; state.posterUrl = cr.posterUrl; state.version = res.version || cr.version || state.version;
    state.duration = res.duration || cr.duration; state.probe = res.probe || state.probe; state.title = cr.title || state.title;
    state.job = { ...(state.job || {}), id: state.id, status: 'done', reason: 'kling', version: (state.version || 1) - 1, finishedAt: Date.now(), steps: [] };
    saveLocal(); renderPreview(); renderKling();
    toast(`Vidéo Kling assemblée (v${state.version}) : ${Number(state.duration || 0).toFixed(1)} s.`);
  } catch (e) {
    toast(e.message || 'Assemblage impossible.', true); renderKling();
  }
}

// ---------- static events ----------
function bindStaticEvents() {
  const ta = $('#story-input');
  ta.value = state.story || '';
  ta.addEventListener('input', () => { state.story = ta.value; updateStoryCount(); dataChanged(); updateNext(); });
  updateStoryCount();
  $('#btn-back').addEventListener('click', () => { if (state.step > 0 && !jobActive()) goStep(state.step - 1); });
  $('#btn-next').addEventListener('click', async () => {
    if (jobActive()) { toast('Un rendu est en cours.'); return; }
    if (state.step === 0) { if (!storyValid()) return toast('Écris au moins une phrase (20 signes) pour continuer.', true); await ensureDraft().catch(() => {}); return goStep(1); }
    if (state.step === 1) { if (!castValid()) return toast('Choisis au moins un personnage.', true); await ensureDraft().catch(() => {}); return goStep(2); }
    if (state.step === 2) { if (!cityValid()) return toast('Choisis une ville.', true); await ensureDraft().catch(() => {}); return goStep(3); }
    if (state.step === 3) { if (!analysisReady()) return toast('Lance l’analyse de ton histoire avant de continuer.', true); return goStep(4); }
  });
  $('#btn-new').addEventListener('click', () => {
    if (jobActive()) { toast('Attends la fin du rendu en cours.'); return; }
    if (!confirm('Repartir de zéro ? Ton brouillon local sera effacé (les vidéos déjà générées restent dans « Mes créations »).')) return;
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
    state = emptyState(); editor = null; stopJobStream(); jobHandledKey = '';
    location.hash = ''; renderStoryExamples(); syncFormatUI(); renderStepper(); renderCharacters(); renderCities(); renderStep(); $('#story-input').value = '';
    updateStoryCount(); toast('Nouveau brouillon. À toi d’imaginer ton histoire.');
  });
  // keep the preview's scene date formatting consistent after returning to generation
  syncFormatUI();
}
window.addEventListener('pagehide', () => { saveLocal(); });
window.addEventListener('beforeunload', () => { saveLocal(); });

init().catch(e => { console.error(e); toast('Erreur au chargement du studio : ' + e.message, true); });
