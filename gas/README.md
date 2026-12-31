# Italy 2027｜支出・旅行情報の接続設計（GAS v3）
Derived from Morocco GAS v18 (41ff1832), using the same authenticated POST, lock, list/create/update/soft-delete and Google Sheets storage pattern. The Italy Worker forwards requests to GAS. Google Sheets stores the data. No D1 or SQLite. The v3 Italy API is independent and rejects other trip markers, incompatible schemas and invalid keys.

## 接続契約と公開手順

- GitHub Pages / PWA（src/app.mjs → src/travel.mjs）→ イタリア専用 Worker（cloudflare-expenses/src/worker.js）→ 既存の GAS ウェブアプリ → 専用の非公開 Google Sheets。画面の「GAS URL」欄には https://italy-expenses-api.ts0322.workers.dev を指定。Worker は POST の action、payload、secret を保持して中継する。
- 接続キーは文字列。画面の gasClient と GAS の validKey_ は最小8文字（JavaScript の length）。GAS は ITALY_ACCESS_KEY の設定値と完全一致を要求する。32文字以上のランダム値を推奨。キーの値は記録しない。露出時は交換する。
- healthcheck で service=italy-expenses、version=3 を確認後、list と trip の両方を読み込む。Worker の GET 成功は中継の稼働確認。healthcheck だけではシートを開かない。接続成功と支出の永続化は別に判定する。
- GAS コード更新時は GitHub と対象エディタを照合し、保存後に「デプロイを管理」→ Worker の転送先と同じ ID → 編集 →「新バージョン」→「デプロイ」。既存 URL を維持する。プロパティ値だけの変更は再デプロイ不要。Pages 更新、GAS 保存、GAS 公開はそれぞれ独立。公開版番号と確認日時を非公開台帳へ記録する。

## IT06 / IT07 障害記録（2026-12-31）

画面の最小長を32から8へ変更したが、GAS に expected.length<32 が残った。正しい8文字でもシート参照前に拒否された。従来の画面は Worker の HTTP 400 本文を読む前に一律「接続に失敗しました」と表示。40文字の正常系試験とダミーキーの拒否試験では不一致を検出できなかった。入力ミスやキャッシュと早期に断定し、利用者に再入力・再設定を繰り返し依頼したことが復旧を遅らせた。

対応は画面のエラー処理修正（58c1f9f）、GAS 最小長の統一（9e46836）、境界値試験追加（823a287）。転送先 ID が一致する実エディタでも修正を保存し再読込で確認。利用者が接続成功を報告。最終公開版番号、実支出の登録・再読込・3人精算はこの報告では未確認。

再発時は src/travel.mjs の送信前エラー、Worker の転送・応答、GAS の認証、シート読取を順に区別する。認証拒否なら公開先 ID・稼働版・最小長・プロパティ名を先に確認する。設定値の共有は求めない。通信エラーなら HTTP 状態と安全なエラー分類のみ記録する。認証後の読取エラーなら設定 A1、列見出し、旅行情報の形式を調べる。

## 新規複製時の初期構築（既存環境の障害対応では再作成しない）

1. Create a **new private** spreadsheet, never copy the Morocco live file or its expenses. Tab 設定, A1 = ITALY-2027; tab 支出データ, row 1 exactly:
旅行ID | 支出ID | 日付 | 支払者 | 費目 | メモJSON | 通貨 | 金額（最小単位） | 負担A | 負担B | 負担C | 負担方式 | 円換算レート | 円換算額 | 作成時刻 | 更新時刻 | 状態 | 版
2. Optional tab 旅行情報: A1 label; A2 JSON object with days and bookings arrays, items containing title, detail, optional date (yyyy-mm-dd); enter personal information only in private Sheet. Do not publish/share publicly.
3. Create a new Apps Script bound to that spreadsheet. Copy コード.js and appsscript.json. In Script Properties set ITALY_SHEET_ID to the new sheet ID and ITALY_ACCESS_KEY to a fresh high-entropy random key (minimum 8 characters, 32 or more recommended). Do not log this or commit it. Never reuse the Morocco deployment or key.
4. Deploy as web app using execute-as-owner. Access must support the intended 3 travelers; the existing connection-key pattern is enforced in GAS before any data access. Verify real auth refusal, healthcheck, CRUD/readback and CORS from GitHub Pages with synthetic records before entering any private data. Do not deploy anonymously unless the key-controlled access configuration is approved; if Google account access is preferred, test cross-origin behavior before making any change.
5. On the Italy Pages UI, use the Italy Worker URL and a dedicated key. Credentials and trip data live in browser memory, not local/session storage or the service worker. Demo data is not silently synchronized. During an unresolved network write, retry without modifying the form to reuse the registration ID.
6. The browser shows balances by original currency. GAS preserves the EUR/JPY conversion rate and rounded JPY equivalent at registration. Receipt uploads/AI, offline write queue, persistent key and verified production data registration are not yet connected.

## 7日認証保持（20261231-7）
- v3 healthcheckに sessions:true を追加し、既存の接続キー認証を維持。ブラウザが32バイトのランダム値を生成し、キーで認証した sessionIssue にのみ登録可能。Script PropertiesにHMAC由来の識別子と期限のみ保存し、7日固定/最大32端末。キー変更で全旧セッション失効。sessionRevokeで個別失効。期限超過・不正トークンはシートアクセス前に拒否。新DBや権限追加なし。
- 端末で明示的に保持を選択した場合に限りブラウザ localStorage にトークンと期限を保存。元のアクセスキーと旅行・費用データは永続化しない。GitHub Pages同一オリジンの他アプリからも保存領域へアクセスできるため、信頼できる端末・アプリのみ使用。旧GASならメモリ接続のみ。ネットワーク断時のログアウトは端末消去のみでサーバー無効化未確認と表示。
- 参加者表示名は端末内で保存・消去。ID A/B/C やデータ契約は変更しない。
