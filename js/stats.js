// ViralCity AI — Statistics screen: real platform statistics only (no fake numbers).
const $ = (s) => document.querySelector(s);
const VC = () => window.VC;
const T = (k) => (window.VC ? window.VC.t(k) : k);
const esc = (s) => (window.VC ? window.VC.esc(s) : String(s ?? ''));
const PLAT_LABEL = { tiktok: 'TikTok', youtube: 'YouTube', instagram: 'Instagram', facebook: 'Facebook' };

function num(v) { return typeof v === 'number' ? v.toLocaleString('fr-FR') : '—'; }

async function load() {
  const content = $('#stats-content'); const accBox = $('#stats-accounts');
  try {
    const data = await VC().api('/api/stats');
    accBox.innerHTML = (data.accounts || []).map(a => `<span class="acct-chip ${a.connected ? 'on' : (a.configured ? 'ready' : 'off')}">${esc(a.label)} · ${a.connected ? esc(T('connected')) : (a.configured ? 'Non connecté' : esc(T('notConfigured')))}</span>`).join('');
    if (!data.rows?.length) {
      content.innerHTML = `<div class="my-empty"><b>${esc(T('noStats'))}</b>
        <p>${data.anyConnected ? 'Publie une vidéo sur un compte connecté : ses statistiques réelles (vues, j’aime, commentaires, partages) apparaîtront ici automatiquement.' : 'Aucun compte social n’est connecté. Connecte TikTok, YouTube, Instagram ou Facebook, publie une vidéo, puis reviens ici pour suivre ses performances réelles.'}</p>
        <p class="fine">Aucune statistique n’est simulée : les chiffres affichés viennent uniquement des API officielles des plateformes.</p>
        <a class="pill sm lime" href="/comptes">Gérer mes comptes</a></div>`;
      return;
    }
    const t = data.totals || {};
    content.innerHTML = `<div class="stat-cards">
        <div class="stat-card"><span>${esc(T('views'))}</span><b>${num(t.views)}</b></div>
        <div class="stat-card"><span>${esc(T('likes'))}</span><b>${num(t.likes)}</b></div>
        <div class="stat-card"><span>${esc(T('comments'))}</span><b>${num(t.comments)}</b></div>
        <div class="stat-card"><span>${esc(T('shares'))}</span><b>${num(t.shares)}</b></div>
      </div>
      <div class="stat-rows">${data.rows.map(r => `<article class="stat-row">
        <div class="stat-row-head"><b>${esc(r.title || 'Vidéo')}</b><span class="plat-chip published">${esc(PLAT_LABEL[r.platform] || r.platform)}</span>${r.url ? `<a class="fine" href="${esc(r.url)}" target="_blank" rel="noopener">Voir la publication</a>` : ''}</div>
        ${r.error ? `<p class="post-err">Statistiques indisponibles : ${esc(r.error)}</p>` : `<div class="stat-mini">
          <span>${esc(T('views'))} <b>${num(r.stats?.views)}</b></span>
          <span>${esc(T('likes'))} <b>${num(r.stats?.likes)}</b></span>
          <span>${esc(T('comments'))} <b>${num(r.stats?.comments)}</b></span>
          <span>${esc(T('shares'))} <b>${num(r.stats?.shares)}</b></span></div>`}
      </article>`).join('')}</div>
      <p class="fine">Dernière lecture : ${esc(new Date().toLocaleTimeString('fr-FR'))}. Les chiffres sont ceux renvoyés par les API officielles au moment de l’actualisation.</p>`;
  } catch (e) {
    content.innerHTML = `<div class="my-empty"><b>${esc(T('error'))}</b><p>${esc(e.message || '')}</p></div>`;
  }
}
function fmtSeconds(sec) {
  const n = Number(sec) || 0;
  if (n < 60) return `${n} s`;
  const m = Math.floor(n / 60); const r = n % 60;
  return r ? `${m} min ${r} s` : `${m} min`;
}
function fmtDate(iso) { try { return new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(iso || ''); } }
async function loadStudio() {
  const box = $('#studio-stats-content'); const credBox = $('#credits-content');
  try {
    const d = await VC().api('/api/stats/studio');
    box.innerHTML = `<div class="stat-cards">
        <div class="stat-card"><span>Vidéos créées</span><b>${d.videos}</b></div>
        <div class="stat-card"><span>Projets</span><b>${d.projects}</b></div>
        <div class="stat-card"><span>Brouillons</span><b>${d.drafts}</b></div>
        <div class="stat-card"><span>Scènes générées</span><b>${d.scenes}</b></div>
        <div class="stat-card"><span>Temps de génération total</span><b>${fmtSeconds(d.generationSeconds)}</b></div>
        <div class="stat-card"><span>Vidéos Kling AI</span><b>${d.byEngine?.kling || 0}</b></div>
      </div>
      <div class="section-head sub"><h3>Historique des générations</h3><span class="fine">${d.kling?.configured ? `Kling AI : ${esc(d.kling.model)}` : 'Kling AI non configuré (mode démonstration)'}</span></div>
      ${(d.generations || []).length ? `<div class="post-list">${d.generations.map(g => `<article class="post-row"><div class="post-main"><b>${esc(g.title || 'Projet')}</b> <span class="badge-status ${g.status === 'done' ? 'published' : g.status === 'error' ? 'error' : 'scheduled'}">${g.status === 'done' ? 'Terminée' : g.status === 'error' ? 'Échouée' : 'En cours'}</span><div class="post-meta">${esc(fmtDate(g.at))} · ${g.engine === 'kling' ? `Kling AI${g.scene ? ' · scène ' + g.scene : ''}` : 'Moteur 3D local'}${g.seconds ? ' · ' + fmtSeconds(g.seconds) : ''}</div></div></article>`).join('')}</div>` : '<p class="fine">Aucune génération pour le moment. Crée une vidéo dans le studio pour voir apparaître ici son temps réel et son résultat.</p>'}`;
    const c = d.credits;
    credBox.innerHTML = `<div class="credit-box">
        <div><span class="fine">Crédits disponibles</span><br><b>${c.remaining}</b> <span class="fine">sur ${c.allowance}</span><br><span class="credit-note">${c.used} utilisé(s)${c.reserved ? ` · ${c.reserved} réservé(s) en cours` : ''}. 1 crédit = 1 clip Kling de 5 s, 2 crédits = 10 s.</span></div>
        <div><span class="credit-note">Compteur interne du site. Les générations Kling sont aussi facturées par Kling AI sur ton compte Kling. Aucun achat de crédits n’est proposé ici.</span></div>
      </div>
      <div class="section-head sub"><h3>Historique de consommation</h3></div>
      ${(c.history || []).length ? `<div class="post-list">${c.history.map(e => `<article class="post-row"><div class="post-main"><b>${e.status === 'charged' ? 'Débité' : e.status === 'reserved' ? 'Réservé (en cours)' : 'Remboursé'}</b> — ${esc((e.meta && (e.meta.creationId || '')) || '')}${e.meta?.sceneIndex !== undefined ? ' · scène ' + (e.meta.sceneIndex + 1) : ''}<div class="post-meta">${esc(fmtDate(e.updatedAt || e.createdAt))} · ${esc(e.meta?.duration ? e.meta.duration + ' s' : '')}${e.meta?.error ? ' · ' + esc(e.meta.error) : ''}</div></div><span class="credit-amount ${e.status}">${e.status === 'refunded' ? '±0' : '-' + e.amount}</span></article>`).join('')}</div>` : '<p class="fine">Aucune consommation de crédits pour le moment.</p>'}`;
  } catch (e) {
    box.innerHTML = `<div class="my-empty"><b>Statistiques indisponibles.</b><p>${esc(e.message || '')}</p></div>`;
    credBox.innerHTML = '';
  }
}
$('#studio-refresh')?.addEventListener('click', loadStudio);
$('#stats-refresh')?.addEventListener('click', () => { load(); loadStudio(); });
load();
loadStudio();
