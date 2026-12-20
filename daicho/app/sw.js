// てこ台帳：画面と読み取りの部品だけを端末にしまう。記録・写し・数字は扱わない（ここを通らない）。
var CACHE="teko-daicho-app-0.8.2b";
self.addEventListener("install",function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(["./","manifest.webmanifest"])}));self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf("teko-daicho-app-")===0&&k!==CACHE}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){var r=e.request;if(r.method!=="GET")return;var u=new URL(r.url);if(u.origin!==location.origin)return;
  var scope=new URL("./",location.href).pathname;if(u.pathname.indexOf(scope)!==0)return;
  if(u.pathname.indexOf(scope+"ocr/")===0){ // 読み取りの部品：一度取ったら、しまったものを使う
    e.respondWith(caches.open(CACHE).then(function(c){return c.match(r).then(function(hit){return hit||fetch(r).then(function(res){if(res.ok)c.put(r,res.clone());return res})})}));return}
  // 画面：つながる時は新しいものを、つながらない時はしまったものを
  // ブラウザの控え（10分ほど残る）を使わず、毎回サイトに新しい版があるかを確かめる（変わっていなければ小さな返事だけ）
  e.respondWith(fetch(r,{cache:"no-cache"}).then(function(res){if(res.ok){var cl=res.clone();caches.open(CACHE).then(function(c){c.put(r,cl)})}return res}).catch(function(){return caches.match(r).then(function(hit){return hit||caches.match("./")})}))});
