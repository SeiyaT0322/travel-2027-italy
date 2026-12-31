# Travel app parity audit

Baseline: travel-2026-morocco. Target: travel-2027-italy. Static HTML audit, 2026-12-31.

- Baseline sections (13): travelBot, summary, flights, hotels, schedule, days, basics, culture, facilities, restaurants, souvenirs, packing, tour-included.
- Target sections (18): today, summary, flights, rail, hotels, schedule, days, booking, basics, culture, facilities, restaurants, souvenirs, guideSearch, expense, packing, tour-included, connect.
- Baseline-only IDs: travelBot. Check functional equivalent, not merely ID equality.
- Target-only IDs: today, rail, booking, guideSearch, expense, connect. Preserve useful extensions.
- Hotel rendering: baseline static HTML; target authenticated data. Separate public-safe facility information from private itinerary and reservation details; do not publish personal data, exact personal movements or credentials.
- Remaining: compare scripts, navigation, itinerary, expense, packing, language, offline and AI behavior; verify mobile, authenticated and anonymous flows before release. Preserve three-person settlement and existing private data. No changes to baseline.

Static check: both HTML documents contain unique section IDs: PASS. This is not a full regression test.
