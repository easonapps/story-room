const VERSION = "story-room-v2.1.1";
const CORE = ["./", "index.html", "manifest.webmanifest", "icons/icon.svg",
  "assets/momotaro/cover.jpg.b64", "assets/pinocchio/cover.jpg.b64", "assets/christmas/cover.jpg.b64", "assets/tortoise/cover.jpg.b64", "assets/pigs/cover.jpg.b64", "assets/red-riding-hood/cover.jpg.b64", "assets/snowman/cover.jpg.b64", "assets/shou-zhu-dai-tu/cover.jpg.b64", "assets/hua-she-tian-zu/cover.jpg.b64", "assets/yan-er-dao-ling/cover.jpg.b64", "assets/fox-grapes/cover.jpg.b64", "assets/north-wind-sun/cover.jpg.b64", "assets/nian-beast/cover.jpg.b64", "assets/new-year-dinner/cover.jpg.b64", "assets/ant-grasshopper/cover.jpg.b64", "assets/wang-yang-bu-lao/cover.jpg.b64"];

const MIME = { jpg: "image/jpeg", png: "image/png", mp3: "audio/mpeg" };
async function decodeAsset(url) {
  const ext = url.pathname.split(".").pop().toLowerCase();
  const res = await fetch(url.href + ".b64");
  if (!res.ok) return res;
  const b64 = (await res.text()).replace(/\s/g, "");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, { headers: { "Content-Type": MIME[ext] || "application/octet-stream" } });
}
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => Promise.allSettled(CORE.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const isDoc = e.request.mode === "navigate" || e.request.destination === "document";
  const isRawAsset = /\.(jpg|png|mp3)$/i.test(url.pathname);
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const net = (isRawAsset ? decodeAsset(url) : fetch(e.request)).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      // HTML network-first (new versions appear); everything else cache-first, filled at runtime for offline
      return isDoc ? net.then((r) => r || hit) : (hit || net);
    })
  );
});
