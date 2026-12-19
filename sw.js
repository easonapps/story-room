const VERSION = "story-room-v1.3.1";
const CORE = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png",
  "assets/momotaro/cover.jpg", "assets/pinocchio/cover.jpg", "assets/christmas/cover.jpg",
  "assets/tortoise/cover.jpg", "assets/pigs/cover.jpg", "assets/red-riding-hood/cover.jpg"];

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
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const isAsset = /\.(jpg|png|mp3)$/i.test(new URL(e.request.url).pathname);
      const net = (isAsset ? decodeAsset(new URL(e.request.url)) : fetch(e.request)).then((res) => {
        if (res && res.ok && new URL(e.request.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      // HTML: network-first so new versions appear; assets: cache-first
      const isDoc = e.request.mode === "navigate" || e.request.destination === "document";
      return isDoc ? net.then((r) => r || hit) : (hit || net);
    })
  );
});
