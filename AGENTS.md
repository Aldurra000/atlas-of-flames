<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- All fire data flows through the zustand store in `src/lib/fire/store.ts`; views derive from it so date/country/filter changes sync everywhere.
- DataLoader serializes daily live RPC requests across configuration changes; refresh replaces records atomically and retains the previous dataset on failure so views never mix retrievals.
- Automatic refresh uses one open-app timer and the store refresh action; refresh preserves the selected date and playback to avoid resetting exploration.
- NASA FIRMS is fetched only via `src/lib/fire/firms.functions.ts` using server secret `FIRMS_MAP_KEY`; never call FIRMS from the browser (keeps the key secret).
- Demo (synthetic) and live datasets are never mixed; demo mode always shows the DEMO banner.
- The 3D globe (`src/components/fire/Globe.tsx`) is lazy-loaded behind ClientOnly because three.js needs the browser.
- Analytics (anomaly, priorities) live as pure functions in `src/lib/fire/analytics.ts` and are covered by `src/test/fire.test.ts`.

- Retrieve complete daily NASA CSV responses through one RPC per day without FRP sampling; transport compact CSV rather than expanded record objects to avoid serialization limits, and track returned rows separately from validated loaded records.
- Historical indices and timeline bars derive from attribute-filtered store records; incomplete samples cannot supply anomaly baselines.
- Start in live mode and only label NASA as live after a successful dataset load; explicit demo selection never silently substitutes for failed live requests.
- Long-term history comes from NASA FIRMS public yearly country archives via `src/lib/fire/archive.functions.ts`, summarized server-side to daily aggregates (files are too large to ship as rows); pure logic lives in `src/lib/fire/archive.ts` with `src/test/archive.test.ts`.
- MODIS and VIIRS archive series are shown per sensor and never spliced; harmonization collapses detections onto a shared daily grid, and long-term trends use a single sensor for consistency.
- Alert rules are pure functions in `src/lib/fire/alerts.ts` (tested in `src/test/alerts.test.ts`); CRITICAL is reserved for official feeds, so it is never generated while none are integrated.
- Emergency contacts live in `src/lib/fire/emergency.ts`, independent of the satellite feed; each entry needs an official source URL and verification date — never guessed numbers.

- Multi-hazard records use `src/lib/hazards` and an independent zustand store; keep FIRMS pixels separate from curated-event counts to avoid false unique-disaster totals.
- Public EONET and USGS reads use server functions with validated 1–90-day ranges and per-source status; report source caps and never fabricate missing event positions; polygon markers use a labelled source boundary vertex and simplified source outer-ring outlines.
- The existing lazy-loaded globe accepts optional disaster events and filtered FIRMS records; reuse it in every monitoring view instead of maintaining a second renderer.
- AI insight calls use the generated AI Gateway SDK contract inside server handlers and only run on explicit user action; prompts receive displayed evidence and do not claim prediction.
- Governorate controls are camera navigation only until verified administrative boundaries are integrated; never infer governorate totals from nearest capitals.
