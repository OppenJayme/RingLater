# Project status

## Phase 0 complete / Phase 1 blocked on live validation

- Empty local workspace and empty public GitHub repository verified: OppenJayme/RingLater.
- Existing Ponytail and TDD skills inspected; project-scoped skills installed selectively. See docs/SKILLS.md.
- Built a WXT Manifest V3 feasibility extension with a consent-gated one-time alarm, exact recipient verification, persistent claims, local evidence, emergency stop and light/dark popup.
- 23 unit tests pass. TypeScript, ESLint and production build pass.
- [GitHub Actions run 1 passed](https://github.com/OppenJayme/RingLater/actions/runs/52139639602) for implementation commit `a019369`: clean install, unit tests, typecheck, lint, formatting, production build, Chromium fixture integration and ZIP packaging. Inspection found the uploader skipped the hidden `.output` directory. The workflow now explicitly includes that directory and fails if no archive is found; artifact availability must be verified separately.
- Production extension installed and launched in isolated Chromium. Browser integration passes against synthetic Messenger fixtures with a mocked tab-opening boundary and blocked Messenger DNS: actual alarm delivery, gesture-free fixture click, wrong-recipient refusal, no replay, stop and popup persistence.
- Local installable archive: `.output/ringlater-0.1.0-chrome.zip`. This is a feasibility build, not a release or store publication.
- README, actual popup screenshot, architectural decisions, validation matrix and case study added. GitHub Actions checks source and uploads a test archive; no store/release publishing is configured.
- Four high-severity development dependency advisories remain through WXT's HTML parser dependency chain; npm reports no compatible automatic fix. Runtime bundles do not include those packages.
- Full application development remains gated. The ~20-second ringing / bounded retry target is recorded and deferred until status/hang-up validation.

## Real browser evidence — 2026-12-28 Asia/Singapore

- Authenticated Messenger conversation loaded after initial loading state.
- Approved recipient verified against conversation URL and exact visible heading.
- One approved native DOM click on `Start a voice call` opened a separate `Messenger call` window.
- The window displayed **Please allow microphone access** and remained loading. It was closed to end the test.
- Browser instrumentation reported `navigator.userActivation.isActive === true` at dispatch. This test does **not** establish gesture-free calling.
- Ringing, delivery, answer, decline, automatic hang-up, minimized/inactive operation and extension-alarm call initiation remain **unverified**.
- Recipient identifiers, call URLs, nonces and raw traces are intentionally excluded from public source.

## Next validation gate

1. Install the built unpacked extension in a controlled browser profile signed into Messenger.
2. User grants Messenger microphone permission through the browser's normal permission UI.
3. Obtain approval for another limited test; the previous single-call approval was consumed.
4. Run an inactive-tab alarm probe and inspect the recorded user-activation flags and actual call UI.
5. Validate ringing, answer, decline and end-call controls before implementing a configurable ~20-second ring / bounded retry loop.
6. Test minimized, locked, sleeping, restarted and offline environments. Record each result independently.

## Alternative if platform blocks unattended calling

Use scheduled local reminders that open the verified conversation for a user-initiated call. If unattended wake-up is essential, use a recipient-side alarm with their agreement. Neither is represented as automatic Messenger calling.
