# てこ台帳（お客さま向け・スマホでも使う版）

- 正は `tekoworksoffice/daicho-data` の `shiken/daicho-shiken.html`。この `index.html` はその写し。直す時は、向こうを直してから写す。
- 記録・領収書の写し・数字は、ここには置かない。使う人の端末のブラウザの中と、本人の置き場（iCloud Drive、Google ドライブなどのフォルダ）のファイルだけにある。
- `ocr/`：文字を読む部品（tesseract.js 7.0.0・tesseract.js-core 7.0.0、Apache-2.0。日本語のデータは @tesseract.js-data/jpn 1.0.0 の 4.0.0_best_int）。npm の同じ版のファイルをそのまま置いた。
- `sw.js`：画面と部品だけを端末にしまう（ホーム画面から、つながらない所でも開ける）。版を上げる時は CACHE の名前を変える。
