# RingLater

**Schedule calls. Never miss a wake-up.**

A local-only Chrome / Edge extension exploring scheduled Messenger voice calls. The original problem is simple: wake someone with an agreed call while the caller sleeps.

> **Phase 1 — feasibility laboratory.** Live script-triggered calling and an exact answered-state heading have been observed. The user also confirmed a call rang and was answered in Brave after allowing Facebook popups. v0.1.2 adds automatic end-on-answer, verified in simulated call windows; live automatic hang-up and the complete real extension-alarm path still need validation. See [current status](PROJECT_STATUS.md).

## Implemented

- Configurable Messenger conversation URL and exact recipient name; explicit recipient consent.
- One pending voice-call test at a configurable local date/time within 24 hours.
- Chrome Alarms execution, local persistent claims, missed-test handling and bounded initialization.
- Conversation ID and accessible recipient heading checks before dispatch.
- At-most-once dispatch, no automatic retry, and an emergency stop for pending work.
- Honest local evidence: verified recipient, DOM click dispatch, user-activation flag and unknown/failed outcomes.
- Experimental v0.1.2 answer detection: recognize `In call with {exact recipient}` and click **End call** once in RingLater's bound call popup. Store the answer, hang-up dispatch and observed termination separately. Unrelated windows and wrong recipients stay untouched.
- Light/dark popup, strict TypeScript, unit tests, and Chromium integration checks using synthetic Messenger fixtures.

![Implemented feasibility popup, empty state](docs/screenshots/feasibility-lab.png)

## Target behavior after validation

User-selected recipients and schedules; ring for a configurable duration (for example **20 seconds**), end an unanswered attempt, and retry at the configured interval up to a bounded attempt count. On a verified answer, **end the call immediately and stop retries**, as explicitly requested. Stop retries on decline, cancellation or an ambiguous outcome. Reliable ringing and hang-up signals must be proven before this retry loop is implemented.

Recurrence, full dashboard, analytics, configurable retries, backup/restore, contact discovery and store publication are **not implemented**. There are no production statistics or simulated calling claims.

## Install locally

Requires Node.js **24.13+** and npm. Dependencies are locked in `package-lock.json`.

```sh
npm ci
npm run build
```

1. Open `chrome://extensions` or `edge://extensions` and enable Developer mode.
2. Choose **Load unpacked** and select `.output/chrome-mv3`.
3. Sign into Messenger or Facebook normally. Use the English interface for this experimental selector set. Supported links include `https://www.facebook.com/messages/e2ee/t/NUMERIC_ID`, `/messages/t/NUMERIC_ID`, and Messenger `/e2ee/t/NUMERIC_ID` or `/t/NUMERIC_ID`. Facebook links stay on Facebook; bare `facebook.com` is normalized to `www.facebook.com`.
4. Grant microphone access through Messenger's normal browser permission prompt. RingLater does not request or bypass microphone permissions.
5. Open RingLater. Enter a supported conversation URL, exact visible recipient name, future time, and explicit consent.
6. Keep the browser and computer awake. One inactive conversation tab opens when the alarm fires. Inspect Messenger directly for permission prompts and the actual call state.

Do not schedule a test without approval from the recipient. End live calls in Messenger. **Emergency stop cannot hang up an existing call.**

In v0.1.2, scheduling a test also authorizes RingLater to end its own call as soon as the exact answered state is detected. Observation is limited to two minutes after dispatch and requires the popup's opener to match RingLater's conversation tab. DOM events and a 500 ms fallback poll provide best-effort response; no exact reaction-time guarantee is made. Automatic live hang-up still requires validation. Emergency stop revokes further observation; end any live call manually.

`npm run zip` produces a local testing archive in `.output/`. This archive is not a store-ready release and is not published automatically.

## Architecture

WXT · TypeScript strict mode · Manifest V3 · Chrome Alarms / Storage / Tabs · Vitest · Playwright · ESLint · Prettier. React and chart dependencies are deferred until the feasibility gate passes.

```mermaid
flowchart LR
    P[Extension popup] -->|validated one-time test| S[(Chrome local storage)]
    P --> A[Chrome Alarms]
    A --> W[MV3 service worker]
    W -->|persistent claim + Web Lock| S
    W -->|inactive conversation tab| C[Isolated content script]
    C --> V{Conversation + recipient match?}
    V -->|yes + authorized| D[Native voice-button click]
    V -->|no| F[Fail without clicking]
    D -->|click evidence; outcome unknown| S
    F --> S
```

The worker persists claims before opening tabs and dispatch markers before sending messages. A watchdog resolves interrupted initialization to unknown; it does not retry. Alarm recovery restores pending schedules and skips tests over 60 seconds late. It does not replay consumed attempts.

## Local data model

| Record    | Fields / behavior                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------ |
| State     | Schema version 1, stopped flag, one probe, active tab, dispatch marker, initialization deadline                    |
| Probe     | UUID, canonical conversation URL, recipient name, consent, due timestamp, execution status                         |
| Attempt   | Probe UUID, time, status, diagnostic category, optional recipient verification, click and user-activation evidence |
| Retention | Most recent 100 completed attempt records; popup shows the latest 10                                               |

No private messages, authentication tokens, passwords, session cookies or call-window URLs are stored. Local storage is restricted to extension contexts; content scripts request authorization through the worker. Removing the extension clears its data. Migration, imports and exports are deferred.

## Testing

```sh
npm test
npm run typecheck
npm run lint
npm run format:check
npm run build
npx playwright install chromium
npm run test:browser
node scripts/browser-smoke.mjs --facebook
```

Unit tests exercise URL validation, recipient mismatch, consent, execution timing, duplicate prevention, cancellation, recovery and ambiguous outcomes. The browser script loads the **production extension** in isolated Chromium with local Messenger fixtures and a mocked tab-opening boundary. Messenger DNS is blocked. It tests real extension alarms, messaging, recipient refusal, popup persistence and emergency stop. It never calls a real recipient and cannot establish real tab navigation or Messenger platform compatibility.

See [validation notes](docs/VALIDATION.md) for evidence and untested environments.

## Analytics definitions for the future product

No analytics are implemented yet. Preserve these distinctions when validated events become available:

| Metric                 | Definition                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| Execution success rate | Confirmed call initiations / due occurrences eligible for execution; a DOM click alone is not success         |
| Confirmed answer rate  | Confirmed answered / attempts with observable terminal outcomes; report unknown count and coverage separately |
| Execution delay        | Actual initiation time minus occurrence due time, only where initiation is confirmed                          |
| Retry effectiveness    | Occurrences answered on retry / occurrences with retries and observable terminal outcomes                     |

Unknown outcomes must never count as confirmed answers or inferred unanswered calls.

## Privacy and permissions

No backend, account service, external database, paid API, cloud dependency, telemetry, or external assets. `storage` retains local state and `alarms` schedules probes. Host permissions cover `https://www.messenger.com/*` and `https://www.facebook.com/*`; Chrome host permissions apply at the origin level. Content-script injection on Facebook is restricted to `/messages/*`. Creating tabs does not require the broad `tabs` permission; RingLater does not read unrelated tab URLs. The existing browser session handles authentication and networking.

Version 0.1.1 added Facebook conversation URLs; v0.1.2 adds the call-window observer. Reload the extension from `chrome://extensions` or `brave://extensions` after replacing the unpacked files. Accept Facebook site access if prompted. Live calling and the exact in-call heading have been observed; the automatic hang-up integration still needs a live test. A recipient/header mismatch fails without clicking.

## Known limitations and troubleshooting

- **Microphone prompt:** allow access through the browser and end the current test. Facebook and Messenger.com have separate site permissions. On Facebook, open the address-bar site controls → Site settings → Microphone → Allow, then reload Facebook. A live Facebook test reproduced a call window blocked at this permission prompt. Obtain approval before a new call attempt.
- **Unknown after dispatch:** this is click evidence, not a captured browser error. If no call window opened, check the calling site's **Pop-ups and redirects** permission (in Brave: `brave://settings/content/popups`). Allow only the chosen Facebook/Messenger site through normal browser settings, then reload it. Normal Chromium popup protection blocked a gesture-free synthetic popup in our regression test. Brave compatibility remains unverified. No retry is permitted from unknown evidence.
- **Recipient unverified:** check the exact heading, URL, English locale and loaded conversation. Changed DOM fails closed.
- **Missed:** the device/browser was unavailable or the test was over 60 seconds late. No backlog is replayed.
- **Cancelled:** create a fresh test with new consent. Already-started calls need manual hang-up.
- Alarms are approximate and cannot wake a sleeping computer. Locked/minimized operation, offline recovery and real unattended calls remain unverified.
- Chromium automated tests do not prove Chrome/Edge production compatibility. No store listing, original icon set or release has been published.
- `npm audit` reports four high-severity development dependency advisories through WXT → linkedom → htmlparser2 → domutils. No compatible automatic fix is offered. These packages are not bundled as runtime dependencies. Revisit before release; do not parse untrusted build inputs.

Official references: [Chrome Alarms](https://developer.chrome.com/docs/extensions/reference/api/alarms), [Chrome Storage](https://developer.chrome.com/docs/extensions/reference/api/storage), [WXT entrypoints](https://wxt.dev/guide/essentials/entrypoints.html), [Playwright extension testing](https://playwright.dev/docs/chrome-extensions).

## Roadmap

1. Complete live unattended calling and observable-status feasibility validation.
2. Implement configurable ringing timeout and bounded retries only if supported.
3. Add contacts, one-time/recurring schedules, cancellation and recovery.
4. Build React dashboard and local analytics from verified execution events.
5. Validate Chrome/Edge environments, privacy, packaging and store policies before distribution.

See [decisions](DECISIONS.md), [skill audit](docs/SKILLS.md) and [technical case study](docs/CASE_STUDY.md).
