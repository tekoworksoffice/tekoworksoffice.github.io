/* てこ 道具の画面の言葉（2026-12-16）
 * 本人が見る画面の案内（題、使い方、はやさ、原文、印刷、注意）を、選んだ言葉で出す。
 * やさしい日本語では、漢字にふりがなを付ける（切り替えられる）。
 * 選んだ言葉は、この端末に覚える。?lang=vi のように開くと、その言葉で始まる。
 * 定め：knowledge/claude/yasashii-nihongo.md（てこのプロジェクト文書）
 * 各頁は、読み込む前に window.TEKO_APP = {ui:{title:{easy:..,vi:..}, howto:{..}, ...}} を置く。
 */
(function () {
  'use strict';
  var C = window.TEKO_APP || {};
  var T = {
    rate: { easy: 'はやさ', vi: 'Tốc độ', id: 'Kecepatan', ne: 'गति', en: 'Speed', zh: '语速', pt: 'Velocidade', my: 'အမြန်နှုန်း' },
    slow: { easy: 'ゆっくり', vi: 'Chậm', id: 'Lambat', ne: 'बिस्तारै', en: 'Slow', zh: '慢', pt: 'Devagar', my: 'နှေး' },
    normal: { easy: 'ふつう', vi: 'Bình thường', id: 'Biasa', ne: 'सामान्य', en: 'Normal', zh: '正常', pt: 'Normal', my: 'ပုံမှန်' },
    fast: { easy: 'はやい', vi: 'Nhanh', id: 'Cepat', ne: 'छिटो', en: 'Fast', zh: '快', pt: 'Rápido', my: 'မြန်' },
    orig: { easy: '{日本語|にほんご}の もとの {文|ぶん}も {見|み}る', vi: 'Hiện cả bản gốc tiếng Nhật', id: 'Tampilkan juga teks asli bahasa Jepang', ne: 'जापानी मूल पाठ पनि देखाउनुहोस्', en: 'Also show the original Japanese', zh: '同时显示日语原文', pt: 'Mostrar também o original em japonês', my: 'ဂျပန် မူရင်းစာကိုလည်း ပြပါ' },
    print: { easy: '{印刷|いんさつ}する', vi: 'In', id: 'Cetak', ne: 'छाप्नुहोस्', en: 'Print', zh: '打印', pt: 'Imprimir', my: 'ပုံနှိပ်ရန်' },
    furi: { easy: 'ふりがな' },
    note: {
      easy: 'わからない ときは、{日本語|にほんご}の もとの {文|ぶん}を {見|み}せて、まわりの {人|ひと}に {聞|き}いて ください。',
      vi: 'Bản dịch này được làm bằng máy. Bản gốc tiếng Nhật là bản chính xác. Nếu chưa hiểu, hãy cho người xung quanh xem bản gốc tiếng Nhật và hỏi họ.',
      id: 'Terjemahan ini dibuat dengan mesin. Teks asli bahasa Jepang adalah yang berlaku. Jika kurang jelas, tunjukkan teks asli bahasa Jepang kepada orang di sekitar Anda dan tanyakan.',
      ne: 'यो अनुवाद मेसिनले गरेको हो। जापानी मूल पाठ नै सही मानिन्छ। बुझिएन भने, जापानी मूल पाठ देखाएर वरपरका मानिसलाई सोध्नुहोस्।',
      en: 'This translation was made by machine. The original Japanese is the correct version. If anything is unclear, show the original Japanese to someone nearby and ask.',
      zh: '本译文由机器翻译，以日语原文为准。如有不明白的地方，请把日语原文给身边的人看，并向他们询问。',
      pt: 'Esta tradução foi feita por máquina. O original em japonês é o que vale. Se algo não estiver claro, mostre o original em japonês a alguém por perto e pergunte.',
      my: 'ဤဘာသာပြန်ကို စက်ဖြင့် ပြုလုပ်ထားသည်။ ဂျပန် မူရင်းစာသည် မှန်ကန်သော စာဖြစ်သည်။ နားမလည်လျှင် ဂျပန် မူရင်းစာကို အနီးရှိသူကို ပြပြီး မေးပါ။'
    }
  };
  var ui = C.ui || {};
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ruby = function (s) { return esc(s).replace(/\{([^|}]+)\|([^}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>'); };
  var plain = function (s) { return String(s).replace(/\{([^|}]+)\|([^}]+)\}/g, '$2'); };
  var text = function (k, l) { var o = ui[k] || T[k]; return o && o[l] != null ? o[l] : null; };
  var code = function (l) { return l === 'easy' ? 'ja' : l; };
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var KEY = 'teko-lang:' + location.pathname;
  var langs = document.getElementById('langs');
  if (!langs) return;

  var css = document.createElement('style');
  css.textContent = 'body.nofuri rt{display:none}.t-furi{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin-left:4px}.t-furi[hidden]{display:none}.t-note{font-size:.95rem;line-height:1.9;margin:28px 0 0;padding:14px 16px;border-left:3px solid #A9823F;background:rgba(169,130,63,.07)}';
  document.head.appendChild(css);

  // ふりがなの切り替え（やさしい日本語のときだけ出す）
  var furi = document.createElement('label');
  furi.className = 't-furi';
  furi.innerHTML = '<input type="checkbox" checked> <span>ふりがな</span>';
  var furiBox = furi.querySelector('input');
  if (store.get('teko-furi') === 'off') { furiBox.checked = false; document.body.classList.add('nofuri'); }
  furiBox.addEventListener('change', function () { document.body.classList.toggle('nofuri', !furiBox.checked); store.set('teko-furi', furiBox.checked ? 'on' : 'off'); });
  var opts = document.querySelector('.bar .opts');
  if (opts) opts.insertBefore(furi, opts.firstChild); else langs.parentNode.insertBefore(furi, langs.nextSibling);

  // 本人への一言（下の注意の上）
  var note = document.createElement('p');
  note.className = 't-note';
  note.setAttribute('data-ui', 'note');
  var foot = document.querySelector('footer');
  if (foot && ui.note !== false) foot.parentNode.insertBefore(note, foot);

  function cur() { var b = langs.querySelector('button[aria-pressed="true"]'); return b ? (b.dataset.lang || b.dataset.l || 'easy') : 'easy'; }
  window.TEKO_LANG = cur;
  window.TEKO_T = function (k) { var s = text(k, cur()); if (s == null) s = text(k, 'easy'); return s == null ? null : plain(s); };

  function apply() {
    var l = cur();
    furi.hidden = l !== 'easy';
    document.querySelectorAll('[data-ui]').forEach(function (el) {
      var k = el.getAttribute('data-ui');
      var s = text(k, l);
      if (s == null) { if (el.dataset.ja == null) return; s = null; }
      if (el.dataset.ja == null) el.dataset.ja = el.innerHTML;
      if (el.tagName === 'OPTION') { el.textContent = s == null ? el.dataset.ja : plain(s); return; }
      if (s == null) { el.innerHTML = el.dataset.ja; el.lang = 'ja'; return; }
      el.innerHTML = l === 'easy' ? ruby(s) : esc(s);
      el.lang = code(l);
    });
    if (typeof C.onlang === 'function') C.onlang(l);
  }

  var ready = false;
  var want = new URLSearchParams(location.search).get('lang') || store.get(KEY);
  function start() {
    if (ready || !langs.querySelector('button')) return;
    ready = true;
    if (want && want !== cur()) {
      var b = langs.querySelector('button[data-lang="' + want + '"],button[data-l="' + want + '"]');
      if (b) b.click();
    }
    apply();
  }
  new MutationObserver(function () {
    if (!ready) { start(); return; }
    store.set(KEY, cur());
    apply();
  }).observe(langs, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  start();
})();
