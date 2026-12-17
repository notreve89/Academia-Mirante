// Service worker minimo: so para o navegador considerar o app "instalavel"
// e deixar a casca (icone, splash) disponivel se abrir sem internet.
// O conteudo da agenda em si sempre vem direto do Google Apps Script,
// nunca fica em cache aqui - a gente so redireciona pra la.

const CACHE_NAME = "academia-shell-v3";
const SHELL_FILES = [
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // So cuida dos arquivos da propria casca (mesma origem). Tudo que for
  // para o Apps Script passa direto, sem interferencia.
  if (url.origin !== self.location.origin) return;

  // A pagina principal sempre busca a versao mais nova na rede primeiro,
  // so usando o cache se estiver sem internet. Assim qualquer atualizacao
  // feita aqui aparece na hora, sem ficar presa em cache velho.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, response.clone()));
          return response;
        })
        .catch(() =>
          caches.match(event.request).then((cached) => cached || caches.match("./index.html"))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return (
        cached ||
        fetch(event.request).catch(() => caches.match("./index.html"))
      );
    })
  );
});
