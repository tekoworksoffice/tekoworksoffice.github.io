/* てこ しおりの頁を、電波がなくても開けるようにする（2026-12-16）。
 * 各しおりの置き場の sw.js が importScripts で読む。届く範囲は、その置き場の中だけ。
 * 頁・内容（json）・部品：つながる時は新しいものを取り、控えを更新する。つながらない時は控えを出す。
 * 声（mp3）・字（フォント）：控えがあれば控えを出す。声は「端末にしまう」ボタンでもまとめて控える。
 */
var PAGE = 'teko-shiori-page', AUDIO = 'teko-shiori-audio';
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(PAGE).then(function (c) { return c.addAll([self.registration.scope]).catch(function () {}); }));
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url);
  var audio = /\.mp3$/.test(u.pathname), font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !font) return;
  if (audio || font) {
    e.respondWith(caches.match(r, { ignoreSearch: audio }).then(function (hit) {
      return hit || fetch(r).then(function (res) { if (res && (res.ok || res.type === 'opaque')) { var cp = res.clone(); caches.open(audio ? AUDIO : PAGE).then(function (c) { c.put(r, cp); }); } return res; });
    }));
    return;
  }
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok) { var cp = res.clone(); caches.open(PAGE).then(function (c) { c.put(r, cp); }); }
    return res;
  }).catch(function () { return caches.match(r, { ignoreSearch: true }).then(function (hit) { return hit || caches.match(r.url.split('?')[0], { ignoreSearch: true }); }); }));
});
