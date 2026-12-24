// ViralCity AI — Settings screen: 25 interface languages and real service status.
import { getLang, setLang, applyI18n, t } from './i18n.js';
const $ = (s) => document.querySelector(s);
const VC = () => window.VC;
const esc = (s) => (window.VC ? window.VC.esc(s) : String(s ?? ''));

function buildLanguages() {
  const sel = $('#lang-select');
  sel.innerHTML = VC().LANGUAGES.map(l => `<option value="${l.code}">${esc(l.name)}${l.code === 'fr' ? ' (Français)' : ''}</option>`).join('');
  sel.value = getLang();
  sel.addEventListener('change', () => {
    setLang(sel.value);
    applyI18n(document);
    const langName = VC().LANGUAGES.find(l => l.code === sel.value)?.name || sel.value;
    $('#lang-saved').textContent = `Langue enregistrée : ${langName}.`;
    loadServices();
  });
}

async function loadServices() {
  const box = $('#services-list');
  try {
    const [s, k] = await Promise.all([VC().api('/api/status'), VC().api('/api/kling/status')]);
    const rows = [
      ['Analyse IA des histoires', s.llm?.label, s.llm?.configured],
      ['Voix par personnage (TTS)', s.tts?.label, s.tts?.configured],
      ['Moteur de rendu 3D', `${s.renderer?.engine || ''} · ffmpeg ${s.renderer?.ffmpeg ? 'prêt' : 'absent'} · Chromium ${s.renderer?.chromium ? 'prêt' : 'absent'}`, !!(s.renderer?.ffmpeg && s.renderer?.chromium)],
      ['Adresse publique (PUBLIC_BASE_URL)', s.publicBaseUrl || '—', !!s.publicBaseUrl && !String(s.publicBaseUrl).includes('127.0.0.1')],
      ['Tendances', 'Google Trends + Google Actualités (TikTok) · TikTok Creative Center indisponible publiquement', true],
      ['Kling AI (génération vidéo)', k.configured ? `Connecté : modèle ${k.model}, clé ${k.authMode === 'api-key' ? 'API' : 'accès + secret'}` : 'Non configuré : mode démonstration (moteur 3D local uniquement). Ajoute KLING_API_KEY (ou KLING_ACCESS_KEY + KLING_SECRET_KEY) sur le serveur.', k.configured],
      ['Crédits de génération IA', `${k.credits.remaining} crédit(s) disponible(s) sur ${k.credits.allowance} · ${k.credits.used} utilisé(s)${k.credits.reserved ? ` · ${k.credits.reserved} réservé(s)` : ''}. Compteur interne, réglable avec KLING_CREDITS.`, k.credits.remaining > 0]
    ];
    for (const a of s.social || []) rows.push([`Publication ${a.label}`, a.connected ? `Connecté${a.profile?.name ? ' : ' + a.profile.name : ''}` : (a.configured ? 'Configuré, compte non connecté' : `Non configuré (${(a.missing || []).join(', ')})`), a.connected]);
    box.innerHTML = rows.map(([name, label, ok]) => `<div class="service-row"><b>${esc(name)}</b><span class="badge-status ${ok ? 'published' : 'error'}">${ok ? 'Actif' : 'À configurer'}</span><p class="fine">${esc(label || '')}</p></div>`).join('');
  } catch (e) { box.innerHTML = `<p class="fine">${esc(e.message || '')}</p>`; }
}

buildLanguages();
loadServices();
document.getElementById('svc-refresh')?.addEventListener('click', async () => { const box = $('#services-list'); if (box) box.innerHTML = '<p class="fine">Chargement…</p>'; await loadServices(); });
window.addEventListener('focus', () => { applyI18n(document); $('#lang-select').value = getLang(); });
