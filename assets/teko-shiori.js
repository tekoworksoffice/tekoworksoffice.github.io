/* てこ しおりの道具（2026-12-16）
 * しおりの頁（#book に章と行を出す頁）に、現場で使うための働きを足す。
 * 1. 見せる：日本語の文を画面いっぱいに大きく出し、相手に見せる（言うことばの章）。
 * 2. 電話：文の中の電話番号と「119番」を、押すと電話の画面が開く形にする。
 * 3. 書き入れ：「＿＿＿」のある行（119番で言う住所など）に、本人が書き入れる欄を出す。
 *    window.TEKO_SHIORI.fillStore が true なら、この端末に残す（消せる）。false なら残さない。
 * 4. 電波がなくても：sw.js を登録し、選んだ言葉の声を端末にしまうボタンを出す。
 *    window.TEKO_SHIORI.audio に、声の置き場（manifest.json のある所）を並べる。
 * 定め：knowledge/claude/dougu-jitsuyou-hyouka.md（てこのプロジェクト文書）
 */
(function () {
  'use strict';
  var C = window.TEKO_SHIORI || {};
  var book = document.getElementById('book');
  if (!book) return;
  var S = {
    show: { easy: '{見|み}せる', vi: 'Cho xem', id: 'Tunjukkan', ne: 'देखाउनुहोस्', en: 'Show', zh: '出示', pt: 'Mostrar', my: 'ပြရန်' },
    close: { easy: 'とじる', vi: 'Đóng', id: 'Tutup', ne: 'बन्द गर्नुहोस्', en: 'Close', zh: '关闭', pt: 'Fechar', my: 'ပိတ်ရန်' },
    play: { easy: '{声|こえ}を {出|だ}す', vi: 'Phát tiếng', id: 'Putar suara', ne: 'आवाज बजाउनुहोस्', en: 'Play voice', zh: '播放声音', pt: 'Tocar voz', my: 'အသံဖွင့်ရန်' },
    fillS: { easy: '{住所|じゅうしょ}を ここに {書|か}いて おくと、{文|ぶん}と {見|み}せる {画面|がめん}に {出|で}ます。この {端末|たんまつ}だけに {残|のこ}ります。', vi: 'Viết địa chỉ ở đây thì sẽ hiện trong câu và màn hình cho xem. Chỉ lưu trên máy này.', id: 'Jika alamat ditulis di sini, akan muncul di kalimat dan layar yang ditunjukkan. Hanya disimpan di perangkat ini.', ne: 'यहाँ ठेगाना लेख्नुभयो भने वाक्य र देखाउने स्क्रिनमा आउँछ। यो उपकरणमा मात्र रहन्छ।', en: 'Write the address here and it appears in the sentence and on the show screen. It stays only on this device.', zh: '在这里写下地址，会显示在句子和出示画面中。只保存在本设备上。', pt: 'Escreva o endereço aqui e ele aparece na frase e na tela de mostrar. Fica só neste aparelho.', my: 'ဤနေရာတွင် လိပ်စာ ရေးထားလျှင် စာကြောင်းနှင့် ပြရန်မျက်နှာပြင်တွင် ပေါ်မည်။ ဤစက်တွင်သာ သိမ်းထားမည်။' },
    fillN: { easy: '{訪問|ほうもん}{先|さき}の {住所|じゅうしょ}を、{計画|けいかく}の {紙|かみ}を {見|み}て {入|い}れます。{画面|がめん}を {閉|と}じると {消|き}えます。', vi: 'Nhập địa chỉ nơi đến thăm, xem trên giấy kế hoạch. Đóng màn hình thì sẽ mất.', id: 'Masukkan alamat tempat kunjungan dengan melihat kertas rencana. Akan hilang jika layar ditutup.', ne: 'योजना कागज हेरेर भेट्न जाने ठाउँको ठेगाना लेख्नुहोस्। स्क्रिन बन्द गर्दा मेटिन्छ।', en: 'Enter the address of the home you visit, from the care plan sheet. It is deleted when you close the screen.', my: 'အစီအစဉ်စာရွက်ကို ကြည့်ပြီး သွားရောက်မည့်နေရာ၏ လိပ်စာကို ထည့်ပါ။ မျက်နှာပြင် ပိတ်လျှင် ပျောက်မည်။' },
    clear: { easy: '{消|け}す', vi: 'Xóa', id: 'Hapus', ne: 'मेटाउनुहोस्', en: 'Delete', zh: '删除', pt: 'Apagar', my: 'ဖျက်ရန်' },
    off: { easy: '{電波|でんぱ}が なくても {使|つか}えるように、この ことばの {声|こえ}を {端末|たんまつ}に しまう', vi: 'Lưu giọng đọc của ngôn ngữ này vào máy để dùng khi không có sóng', id: 'Simpan suara bahasa ini di perangkat agar bisa dipakai tanpa sinyal', ne: 'सिग्नल नभए पनि प्रयोग गर्न, यो भाषाको आवाज उपकरणमा राख्नुहोस्', en: 'Save the voice for this language on this device, to use it without signal', zh: '把这种语言的声音存到本设备，没有信号也能用', pt: 'Guardar a voz deste idioma no aparelho para usar sem sinal', my: 'လိုင်းမရှိလည်း သုံးနိုင်ရန် ဤဘာသာ၏ အသံကို စက်ထဲ သိမ်းရန်' },
    saving: { easy: 'しまって います…', vi: 'Đang lưu…', id: 'Menyimpan…', ne: 'राख्दै…', en: 'Saving…', zh: '正在保存…', pt: 'Guardando…', my: 'သိမ်းနေသည်…' },
    saved: { easy: 'しまいました。{一度|いちど} {開|ひら}いた この {画面|がめん}は、{電波|でんぱ}が なくても {開|ひら}けます。', vi: 'Đã lưu. Màn hình này mở được cả khi không có sóng.', id: 'Tersimpan. Layar ini bisa dibuka tanpa sinyal.', ne: 'राखियो। यो स्क्रिन सिग्नल नभए पनि खुल्छ।', en: 'Saved. This screen will open even without signal.', zh: '已保存。没有信号也能打开这个画面。', pt: 'Guardado. Esta tela abre mesmo sem sinal.', my: 'သိမ်းပြီးပါပြီ။ ဤမျက်နှာပြင်ကို လိုင်းမရှိလည်း ဖွင့်နိုင်သည်။' },
    fail: { easy: 'しまえませんでした。{電波|でんぱ}の ある ところで、もう {一度|いちど} {押|お}して ください。', vi: 'Không lưu được. Hãy thử lại ở nơi có sóng.', id: 'Gagal menyimpan. Coba lagi di tempat yang ada sinyal.', ne: 'राख्न सकिएन। सिग्नल भएको ठाउँमा फेरि थिच्नुहोस्।', en: 'Could not save. Try again where there is signal.', zh: '无法保存。请在有信号的地方再按一次。', pt: 'Não foi possível guardar. Tente de novo onde houver sinal.', my: 'မသိမ်းနိုင်ပါ။ လိုင်းရှိသည့်နေရာတွင် ထပ်နှိပ်ပါ။' }
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ruby = function (s) { return esc(s).replace(/\{([^|}]+)\|([^}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>'); };
  function L() { return (window.TEKO_LANG && window.TEKO_LANG()) || 'easy'; }
  function t(k) { var o = S[k], l = L(); var s = o[l] != null ? o[l] : o.easy; return l === 'easy' || o[l] == null ? ruby(s) : esc(s); }
  function tl() { var l = L(); return l === 'easy' ? 'ja' : l; }
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} } };
  var FKEY = 'teko-fill:' + location.pathname;
  var fillv = C.fillStore ? (store.get(FKEY) || '') : '';

  var css = document.createElement('style');
  css.textContent = '.t-show{font-size:.72rem;font-weight:700;min-height:36px;border-radius:999px;padding:4px 10px;border:1px solid #C9CEC9;background:#fff;cursor:pointer;white-space:nowrap}' +
    '.t-ov{position:fixed;inset:0;z-index:50;background:#fff;display:flex;flex-direction:column;padding:16px 20px 20px;overflow:auto}' +
    '.t-ov .big{flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;gap:18px}' +
    '.t-ov .ja{font-size:clamp(1.9rem,8vw,3.4rem);line-height:1.9;font-weight:700;color:#23302B}' +
    '.t-ov .ja rt{font-size:.42em}.t-ov .mt{font-size:1rem;color:#66706B;line-height:1.7}' +
    '.t-ov .acts{display:flex;gap:10px}.t-ov button{min-height:52px;flex:1;border-radius:999px;border:1px solid #23302B;background:#fff;font:inherit;font-weight:700;cursor:pointer}.t-ov button.main{background:#23302B;color:#fff}' +
    '.t-fill{margin:0 0 14px;padding:12px 14px;border:1px dashed #A9823F;border-radius:10px;background:#FBF7EE;font-size:.88rem;line-height:1.9}' +
    '.t-fill input{width:100%;min-height:46px;margin:6px 0 4px;padding:6px 10px;border:1px solid #C9CEC9;border-radius:8px;font:inherit;font-size:1.05rem}' +
    '.t-fill button{min-height:36px;border:0;background:none;color:#66706B;text-decoration:underline;cursor:pointer;font:inherit;font-size:.82rem}' +
    '.fillv{background:#F6EEDC;border-bottom:2px solid #A9823F;padding:0 2px}' +
    '.t-tel{color:inherit;text-decoration:underline;text-decoration-color:#A9823F;text-underline-offset:.3em;font-weight:700}' +
    '.t-off{margin:24px 0 0;padding:12px 14px;border:1px solid #E4E7E3;border-radius:10px;font-size:.85rem;line-height:1.9}.t-off button{min-height:44px;padding:6px 14px;border-radius:999px;border:1px solid #23302B;background:#fff;font:inherit;font-weight:700;cursor:pointer;text-align:left}.t-off p{margin:6px 0 0;color:#8A6A30}' +
    '@media print{.t-show,.t-fill,.t-off,.t-ov{display:none!important}}';
  document.head.appendChild(css);

  // 電話番号と 119番 を、押すと電話の画面が開く形に（文の中の文字だけを見る）
  var TEL = /(0\d{1,4}-\d{1,4}-\d{3,4}|119(?=番|\b))/g;
  function telify(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) { if (n.parentNode.closest('a,rt,button')) continue; TEL.lastIndex = 0; if (TEL.test(n.nodeValue)) list.push(n); }
    list.forEach(function (n) {
      var f = document.createDocumentFragment(), s = n.nodeValue, last = 0; TEL.lastIndex = 0; var m;
      while ((m = TEL.exec(s))) { f.appendChild(document.createTextNode(s.slice(last, m.index))); var a = document.createElement('a'); a.className = 't-tel'; a.href = 'tel:' + m[1].replace(/-/g, ''); a.textContent = m[1]; f.appendChild(a); last = m.index + m[1].length; }
      f.appendChild(document.createTextNode(s.slice(last))); n.parentNode.replaceChild(f, n);
    });
  }
  // 「＿＿＿」を、書き入れた言葉に
  function fillIn(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) if (n.nodeValue.indexOf('＿＿＿') >= 0) list.push(n);
    list.forEach(function (n) { var p = n.nodeValue.split('＿＿＿'), f = document.createDocumentFragment(); p.forEach(function (x, i) { if (i) { var s = document.createElement('span'); s.className = 'fillv'; s.textContent = fillv || '＿＿＿'; f.appendChild(s); } f.appendChild(document.createTextNode(x)); }); n.parentNode.replaceChild(f, n); });
    el.querySelectorAll('.fillv').forEach(function (s) { var v = fillv || '＿＿＿'; if (s.textContent !== v) s.textContent = v; });
  }
  function jaHtml(li) { var j = li.querySelector('.jp') || li.querySelector('.main[lang=ja]'); return j ? j.innerHTML : ''; }
  function jaText(li) { var j = li.querySelector('.jp') || li.querySelector('.main[lang=ja]'); if (!j) return ''; var c = j.cloneNode(true); c.querySelectorAll('rt').forEach(function (r) { r.remove(); }); return c.textContent.replace(/\s+/g, ''); }

  var busy = false;
  function enhance() {
    if (busy) return; busy = true;
    book.querySelectorAll('li').forEach(function (li) {
      var hasFill = li.textContent.indexOf('＿＿＿') >= 0 || li.querySelector('.fillv');
      if (hasFill) { li.setAttribute('data-fill', '1'); fillIn(li); }
      if (!li.dataset.tel) { telify(li); li.dataset.tel = '1'; }
      var sec = li.closest('section');
      var speak = li.querySelector('.jp') || (sec && sec.querySelector('.hint') && li.querySelector('.main[lang=ja]'));
      var btns = li.querySelector('.btns');
      if (speak && btns && !btns.querySelector('.t-show')) { var b = document.createElement('button'); b.type = 'button'; b.className = 't-show'; b.innerHTML = t('show'); b.lang = tl(); btns.appendChild(b); }
    });
    book.querySelectorAll('section').forEach(function (sec) {
      if (!sec.querySelector('li[data-fill]') || sec.querySelector('.t-fill')) return;
      var box = document.createElement('div'); box.className = 't-fill';
      box.innerHTML = '<label lang="' + tl() + '">' + t(C.fillStore ? 'fillS' : 'fillN') + '<input type="text" autocomplete="off" lang="ja" value="' + esc(fillv) + '"></label>' + (C.fillStore ? '<button type="button" lang="' + tl() + '">' + t('clear') + '</button>' : '');
      var head = sec.querySelector('.chapter-head, h2'); (head && head.parentNode === sec ? head : sec.firstChild).insertAdjacentElement('afterend', box);
      var inp = box.querySelector('input');
      inp.addEventListener('input', function () { fillv = inp.value.trim(); if (C.fillStore) store.set(FKEY, fillv); book.querySelectorAll('.fillv').forEach(function (s) { s.textContent = fillv || '＿＿＿'; }); });
      var cb = box.querySelector('button'); if (cb) cb.addEventListener('click', function () { inp.value = ''; inp.dispatchEvent(new Event('input')); });
    });
    offline();
    busy = false;
  }
  var mo = new MutationObserver(function () { mo.disconnect(); enhance(); mo.observe(book, { childList: true, subtree: true }); });
  enhance();
  mo.observe(book, { childList: true, subtree: true });

  // 見せる
  function speakJa(text) { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = .9; speechSynthesis.speak(u); }
  document.addEventListener('click', function (e) {
    var sb = e.target.closest('.t-show');
    if (sb) {
      var li = sb.closest('li'), ov = document.createElement('div'); ov.className = 't-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      var mt = li.querySelector('.main:not([lang=ja])');
      ov.innerHTML = '<div class="big"><p class="ja" lang="ja">' + jaHtml(li) + '</p>' + (mt ? '<p class="mt" lang="' + esc(mt.lang) + '">' + esc(mt.textContent) + '</p>' : '') + '</div><div class="acts"><button type="button" class="pl" lang="' + tl() + '">' + t('play') + '</button><button type="button" class="main cl" lang="' + tl() + '">' + t('close') + '</button></div>';
      document.body.appendChild(ov); document.body.style.overflow = 'hidden'; ov.querySelector('.cl').focus();
      ov.querySelector('.cl').addEventListener('click', function () { ov.remove(); document.body.style.overflow = ''; sb.focus(); });
      ov.querySelector('.pl').addEventListener('click', function () { if (li.getAttribute('data-fill') && fillv) { speakJa(jaText(li)); return; } var j = li.querySelector('.one.ja') || li.querySelector('.one'); if (j) j.click(); });
      return;
    }
  });
  // 書き入れた行の日本語の声は、書き入れた言葉ごと端末の声で読む（声のファイルには住所が入らないため）
  document.addEventListener('click', function (e) {
    var one = e.target.closest('#book li[data-fill] .one'); if (!one || !fillv) return;
    if (!(one.dataset.l === 'easy' || L() === 'easy')) return;
    e.stopImmediatePropagation(); e.preventDefault(); speakJa(jaText(one.closest('li')));
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var ov = document.querySelector('.t-ov'); if (ov) ov.querySelector('.cl').click(); } });

  // 電波がなくても
  var canSW = 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost');
  if (canSW) navigator.serviceWorker.register('sw.js').catch(function () {});
  function offline() {
    if (!canSW || !C.audio || !C.audio.length) return;
    var foot = document.querySelector('footer'); if (!foot) return;
    var box = document.querySelector('.t-off');
    if (!box) { box = document.createElement('div'); box.className = 't-off'; box.innerHTML = '<button type="button"></button><p role="status"></p>'; foot.parentNode.insertBefore(box, foot); box.querySelector('button').addEventListener('click', save); }
    var b = box.querySelector('button'); b.innerHTML = t('off'); b.lang = tl(); box.querySelector('p').lang = tl();
  }
  function save() {
    var p = document.querySelector('.t-off p'), l = L(); p.innerHTML = t('saving');
    var bases = typeof C.audio === 'function' ? C.audio() : C.audio;
    Promise.all(bases.map(function (base) {
      return fetch(base + 'manifest.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (m) {
        var v = m.version ? '?v=' + m.version : '';
        var urls = Object.keys(m.src || {}).filter(function (k) { return k.indexOf(l + '/') === 0 || k.indexOf('easy/') === 0; }).map(function (k) { return base + k + '.mp3' + v; });
        return caches.open('teko-shiori-audio').then(function (c) { return Promise.all(urls.map(function (u) { return c.match(u, { ignoreSearch: true }).then(function (hit) { return hit || c.add(u); }); })); });
      });
    })).then(function () { p.innerHTML = t('saved'); }, function () { p.innerHTML = t('fail'); });
  }
})();
