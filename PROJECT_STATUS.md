# Project status

## Paused at user request — resume next session

- v0.1.2 source is pushed at `29f873b`. [GitHub Actions run 6 passed](https://github.com/OppenJayme/RingLater/actions/runs/52150863007); downloadable artifact ID `17992755888` is verified. Local package: `.output/ringlater-0.1.2-chrome.zip`.
- 37 unit tests, typecheck, lint, formatting, production build, normal-popup protection regression and both origin browser fixtures pass. End-on-answer and termination recording pass in simulated windows.
- Two controlled calls in this implementation session were separately approved. First exposed the answered heading and End call control but ended before guarded hang-up. The additional call showed Calling…, then Call ended with no observer events; no answer or automatic hang-up was confirmed. Both approvals are consumed. No retries occurred.
- The signed-in browser's native Load unpacked folder picker could not be controlled with available tools. The additional call used the exact extracted production observer body with a test-only authorization callback in its verified call window; this did not exercise the packaged background/window binding. Ignored `output/` holds the temporary probe builder and generated source, with no committed recipient identifiers.
- On pause, the call had already ended and its window was closed. No active call or scheduled task was left by these manual probes.
- Next: install/reload v0.1.2 in the user's Brave profile, keep Facebook microphone and popup permissions allowed, then obtain renewed approval for one controlled answered call. Verify history transitions to answered and confirms the automatic End call action. Real inactive-tab popup binding and live immediate hang-up remain unverified. Do not start another call automatically on resume.

## Phase 0 complete / Phase 1 blocked on live validation

- Empty local workspace and empty public GitHub repository verified: OppenJayme/RingLater.
- Existing Ponytail and TDD skills inspected; project-scoped skills installed selectively. See docs/SKILLS.md.
- Built a WXT Manifest V3 feasibility extension with a consent-gated one-time alarm, exact recipient verification, persistent claims, local evidence, emergency stop and light/dark popup.
- 37 unit tests pass. TypeScript, ESLint and production build pass.
- [GitHub Actions run 3 passed](https://github.com/OppenJayme/RingLater/actions/runs/52139984976) for source commit `6259d6a`: clean install, 23 unit tests, typecheck, lint, formatting, production build, Chromium fixture integration and ZIP upload. The downloadable `ringlater-feasibility-chrome-mv3` artifact was independently verified (artifact ID `17987982784`). The initial hidden-directory upload issue is fixed.
- Production extension installed and launched in isolated Chromium. Browser integration passes against synthetic Messenger fixtures with a mocked tab-opening boundary and blocked Messenger DNS: actual alarm delivery, gesture-free fixture click, wrong-recipient refusal, no replay, stop and popup persistence.
- Local installable archive: `.output/ringlater-0.1.2-chrome.zip`. This is a feasibility build, not a release or store publication.
- README, actual popup screenshot, architectural decisions, validation matrix and case study added. GitHub Actions checks source and uploads a test archive; no store/release publishing is configured.
- Four high-severity development dependency advisories remain through WXT's HTML parser dependency chain; npm reports no compatible automatic fix. Runtime bundles do not include those packages.
- Full application development remains gated. The ~20-second ringing / bounded retry target is recorded and deferred until status/hang-up validation.

## Real browser evidence — 2026-12-28 Asia/Singapore

Version 0.1.1 accepts Facebook `/messages/e2ee/t/ID` and `/messages/t/ID` links, preserving the Facebook destination. URL validation, narrowly matched content-script injection and message sender validation cover both providers' origins. No Facebook live test call was performed; real Facebook selectors and calling remain unverified. Both origins are DNS-blocked in fixture tests. Reinstall/reload the unpacked extension and approve the added Facebook host permission to test this build.

- Authenticated Messenger conversation loaded after initial loading state.
- Approved recipient verified against conversation URL and exact visible heading.
- One approved native DOM click on `Start a voice call` opened a separate `Messenger call` window.
- The window displayed **Please allow microphone access** and remained loading. It was closed to end the test.
- Browser instrumentation reported `navigator.userActivation.isActive === true` at dispatch. This test does **not** establish gesture-free calling.
- Ringing, delivery, answer, decline, automatic hang-up, minimized/inactive operation and extension-alarm call initiation remain **unverified**.
- Recipient identifiers, call URLs, nonces and raw traces are intentionally excluded from public source.

### Follow-up after microphone permission

- User confirmed microphone permission and renewed approval for one test. Browser permission query confirmed `granted`.
- Reverified the approved conversation and exact recipient heading. Dispatched one native click after a seven-second delay; `navigator.userActivation.isActive` was **false** at dispatch.
- Messenger opened a call window and displayed **Calling…**, then **Call ended**. The ended window was closed. No redial or retry was performed.
- This verifies script-triggered call startup without transient activation in this configuration. Recipient ringing, answer/decline classification, timed hang-up, inactive/minimized operation and the extension-alarm path remain unverified. The call ended without an observed reason; do not classify it as unanswered.
- User confirmed the recipient device **rang but was not answered**. This is user-reported evidence, not automatic status detection. The second single-call approval is consumed.

## Next validation gate

### Answer detection and immediate hang-up — v0.1.2

User confirmed a Brave call worked after allowing Facebook popups and that the recipient answered. They then explicitly requested immediate hang-up once answered. One further approved controlled Facebook call exposed **In call with {exact recipient}** and an enabled **End call** button. The call ended before the assistant's guarded end action could run; that action refused to click after the answer/control disappeared. No successful live automatic hang-up is claimed. This single-call approval is consumed.

v0.1.2 implements an exact-heading answer detector and one-time End call dispatch, limited to a verified opener/origin/bound popup for RingLater's active probe. The observation expires after two minutes. Answered, end-button dispatch and observed call termination are recorded separately in local state/history. No repeated call attempts are introduced. English UI and browser popup/microphone permission remain required. Both Messenger and Facebook browser fixtures pass: correct answer triggers one hang-up and confirms termination; calling, wrong-recipient and unrelated windows stay untouched. The fixture conversation is activated before opening the simulated popup so Chromium assigns its opener correctly. Actual inactive-window binding and live automatic hang-up still need an approved test of the built extension.

### Brave report and popup-test correction

User reports no call window in Brave after click-dispatched / activation-false results. Those entries do not contain a browser error or prove call startup. A test-harness gap was found: Playwright's default launch flags include `--disable-popup-blocking`. The fixture harness now removes that flag to restore normal popup protection. A separate synthetic test, with no Meta connection or real calls, confirms normal Chromium blocks `window.open` without transient activation but permits a direct user click. This is a plausible explanation for Brave's symptom, not a verified diagnosis of its settings. Previous automated successes must not be treated as Brave compatibility evidence. The connected live browser's command line could not be inspected through CDP, so its popup policy remains unknown. Require a normal site-specific popup permission and microphone setup before retesting; do not bypass browser protections.

### Facebook failure reproduction

After the user reported that v0.1.1 logged a native click but did not call, a separately authorized Facebook test was performed against the previously approved recipient. The exact conversation and recipient were verified. Facebook microphone permission queried as `prompt`, while Messenger.com had previously been granted microphone access. A native click with transient activation false opened a Facebook call window that displayed **Please allow microphone access — Allow Facebook to use your microphone**. The window was closed without retry. This reproduces a concrete Facebook permission blocker in the connected browser; it does not prove the user's browser has the identical cause. Permissions are origin-specific. Grant microphone access on Facebook normally before another approved test. No recipient ringing was confirmed for this attempt.

1. Install the built unpacked extension in a controlled browser profile signed into Messenger.
2. Microphone permission is granted in the connected test browser; confirm separately in any other profile.
3. Obtain approval before further real calls; both limited-test approvals were consumed.
4. Run an inactive-tab alarm probe and inspect the recorded user-activation flags and actual call UI.
5. Validate ringing, answer, decline and end-call controls before implementing a configurable ~20-second ring / bounded retry loop.
6. Test minimized, locked, sleeping, restarted and offline environments. Record each result independently.

## Alternative if platform blocks unattended calling

Use scheduled local reminders that open the verified conversation for a user-initiated call. If unattended wake-up is essential, use a recipient-side alarm with their agreement. Neither is represented as automatic Messenger calling.
