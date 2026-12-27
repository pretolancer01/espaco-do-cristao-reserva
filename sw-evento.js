// Venda em evento sem internet (docs/EVENT-SALES.md). Só controla /venda-evento.
// A página guarda os arquivos (src/lib/offline-page.ts); aqui eles são servidos quando a internet falta.
// Pedidos à API nunca passam por cache.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    const saved = () => caches.match(self.registration.scope.replace(/\/$/, ""), { ignoreVary: true });
    event.respondWith((async () => {
      const page = await saved();
      if (!page) return fetch(request);
      // Sinal fraco é pior que sem sinal: espera no máximo 4 segundos.
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), 4000);
      try {
        const online = await fetch(request.url, { signal: abort.signal, credentials: "same-origin" });
        return online.ok ? online : page;
      } catch { return page; } finally { clearTimeout(timer); }
    })());
  } else if (url.pathname.includes("/_next/static/") || url.pathname.endsWith(".wasm")) {
    event.respondWith(caches.match(request, { ignoreVary: true }).then(hit => hit || fetch(request)));
  }
});
