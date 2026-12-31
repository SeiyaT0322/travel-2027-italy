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
