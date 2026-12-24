// Mode vitrine statique (hebergement GitHub Pages) : aucune generation cote serveur.
// Seules les donnees publiques deja en fichier (galerie d'exemples) sont servies.
(function () {
  if (!/(^|\.)github\.io$/i.test(location.hostname)) return;
  var realFetch = window.fetch.bind(window);
  function jsonResponse(data, status) {
    return new Response(JSON.stringify(data), { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
  }
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var path = url;
    try { path = new URL(url, location.origin).pathname; } catch (e) {}
    if (path === '/api/gallery') {
      return realFetch('/assets/examples/gallery.json').then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
        return jsonResponse({ examples: Array.isArray(list) ? list : [] });
      });
    }
    if (path === '/api/trends') {
      return Promise.resolve(jsonResponse({ ok: true, trends: [], sources: [], fetchedAt: new Date().toISOString(), conceptMode: 'local' }));
    }
    return realFetch(input, init);
  };
})();
