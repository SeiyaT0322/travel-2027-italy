# Italy MVP progress — 2026-12-29
- IT01: Morocco layout CSS reused; expanded responsive travel UI and GAS-mode connection screen.
- IT02/04: synthetic itinerary and booking view; authenticated Sheet read implementation. Real information is not in the public repo; private entry pending actual connection.
- IT03: Europe/Rome clock and Today view implemented. Real browser confirmation pending.
- IT05: three-person integer-minor-unit custom/equal expenses, list/create/edit/delete, per-currency settlement; EUR/JPY conversion on GAS; 11 new Node tests passed including server authorization, trip marker, validation, idempotence, version check and formula-safe memo. Existing nine logic tests retained.
- IT06: dedicated GAS source ported from Morocco 41ff1832. Connection key guarded before Sheets access, no persisted credentials. Live GAS deployment and actual validation pending.
- IT07: existing PWA updated; cache only public assets. Browser test prepared; local Chromium binary absent.
- IT08: trial Pages publication pending actual deployment and URL verification. No private trip data in public code.
- Progress spreadsheet created and read-back verified; see external artifacts below.
- No Morocco changes; no paid resources; no Cloudflare, new database, shared core. Earlier SQL/API prototype superseded and is not a deploy target.

## 2026-12-29 — verified external artifacts
- Native Google Sheets: independent progress tracker (10 tasks, read-back verified) and separate Italy storage workbook (owner-only permissions, trip marker and 18 column headers verified).
- Actual travel data registered only in private storage: 7 itinerary records and 3 booking records, source flight image checked and hotel confirmation carried forward. Readback verified. No private identifiers or exact trip data copied into this public repo.
- GAS editor launch from the new storage workbook initiated but browser request timed out before project ID or code save could be confirmed. Resume from the existing spreadsheet Extensions > Apps Script, check whether project exists before creating another. No live deployment or connection claimed.
- GitHub browser Pages settings was logged out (404). Connector can write code and reports admin, but offers no Pages settings endpoint. Publish from dev/italy-mvp root once GitHub browser is authenticated; verify public demo without real data.
- Single-file synthetic offline trial saved to Library as fallback (no PWA or actual backend connection); syntax checked but browser testing pending.

## 2026-12-29 — continuation verification
- Retrieved the existing standalone HTML from Library (36,045 bytes). Node syntax check passed; eight additional assertions on its actual inline code passed (EUR/JPY minor units, equal split rounding, custom balances, mixed currency totals, mismatched sum, blank amount, invalid GAS host).
- Chromium is installed in the current runtime, but both local file and localhost test navigation returned ERR_BLOCKED_BY_ADMINISTRATOR. No browser UI test passed; no further navigation retries.
- Connected browser requires originating browser context; current session cannot control it. No Apps Script or Pages settings write endpoint available in current connectors. GAS project status and Pages publication remain unverified. No new project, private data write, or paid resource created.

## 2026-12-31 — content parity release 20261231-3
- Base ae9dbe8c; Italy-only changes, Morocco read-only reference (main index sections). Actual itinerary and booking records remain in the existing private Sheet; no backend or authorization changes.
- Corresponding content: trip summary, airfare/rail, accommodation, day calendar, itinerary, local information + budget, history/culture, 19 attractions, 11 dining candidates, 15 souvenirs with filter, 71 packing items, tour arrangements, expenses. Public guide sources and official visit links; price estimates marked planning-only. Calendar preserves source-local airport times, does not invent timed appointments. Pending: detailed time-axis/zone switch, per-hotel verified amenities/reviews, AI chat and authenticated production/mobile validation.
- Packing persists strictly allowlisted generic checkbox IDs locally; no private bookings or credentials stored locally. Existing 3-person expense path unchanged.
- New guide tests: navigation parity, content counts, booking partition, calendar ordering, budget, packing privacy, precache, private data exclusion. Publish through existing Pages workflow after validation.

## 2026-12-31 — timeline and hotel details 20261231-4
- Parity additions: 24-hour calendar with Italy/Japan time toggle, exact-offset trip events, tap details, unconfirmed point markers; hotel detail cards for authenticated nested booking metadata; local guide keyword search (not generative AI); three session-only expense display names without changing payer IDs or stored expenses.
- Actual itinerary and hotel detail values remain exclusively in the existing private Sheet. No GAS/Worker/authentication changes, no new database, no Morocco modifications. PWA versioned asset cache only.
- Remaining: true AI assistant and server-managed seven-day authentication; authenticated mobile end-to-end review. Do not persist raw access keys for parity.

## 2026-12-31 — photo and detailed guide release 20261231-5
- Base ca48e3a3. All 19 attraction and 11 dining cards enriched with public Wikimedia Commons thumbnails, individual photo captions, creator/license/original file links, visit duration and viewing/route tips, restaurant order/service notes and source links. Dining imagery: four venue-specific images and seven explicitly labeled illustrative dish images. Thumbnails are lazy-loaded external public resources; connection/offline availability depends on provider; source link remains available on each card. No paid API, no photos or identifiers from the private itinerary. Price estimates kept separate from current menu prices; opening hours are reference only.
- No changes to authentication, Worker, GAS, private trip data or expense settlement. Remaining true AI, seven-day auth, persistent display names and authenticated iPhone review; do not store raw access key.

- Follow-up 20261231-6: published Chrome check identified two unavailable resized images (Sorbillo and fried pizza). Replaced their thumbnail URLs with verified original Wikimedia files; browser loads them lazily and displays at card size. Remaining 28 rendered in the first published check. Prior source/license credits retained.

## 2026-12-31 — final parity 20261231-7
- Base 112835f3. Added opt-in opaque seven-day GAS session issue/check/revoke with expiry, rotation invalidation, bounded script properties and old-key fallback. No raw key persistence/DB/schema change. Shared GitHub origin storage risk disclosed in UI. Participant nicknames saved on device with clear operation; underlying numeric IDs unchanged. Local question/answer assistant from the authenticated itinerary or published guide; explicitly not generative AI, no external private data or extra AI charges. ChatGPT link requires manual text input. True embedded generative AI requires separately verified no-charge backend, not marked complete. Actual iPhone test requires user's device.

### 2026-12-31 画面構造差分の解消（20261231-9）
- モロッコの5タブ下部固定ナビ、ホーム3列タイル、予約・日程・支出の専用画面、青アクセント、Today現地・日本時計と日付切替を移植。イタリア版のみ変更。
- 旅行者名の順序は非公開旅行情報JSONの participants 配列。認証後にのみ返すGAS対応を用意。支出者ID 0〜2 は不変、実名前は公開ソース・端末保存に書き込まない。
- 48件 Node検査合格。実機・本番認証は別記。生成AI接続は未完であり、掲載情報からの応答のまま。

### Information-depth audit 20261231-10
Reference Morocco index blob 1211753e; Italy baseline bdda2cbd. Summary map/route, day plans, 20 hotel equipment fields, cost categories, culture walk-through, souvenirs 77 vs 15, tour inclusion matrix identified. Added public candidate routes and seven model itineraries (not booked), 20-item hotel inquiry checklist (not verified per hotel), eight cultural explanations, six budget categories and preparation, five arrangement categories, 62 additional souvenir candidates with illustrative planning allowances (not observed prices). Existing 19 attractions, 11 dining, 71 packing and private trip unchanged. Static checks: 77 souvenir cards, unique IDs, existing guide cards unchanged, no private names/dates. Remaining: individual hotel equipment evidence and separate review pros/cons, actual itinerary assignment after confirmation, facility opening/closure/fees, venue-specific restaurant images and additional restaurant, verified souvenir prices/photos, actual paid/included amounts, generative AI and authenticated iPhone verification. Node suite not rerun in current context. No Morocco changes or paid service.

### 2027-01-01 — private itinerary and hotel detail parity
- Compared Morocco hotel accordion (20 fields, review split, maps) with Italy. Private Sheet: nine days, eight bookings, eight timed events preserved; eight day route notes, three sets of twenty amenity fields, positive/negative review notes, public sources. Unknowns explicitly labeled; no private itinerary in source. Generic authenticated hotel card now renders fields, review split and map/official/photo links; versioned cache updated. Static readback pending; authenticated mobile and full Node suite not yet verified. No Morocco changes or paid service.

### 20270101-2
13 attraction information updates; 77 souvenir entries with purchase-area, photo-search and price-search links; 11 restaurant photo/menu search links; Da Michele dated secondary menu price. No new image embeds or verified 77 product prices; hotel photos and booking originals remain pending. Static checks passed, full Node and authenticated device tests pending. No private data or Morocco changes.

### 20270101-14 • D04 / D16 / D19
Base dev/morocco-direct-rebuild 30c22b2bb62f94dfaab18c59db41ba423bc5f0c8. 53089423312 verified -13. Port schedule.js calendar DOM and expenses.html controls, category, payer and daily charts. Italy buildTimeline, GAS schema, three-person settlement and storage unchanged. Scope charts and entries only. Added synthetic mobile checks. Live authentication, full device parity and remaining content pending.

### 20270101-15 • D02/D03
Base f7ca8cf551d0e7aaf39b35cc156699b49f8a0192. Live -14 authenticated read succeeded. Fix pre-trip next-day double tap using displayed index. Add summary map, linked day rows, nightly lodging and guide photos. Browser checks include logout clearing. GAS, data schema and settlements unchanged. Live -15 verification pending.

### 20270101-16 • D15/D17/D18
Base 165671137eebf9465f7127c643dc681d34482a15. Auth-only booking costs use explicit totals only, no posting or inferred payment. Journal JSON import into memory, no network or overwriting. Date and rail guide lookup, no remote model. Synthetic UI, privacy and aggregation tests. GAS and three-person balances untouched. Shared server journal, photo storage and missing receipts remain pending.

### 20270101-17 • D01 D02 D16 D19
Source travel-2026-morocco@75c4d83aec018c577aa40d8f7df44566239100d4. Target dev/morocco-direct-rebuild@fe4e141f0f4d97f31f5138fe2d761fff117ba13a. Reuse original header, theme, language control, home/booking menu order and SVGs, TODAY carousel frame, expense category and radio pickers. Replace destination content, use the existing three payers and nine Italy categories; keep manual shares, GAS contract and session boundaries. No source travel or credential data copied. Browser comparisons guard layout and controls. Remaining: compare page bodies, diary and AI, authenticated device review.

- Original guideCity / guideCards wrappers, packing group counts, souvenir filter logic, travel assistant form, culture timeline and daily tour matrix. Keep 77 Italy items and 71 packing choices. Restored tour and expense nav links caught by initial gate. Tests include logout clearing all private tour rows.

### 20270101-18 • D17
Source journal.html, journal.css, journal.js from Morocco, adapted to Italy 3-person identity and authenticated dates. Reuse date buttons, day plan, album tabs, filters, image grid/viewer and local ZIP. No remote image or diary storage. In-memory files cleared on logout; archive includes originals and may retain position metadata. Test only synthetic images. Base 7e44fa0f85c3b807454b71ebec8c859bd58a6efc.

### 20270101-19 • IT05/IT10/D16
Base 9f4a74472f8bba8cfa8ff0f2cadd1c36b3fa294d (dev/morocco-direct-rebuild). Render Morocco expenseScope/splitChoice and receipt preview. Personal rows remain visible to the travel group. Use existing GAS v3 custom shares [100% to payer], plus [IT19:P:-] memo header, or validated Drive file ID in place of '-'. Ordinary shared rows keep plain text. Skip personal amounts in totals, charts and settlement; require both the marker and matching shares. The 400-character budget includes the header. Validate save echo, do not invent an ID on retry. No server, shared-sheet schema, grant or Morocco changes. Original photo remains tab-local unless downloaded. Link references existing Drive file; no permission changes, image upload, OCR or persistent offline queue. Run GAS mock and browser create/edit tests with synthetic data.

## 20270101-20
Use the Morocco nine-column expense table with Italy's existing share, receipt and edit controls. Show read-only whole-yen instructions across all shared expenses, separate from filtered views. Never record transfers or count missing conversions as zero. No backend changes.

## 20270101-21
Separate the filter note from settlement transfers and avoid reporting zero debt before connection. Verify both UI regions in mobile Chromium.

## 20270101-22
Added an authenticated route sweep covering itinerary, reservations, all reservation subpages, five guide pages, packing, journal, search, expense register/overview and print. The sweep asserts each route renders with authenticated data and no disconnected-state banner. No GAS or schema changes.

## 20270101-23
Port original four sliders, seven preparation checks, hotel checklist, culture wrapper and persistent theme. Italy uses a manual EUR rate and three-person totals independent of settlement. Add a private user-initiated JSON round trip for photos with comments and diary drafts. No automatic server synchronization. Verify route-specific visibility including the actual print button and visible disconnected prompts. Keep GAS and permissions unchanged.

## 20270101-24
Restore Morocco expense completion dialog and live split preview using the Italy currency parser. Test shortfall and matching totals, then both post-save actions for synthetic records. No new services or changes to actual expenses.


## 20270101-25
原本 travel-2026-morocco@75c4d83aec018c577aa40d8f7df44566239100d4 から画面再構築。旧版は archive/italy-20270101-24 に保全。イタリア用掲載情報、既存GAS、端末保存、3人精算を継承。原本の個人情報・接続先は除外。

## 20270101-26
25版公開 run 53132847002。日別概要を時刻表用の最小幅から分離。原本の種別色を適用し、全公開画面と認証後日程の393px幅を検査。

## 20270101-27
原本の宿泊カードから本文を除いたテンプレートを使用。日付順・初期開閉・口コミ・設備・重複一覧を修正。観光・食事の見出し、日別注記、概要、航空券リンクを修正。認証後に原本と子要素の順序と開閉状態を比較し、主要12区分の原本側クラスの不足候補を記録。

## 20270101-28
27版 run 53133944750 合格。お土産77件を品名・購入地・予算の行に変更。写真・出典・購入リンクを詳細に保持。現地情報の支払表、既存天気データによる都市別気温、歴史文化の都市カードと参考資料、手配表の導線を復元。


## 2027-01-02 | IT06, IT07, D17
- Journal CSP permits the same two GAS hosts as booking. Keep v3, the existing session and expense sheets. Offline code refresh uses canonical URLs without saving arbitrary query parameters.
- Reuse the Morocco journal dialog and styles. The local viewer clears on hide, close, account change and after five minutes. Comments are encrypted and travel with a backup. Existing photos without comments remain readable. Identical IDs with changed contents are rejected.
- Staging only. Include gas/album-extension.gs alongside the four existing candidates after comparing the live project. Configure ITALY_ALBUM_FOLDER_ID to a dedicated empty owner-only folder separate from originals and receipts. Leave ITALY_ALBUM_ENABLED unset until participant authorization and tests are complete. Set to 1 only after review. Disable by clearing the flag. Never provision another project.
- Manual snapshots, 30 per group, one encrypted photo up to 2 MB plus comment per request. No automatic propagation of later changes. All authenticated trip members with the photo passphrase can download and request removal. Removal moves the matching snapshot to Drive trash. No permission changes. Review membership and remaining Drive space before enabling.
- Pending owner deployment, authenticated device checks, offline reinstall/refresh and multi-device tests. Test synthetic records only. Restore the previous deployment version on regression.

## D04 / IT07
Calendar header and timeline now share the actual nine-day column count. Tap or press Enter on a slot to read its timing in the current timezone. SAVE_GUIDE refreshes canonical script entries as well as versioned requests. Synthetic DOM and cache tests cover timezone rollover and stale offline modules. Physical screen and network tests pending.

## 2027-01-02 | D05, D07, D09, D12, D18
- Match the nine public day summaries to the existing travel times. Distinguish confirmed travel from suggestions, add public map and operator links, luggage limits, transfer reminders and local phrases. Preserve checklist indices.
- On-device guide lookup uses public cards and day notes only. Rank date and destination matches and expand the selected entry. No API, new storage, booking identifiers or private data.
- Check the dates, search ranking, source links and retained controls. Pending phone layout, external timetable and day-of-service checks. No production GAS or expense changes.


## 2027-01-02 — IT04 guest booking read-only candidate
- Baseline 03f9b4e; independent guest PIN scope, persistent global five-failure budget, 12h token, allowlisted booking fields/originals. Existing expense connection unchanged; no private data or keys in GitHub.
- Owner setup and deployment procedure: docs/guest-booking.md. Public endpoint configuration remains null until the existing verified GAS deployment is updated; old public overview stays operational. Live GAS/guest-device verification pending.
