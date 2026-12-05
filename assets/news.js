/* てこ お知らせ：/assets/news.json を読んで、ul.news[data-news] に並べる。
   読めないときは、HTML に書いてある内容をそのまま見せる。 */
(function () {
  var lists = document.querySelectorAll('ul.news[data-news]');
  if (!lists.length) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function jp(d) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? (+m[1]) + '年' + (+m[2]) + '月' + (+m[3]) + '日' : esc(d); }
  fetch('/assets/news.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (items) {
    items = (items || []).filter(function (x) { return x && x.date && x.text; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    lists.forEach(function (ul) {
      var n = +ul.getAttribute('data-limit') || items.length;
      ul.innerHTML = items.slice(0, n).map(function (x) {
        var t = esc(x.text);
        var safe = x.url && /^(\/|https:\/\/)/.test(x.url);
        return '<li><time datetime="' + esc(x.date) + '">' + jp(x.date) + '</time>' + (safe ? '<a href="' + esc(x.url) + '">' + t + '</a>' : '<span>' + t + '</span>') + '</li>';
      }).join('');
    });
  }).catch(function () {});
})();
