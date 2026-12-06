// Cep Çiftliği (site): internetsiz çalışma; açılan her dosya (modeller, sesler) saklanır. Önce ağa sorar; kayıtlı kopya varsa ağı en çok 3 sn bekler,
// yoksa (ilk açılış) ağın sonunu bekler. Yeni sürümde SURUM değişir, eski kopyalar silinir.
const SURUM = "cf-202612060646"; // scripts/yayin.mjs her yayında tarih yazar
const DOSYALAR = ["./", "index.html", "manifest.webmanifest", "ikon/ikon-180.png", "ikon/ikon-192.png", "ikon/ikon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(adlar => Promise.all(adlar.filter(a => a !== SURUM).map(a => caches.delete(a))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const istek = e.request;
  // ses/görüntü parça istekleri (Range) ve başka sitelere gidenler tarayıcıya kalır
  if (istek.method !== "GET" || istek.headers.has("range") || new URL(istek.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const onbellek = await caches.open(SURUM);
    const kayitli = await onbellek.match(istek, { ignoreSearch: true })
      || (istek.mode === "navigate" ? await onbellek.match("index.html") : undefined);
    const ag = fetch(istek).then(cevap => {
      if (cevap.status === 200) onbellek.put(istek, cevap.clone()).catch(() => {});
      return cevap;
    });
    ag.catch(() => {});
    if (!kayitli) return ag;
    return Promise.race([ag, new Promise(ok => setTimeout(() => ok(kayitli), 3000))]).catch(() => kayitli);
  })());
});
