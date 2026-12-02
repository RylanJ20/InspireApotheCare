/* GitHub Pages serves /careers from careers.html, but not /careers/ (with a
   trailing slash). Send those known pages to the right place instead of a dead
   end. Lives in its own file because the site's CSP blocks inline scripts.
   It only acts on trailing-slash addresses, so it can never redirect in a loop. */
(function () {
  var pages = ['locations', 'careers', 'privacy', 'accessibility'];
  var raw = window.location.pathname;
  if (!/\/$/.test(raw) || raw === '/') return;
  var path = raw.replace(/^\/+|\/+$/g, '');
  if (path === 'index') { window.location.replace('/'); return; }
  if (pages.indexOf(path) !== -1) window.location.replace('/' + path);
})();
