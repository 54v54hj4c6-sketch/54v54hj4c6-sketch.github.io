// ViralCity AI app shell: minimal play-triangle logo, fixed bottom navigation (5 buttons) and i18n.
import './i18n-pack-a.js';
import './i18n-pack-b.js';
import './i18n-pack-c.js';
import './i18n-pack-d.js';
import { LANGUAGES, getLang, setLang, t, applyI18n } from './i18n.js';

const ICONS = {
  videos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="14" height="14" rx="3"/><path d="M17 10l4-2.4v8.8L17 14"/></svg>',
  stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V4"/><path d="M4 20h16"/><rect x="8" y="11" width="3" height="6" rx="1"/><rect x="13" y="7" width="3" height="10" rx="1"/><rect x="18" y="13" width="3" height="4" rx="1"/></svg>',
  create: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  accounts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg>'
};

export function logoPlay(size = 22) {
  return `<svg class="play-logo" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="vclogo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B9EFF"/><stop offset="1" stop-color="#8B5CF6"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="#15151D"/><path d="M8.5 10h4.6l3 8.4 3-8.4h4.6L19 23h-6z" fill="url(#vclogo)"/></svg>`;
}

// Image de remplacement cohérente quand une image ne peut pas être chargée.
const PLACEHOLDER = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1C1C28"/><stop offset="1" stop-color="#0E0E15"/></linearGradient></defs><rect width="480" height="480" fill="url(#g)"/><rect x="14" y="14" width="452" height="452" rx="36" fill="none" stroke="#2A2A3A" stroke-width="3"/><path d="M150 168h70l20 56 20-56h70l-64 156h-52z" fill="#3B9EFF" opacity=".9"/><text x="240" y="398" text-anchor="middle" font-family="system-ui,sans-serif" font-size="26" font-weight="700" fill="#8B8B9C">ViralCity AI</text></svg>');
function applyImageFallback() {
  const swap = (img) => {
    if (!img || img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = '1';
    img.classList.add('img-fallback');
    img.removeAttribute('srcset');
    img.src = PLACEHOLDER;
    img.alt = (img.alt || 'Image') + ' (image de remplacement)';
  };
  document.addEventListener('error', (ev) => {
    const t = ev.target;
    if (t && t.tagName === 'IMG') swap(t);
  }, true);
  // Images déjà en erreur au chargement du script.
  document.querySelectorAll('img').forEach(img => { if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) swap(img); });
}

// Replace every header/footer brand mark with the ViralCity AI mark.
function applyLogos() {
  document.querySelectorAll('a.logo').forEach(a => {
    const text = a.dataset.brand || 'ViralCity AI';
    a.innerHTML = `${logoPlay(26)}<span class="logo-word">${text}</span>`;
    a.setAttribute('aria-label', text + ' — accueil');
  });
  document.querySelectorAll('link[rel="icon"]').forEach(l => { if (!l.href.includes('/favicon.svg')) l.href = '/favicon.svg'; });
}

function markActiveLinks() {
  const here = location.pathname.replace(/\/$/, '') || '/';
  document.querySelectorAll('header.nav a[href], footer a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('/api') || href.startsWith('mailto')) return;
    const path = href.split('#')[0].replace(/\/$/, '') || '/';
    if (path === here) { a.classList.add('is-active'); a.setAttribute('aria-current', 'page'); }
  });
}

function buildBottomNav() {
  if (document.getElementById('vc-bottomnav')) return;
  const page = document.body.dataset.page || '';
  const items = [
    { key: 'videos', href: '/creations', match: ['videos'] },
    { key: 'stats', href: '/statistiques', match: ['stats'] },
    { key: 'create', href: '/creer', match: ['create'], center: true },
    { key: 'accounts', href: '/comptes', match: ['accounts'] },
    { key: 'settings', href: '/parametres', match: ['settings'] }
  ];
  const nav = document.createElement('nav');
  nav.id = 'vc-bottomnav';
  nav.className = 'bottomnav';
  nav.setAttribute('aria-label', 'Navigation principale');
  nav.innerHTML = items.map(it => {
    const active = it.match.includes(page) ? ' is-active' : '';
    const label = t(it.key);
    return `<a class="bn-item${it.center ? ' bn-center' : ''}${active}" href="${it.href}" ${it.match.includes(page) ? 'aria-current="page"' : ''} aria-label="${label}">
      <span class="bn-ico">${ICONS[it.key]}</span><span class="bn-lbl" data-i18n="${it.key}">${label}</span>
    </a>`;
  }).join('');
  document.body.appendChild(nav);
  document.body.classList.add('has-bottomnav');
}

function toast(msg, err = false) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
  el.textContent = msg; el.classList.toggle('err', !!err); el.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 3800);
}

export async function api(url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
  let data = null; try { data = await res.json(); } catch (e) {}
  if (!res.ok) { const err = new Error(data?.error || `Erreur HTTP ${res.status}`); err.status = res.status; throw err; }
  return data;
}
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (iso) => { try { return new Date(iso).toLocaleString(getLang() === 'fr' ? 'fr-FR' : undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(iso || ''); } };

function initShell() {
  document.querySelectorAll('header.nav .logo, footer .logo').forEach(a => { if (!a.dataset.brand) a.dataset.brand = 'ViralCity AI'; });
  applyLogos();
  applyImageFallback();
  buildBottomNav();
  markActiveLinks();
  applyI18n(document);
}
// Some pages load appshell after the images started loading: run the fallback once more on load.
window.addEventListener('load', () => { document.querySelectorAll('img').forEach(img => { if (img.complete && img.naturalWidth === 0 && img.getAttribute('src') && !img.dataset.fallbackApplied) { img.dataset.fallbackApplied = '1'; img.src = PLACEHOLDER; } }); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initShell); else initShell();

window.VC = { t, setLang, getLang, applyI18n, toast, api, esc, fmtDate, logoPlay, LANGUAGES };
