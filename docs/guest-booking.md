# 同行者向け予約専用認証（IT04） — 2027-01-02
## 現状
GitHub候補。既存本番GASの実ソース・デプロイID・OAuthは未確認。新規GASを作らない。既存支出管理・3人精算・PWA・従来認証を維持。公開設定は初期値 null（無効）で、従来画面ロックと公開概要はそのまま。以前の画面ロック検証値は公開済みで総当たり可能なので、同じPINを非公開予約認証に使わないこと。
## 仕様
- 管理者が一度だけ既存GASを設定。同行者はアプリURLと新しい4桁のみ。支出管理の従来接続キーは予約側に渡さない。同行者の支出管理認証は従来どおり。
- HTTPS POSTでサーバー照合、独立したHMAC鍵とPIN検証値、128bit以上のランダム鍵、256bitの端末セッショントークン。tokenのHMACだけをScript Propertiesに保存。12時間、最大8セッション。同一ブラウザのsessionStorageのみ。PIN・実予約内容・接続キーを公開リポジトリやブラウザ永続記憶へ保存しない。
- 失敗は全端末で累積5回まで（永続化・ScriptLock）。その後は管理者がエディタで解除するまで新規解錠停止。公開4桁ゆえの総当たり防止と引き換えに第三者の意図的ロックアウトが可能。既存有効セッションと支出には影響なし。4桁は高強度パスワードではない。
- guestBookingUnlock/Trip/Original/Revoke以外は既存認証。旅行情報の予約分類に限定、PIN検証行・日程・未承認添付・Gmail/Driveフォルダリンクは返さない。原本は別途既存のファイル単位許可と所有者限定フォルダ検証に合格するもののみ。原本機能を自動有効化しない。
- endpointは公開ルーティング情報であり、認証キーではない。公開できるのは確認済みイタリアGAS /exec URLのみ。変更・削除・精算権限はゲストには付与しない。
## 管理者の一回限りの本番作業（エディタの既存プロジェクト）
1. 既存の旅行用スプレッドシート → 拡張機能 → Apps Script。現行デプロイID、ソース、マニフェスト、プロパティ、権限、直前正常版を保存（秘密値をチャットやGitHubに出さない）。docs/gas-existing-deployment-preflight.md 参照。
2. 現行ソースとの相違を照合。guest-booking-extension.gs を追加。既存 doPost の JSON parse・Script Properties取得直後、既存キー認証前に、staged-receipt-v3.gs の「Only the exact guest actions…」から始まる分岐のみ統合（現行全体を候補で上書き禁止）。既存の trip_/spreadsheet_/json_/safeError_ と originalRead_/originalEnvironment_ の互換を確認。未実装の原本拡張は別途審査し、原本フラグはOFFのままにする。
3. Apps Script のプロジェクト設定 → スクリプトプロパティに ITALY_BOOKING_GUEST_SETUP_PIN を作成し、以前の画面ロックと異なる新しい4桁を入力。エディタで configureBookingGuest を選択して実行。入力プロパティは削除、検証値と独立鍵が保存され、ゲストは無効のまま。値をログ出力しない。鍵と検証値のプロパティを共有しない。
4. 管理者限定の既存テスト経路で合成データによる試験と、旧健康確認・セッション・支出CRUD・3人精算の回帰。設定を確認後、既存デプロイの編集で新版へ（URL・実行者・既存アクセス範囲保持）。新規デプロイ・課金なし。現行アクセス範囲で非ログインPOSTができない場合はここで停止し、権限拡張を勝手に行わない。
5. 非公開原本の許可・共有範囲を確認してから ITALY_BOOKING_GUEST_ENABLED=1 を設定。確認済み既存 /exec URL だけを src/guest-booking-config.mjs の GUEST_BOOKING_ENDPOINT に設定し、CI合格後に公開。接続キーは不要・禁止。
6. 管理者が同行者端末と同等の未接続環境で新PIN→予約詳細、誤PIN拒否、期限、ゲストから支出操作不可を確認。実支出は変更せず読み戻し、原本の許可範囲・共有先を確認。既存の支出認証は従来どおり。
## 切戻し
ITALY_BOOKING_GUEST_ENABLED=0 にすると即時ゲストAPI停止。設定ファイルを null に戻す。既存GASの前版への切戻しは必要時のみ。失敗回数は owner editor の resetBookingGuestAttempts で解除（公開APIなし）。新PINへの再設定は configureBookingGuest で旧ゲスト鍵・トークン失効。既存支出セッションには触れない。
## 完了条件
候補のCI・静的公開と、実GASへの安全な統合・本番認証・既存精算回帰を分ける。管理者の実GAS接続未確認中、本番ゲスト機能は無効のまま。
