/* てこ 相談のダイアログ
   送り先（ENDPOINT）が空のあいだは、利用者のメールソフトを開く形で代用します。 */
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbzTn5hYKEAZrx5kjPSyr3JmMmehF7utvAuqhnEqFuYkdES1syBRy2pf0kzVzSpmwqVc/exec';
  var MAIL = 'info@teko-works.jp';
  /* 不在の期間は /assets/fuzai.json に [{"from":"2027-02-10","to":"2027-02-20","back":"2027-02-22"}] の形で書く。その期間だけ、お返事の案内が切り替わる。 */
  var WHEN = '2営業日以内にお返事します。', WHEN_DONE = '2営業日以内に、ご記入のメールアドレスへお返事します。';
  function md(s) { var p = s.split('-'); return Number(p[1]) + '月' + Number(p[2]) + '日'; }
  var KINDS = [
    '職場のしおりを、母語とやさしい日本語でつくりたい',
    '手作業の仕事を、道具やアプリにしたい',
    'ロゴやウェブサイトを、かたちにしたい',
    '園や学校のしおりを、保護者の言葉でつくりたい',
    '顧問先や支援先に、紹介したい',
    'まだ決まっていない・そのほか',
    '補助の申請に添える見積書がほしい（介護）',
    '入園の案内を無料でつくる（2園の募集に申し込む）',
    '介護の現場の案内を無料でつくる（2か所の募集に申し込む）',
    '入社の日の案内を無料でつくる（2つの職場の募集に申し込む）'
  ];
  /* どこで知ったか（todoke-sekkei.md の3の12）。答えは任意。
     手紙・案内の URL に ?from=tegami のように付けると、はじめから選ばれた形で開く（キーは左の文字）。
     note や検索から来た時は、来たもとから当たりをつけて選んでおく（本人が直せる）。 */
  var FROM = [
    ['tegami', '届いた手紙・案内'],
    ['note', 'note の記事'],
    ['kensaku', '検索（Google など）'],
    ['shokai', '知り合いからの紹介'],
    ['madoguchi', '窓口・団体（国際交流協会など）'],
    ['baitai', '新聞・会報・業界紙'],
    ['sonota', 'その他']
  ];
  var guess = '';
  try {
    var q = (location.search.match(/[?&]from=([a-z]+)/) || [])[1];
    var ref = document.referrer || '';
    if (q && FROM.some(function (f) { return f[0] === q; })) guess = q;
    else if (/note\.com/.test(ref)) guess = 'note';
    else if (/(google|bing|yahoo|duckduckgo)\./.test(ref)) guess = 'kensaku';
    if (guess) sessionStorage.setItem('teko-from', guess);
    else guess = sessionStorage.getItem('teko-from') || '';
  } catch (e) {}

  var d = document.createElement('dialog');
  d.className = 'ask-dialog';
  d.setAttribute('aria-labelledby', 'ask-title');
  d.innerHTML =
    '<form method="dialog" novalidate>' +
    '<h2 id="ask-title">相談を書く</h2>' +
    '<p class="sub">はじめのご相談は、30分まで無料です。困っていることを、そのままお書きください。<span class="when">' + WHEN + '</span>ご依頼の条件は<a href="/terms/">ご依頼にあたって</a>にまとめています。</p>' +
    '<label for="ask-kind">相談したいこと</label>' +
    '<select id="ask-kind" name="kind" required>' +
    KINDS.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select>' +
    '<label for="ask-name">お名前</label><input id="ask-name" name="name" autocomplete="name" required>' +
    '<label for="ask-org">会社・団体名<small>なくても構いません</small></label><input id="ask-org" name="org" autocomplete="organization">' +
    '<label for="ask-mail">メールアドレス</label><input id="ask-mail" name="email" type="email" autocomplete="email" required>' +
    '<label for="ask-body">内容</label><textarea id="ask-body" name="body" required></textarea>' +
    '<label for="ask-from">どこで、てこを知りましたか<small>なくても構いません</small></label>' +
    '<select id="ask-from" name="from"><option value="">選ばない</option>' +
    FROM.map(function (f) { return '<option value="' + f[0] + '"' + (f[0] === guess ? ' selected' : '') + '>' + f[1] + '</option>'; }).join('') + '</select>' +
    '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
    '<p class="msg" role="status"></p>' +
    '<div class="row"><button type="button" class="close">閉じる</button><button type="submit" class="button">送る</button></div>' +
    '</form>';
  document.body.appendChild(d);
  try {
    fetch('/assets/fuzai.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
      var today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
      (list || []).forEach(function (a) {
        if (a && a.from && a.to && a.back && a.from <= today && today <= a.to) {
          WHEN = md(a.from) + 'から' + md(a.to) + 'まで不在にしています。' + md(a.back) + '以降に、順にお返事します。';
          WHEN_DONE = WHEN;
          var w = d.querySelector('.when'); if (w) w.textContent = WHEN;
        }
      });
    }).catch(function () {});
  } catch (e) {}

  var form = d.querySelector('form'), msg = d.querySelector('.msg'), formHTML = null;

  function open(kindIndex) {
    if (formHTML && !d.querySelector('form')) { d.innerHTML = formHTML; bind(); }
    var sel = d.querySelector('#ask-kind');
    if (sel && kindIndex != null) sel.selectedIndex = kindIndex;
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  function fromLabel(k) { for (var i = 0; i < FROM.length; i++) if (FROM[i][0] === k) return FROM[i][1]; return '（答えなし）'; }
  function subject(v) { return '【てこ 相談】' + v.kind + '｜' + v.name + ' 様'; }
  function text(v) {
    return '相談したいこと：' + v.kind + '\nお名前：' + v.name + '\n会社・団体名：' + (v.org || '（なし）') +
      '\nメールアドレス：' + v.email + '\nどこで知ったか：' + fromLabel(v.from) + '\n\n' + v.body;
  }
  function done() {
    d.innerHTML = '<div class="done"><h2>受け取りました</h2><p>ご相談ありがとうございます。' + WHEN_DONE + '</p>' +
      '<div class="row"><span></span><button type="button" class="button ok">閉じる</button></div></div>';
    d.querySelector('.ok').addEventListener('click', function () { d.close(); });
  }
  function bind() {
    form = d.querySelector('form'); msg = d.querySelector('.msg');
    d.querySelector('.close').addEventListener('click', function () { d.close(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = {}; new FormData(form).forEach(function (val, key) { v[key] = String(val).trim(); });
      msg.className = 'msg err';
      if (!v.name || !v.email || !v.body) { msg.textContent = 'お名前、メールアドレス、内容をご記入ください。'; return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { msg.textContent = 'メールアドレスの形をご確認ください。'; return; }
      if (v.website) { done(); return; }
      if (!ENDPOINT) {
        location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject(v)) + '&body=' + encodeURIComponent(text(v));
        msg.className = 'msg'; msg.textContent = 'メールソフトが開きます。そのまま送信してください。';
        return;
      }
      var btn = form.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = '送っています';
      msg.className = 'msg'; msg.textContent = '';
      fetch(ENDPOINT, { method: 'POST', body: new URLSearchParams({ subject: subject(v), kind: v.kind, name: v.name, org: v.org, email: v.email, body: v.body + '\n\n――\nどこで知ったか：' + fromLabel(v.from), from: fromLabel(v.from), page: location.pathname }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (j && j.ok) done(); else throw new Error(); })
        .catch(function () {
          btn.disabled = false; btn.textContent = '送る'; msg.className = 'msg err';
          msg.innerHTML = '送れませんでした。お手数ですが、<a href="mailto:' + MAIL + '">' + MAIL + '</a> へ直接お送りください。';
        });
    });
  }
  formHTML = d.innerHTML; bind();
  // 枠の外（暗いところ）を押しても閉じる
  d.addEventListener('click', function (e) { if (e.target === d) d.close(); });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-ask]');
    if (!t) return;
    e.preventDefault();
    var k = t.getAttribute('data-ask');
    open(k === '' ? null : Number(k));
  });
})();
