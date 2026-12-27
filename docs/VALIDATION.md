# Validation record

## Automated

Unit tests and the Chromium fixture integration script are reproducible with README commands. Synthetic fixtures are deliberately isolated from real Messenger. The browser script substitutes a preloaded fixture at the tab-opening boundary because extension-created tabs can navigate before Playwright interception. Messenger DNS is blocked. Passing proves extension wiring and safety behavior, not real navigation or call delivery.

[GitHub Actions run 1](https://github.com/OppenJayme/RingLater/actions/runs/52139639602) completed successfully for implementation commit `a019369`. It verified a clean Linux install, 23 unit tests, typecheck, lint, formatting, production build, Chromium fixture integration and ZIP packaging. The upload step succeeded with a warning but uploaded no files because `.output` is hidden. The workflow was corrected to include hidden files and fail if the ZIP is missing. Local Windows checks also passed; actual Windows sleep/lock and live call behavior remain separate validation items.

[Run 3](https://github.com/OppenJayme/RingLater/actions/runs/52139984976) passed with the corrected workflow and pinned Node 24 actions at source commit `6259d6a`. Artifact listing independently confirmed `ringlater-feasibility-chrome-mv3`, ID `17987982784`, available and not expired. No GitHub Release or store publication was performed.

## Live Messenger

One approved recipient and one approved voice attempt were used on 2026-12-28 Asia/Singapore. Conversation ID and exact header matched. Messenger exposed a `Start a voice call` role button. Its conversation region was named through `aria-labelledby`, not a literal `aria-label`.

A native `.click()` opened a separate call window. That window displayed **Please allow microphone access**. It was closed. Browser instrumentation reported active user activation at the time of dispatch, so this was not a clean unattended test. No ringing, delivery, answer or duration was confirmed. No further call was authorized by that single-test approval.

Raw browser artifacts include private identifiers and are excluded from Git. Public documentation intentionally contains no recipient names, conversation identifiers, call nonces or session details.

### Second approved test

After the user enabled microphone permission, the browser permission query reported `granted`. The same approved recipient and conversation were reverified. One native click was dispatched after seven seconds with `navigator.userActivation.isActive === false`. A call window opened and displayed **Calling…**, followed by **Call ended**. No redial was performed; the ended window was closed.

This establishes script-triggered startup without transient activation on this configuration. It does not establish recipient ringing, answer/decline detection, automatic 20-second hang-up or the extension-alarm path. No terminal reason was visible. Recipient-side confirmation was requested, and this test's single-call approval is consumed.

The user subsequently confirmed **it rang but was not answered**. This confirms recipient ringing for this attempt through user feedback. The extension did not automatically observe ringing or an unanswered outcome; those remain unverified capabilities. No ringing duration was measured.

## Required environment matrix

| Condition                                                              | Result                                                                                |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Authenticated live conversation, native click, active gesture reported | Call window opened; microphone prompt blocked further observation                     |
| Inactive tab + Chrome alarm + synthetic Messenger fixture              | Automated integration test; see latest command result                                 |
| Live Messenger, no transient user activation                           | Second approved test showed Calling…, then Call ended; recipient ringing unverified   |
| Live Messenger tab inactive / browser minimized                        | Unverified                                                                            |
| Messenger initially closed                                             | Extension opens tab in fixtures; live call unverified                                 |
| Windows locked                                                         | Unverified                                                                            |
| Device asleep                                                          | Chrome alarms cannot wake the device; stale occurrences skipped by unit-tested policy |
| MV3 worker termination / browser restart                               | Persistent recovery unit-tested; actual lifecycle recovery still unverified           |
| Network offline / authentication expires                               | Fail-closed design; live behavior unverified                                          |
| Ringing / answered / declined / unanswered signals                     | Unverified                                                                            |
| End unanswered call after 20 seconds of observed ringing               | Unverified; not implemented                                                           |
| Stop retries on answer                                                 | Requires reliable answer signal; not implemented                                      |

## Continue testing

### v0.1.2 end-on-answer

At the user's pause request, implementation commit `29f873b` had passed [CI run 6](https://github.com/OppenJayme/RingLater/actions/runs/52150863007), with package artifact `17992755888` independently verified. A further separately approved call used the exact production observer body with test-only authorization in the verified call window because native unpacked installation was unavailable through the connected browser tools. It showed Calling…, then Call ended with no recorded observer events. No answer or live automatic hang-up was confirmed. The ended window was closed; this approval is consumed. Resume only after renewed call approval and installation of the packaged extension in the intended Brave profile.

One additional approved Facebook call exposed an exact visible level-2 heading **In call with {recipient}** and an enabled **End call** button. The call ended before the assistant's guarded click could execute. The guard refused to click after the target state/control disappeared. This verifies the DOM signals, not successful live automatic termination. That one-call approval is consumed.

The built extension now binds its observer to the correct browser opener, origin and one call tab, authorizes one end action after the exact answered heading, and records actual call-ended UI separately. Both origin fixtures pass answer/end/termination behavior and refusal for calling, another recipient, or an unrelated popup. Normal popup protection is enabled; the fixture opens its synthetic call window with a trusted test click after activating the conversation. This does not verify real inactive-tab binding or Brave's actual call popup. Live end-to-end automatic hang-up remains a required next test. No 20-second unanswered cutoff or retries are implemented.

### Popup policy regression

User-reported Brave attempts produced click-dispatched / activation-false evidence without a call window. The fixture browser had inherited Playwright's `--disable-popup-blocking` default. It now explicitly removes that argument. `node scripts/popup-check.mjs` uses a synthetic intercepted origin and normal popup protection: gesture-free `window.open` returns null, while a direct click opens a window. No real calls occur. Existing fixture calls only increment a counter and do not validate actual popup creation. Prior real-call tests used a separate connected browser whose command line was unavailable through CDP; do not assume its popup policy matched Brave. The specific Brave cause remains unverified without its site-permission evidence.

### Facebook microphone blocker reproduced

The user reported click-dispatched / activation-false evidence without a call. A live Facebook test against the previously approved recipient queried microphone permission as `prompt`, verified the recipient, then dispatched one native click with activation false. A call window opened on Facebook and displayed **Please allow microphone access** and **Allow Facebook to use your microphone**. It was closed without retry. No ringing was confirmed. The previous Messenger.com permission grant does not apply to Facebook's separate origin. This is a verified blocker in the test browser, not a diagnosis of every user's unknown outcome.

Use a signed-in controlled browser profile, grant microphone permission normally, and obtain renewed approval for a limited call. Run an alarm test with no browser interaction before the alarm. Inspect user activation and call-window status. Do not treat click dispatch as successful delivery. Validate hang-up and answer signals before scheduling repeat calls.

If user activation or Messenger restrictions block unattended execution, document the exact observed result. Offer a reminder that opens the verified conversation for a manual call, or an agreed recipient-side alarm.
