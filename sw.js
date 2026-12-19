const CACHE = 'nsos-v2-1';
const ASSETS = [
  './', './index.html',
  './css/base.css', './css/components.css', './css/layouts.css', './css/print.css',
  './js/app.js',
  './js/core/i18n.js', './js/core/store.js', './js/core/auth.js', './js/core/permissions.js',
  './js/core/audit.js', './js/core/ui.js', './js/core/router.js', './js/core/seed.js', './js/core/icons.js',
  './js/components/shell.js', './js/components/cards.js', './js/components/table.js',
  './js/components/whatsapp.js', './js/components/tools.js',
  './js/views/login.js', './js/views/student.js', './js/views/teacher.js',
  './js/views/parent.js', './js/views/principal.js',
  './data/school.json', './data/people.json', './data/records.json', './data/learning.json',
  './data/development.json', './data/finance.json', './data/safeguarding.json',
  './data/communication.json', './data/operations.json', './data/dost.json', './data/audit.json',
  './assets/logo.svg', './assets/favicon.svg', './manifest.json'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
    const copy = resp.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
    return resp;
  }).catch(() => caches.match('./index.html'))));
});