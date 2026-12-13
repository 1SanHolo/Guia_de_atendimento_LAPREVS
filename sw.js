/* Service worker do Guia LAPREVS
 * - Guarda em cache só arquivos estáticos (site e bibliotecas públicas).
 * - Nunca guarda respostas de APIs (Supabase, Sheet Best): dados de assistidos não ficam no cache do navegador.
 * - Só requisições GET são tratadas.
 */
const CACHE_NAME = 'laprevs-v2';

const ARQUIVOS_BASE = [
  './',
  './index.html',
  './manifest.json',
  './ufms_logo.jpg',
  './Laprevs_logo1.png',
  './LAPREVS%20-%20Logo.png'
];

/* Hospedagens de bibliotecas e fontes (arquivos públicos, sem dados pessoais) */
const HOSTS_ESTATICOS = [
  'cdn.tailwindcss.com',
  'cdn.jsdelivr.net',
  'cdnjs.cloudflare.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        ARQUIVOS_BASE.map((url) => cache.add(url).catch(() => null))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(
        nomes.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;

  const mesmoSite = url.origin === self.location.origin;
  const hostEstatico = HOSTS_ESTATICOS.includes(url.hostname);
  if (!mesmoSite && !hostEstatico) return; /* Supabase, Sheet Best etc.: direto na rede, sem cache */

  event.respondWith(
    fetch(req)
      .then((resposta) => {
        if (resposta && (resposta.ok || resposta.type === 'opaque')) {
          const copia = resposta.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copia)).catch(() => null);
        }
        return resposta;
      })
      .catch(() => caches.match(req).then((emCache) => emCache || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
