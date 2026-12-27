# RingLater: testing the hard dependency first

## Problem

An agreed wake-up call should be configurable without hardcoded contacts or a paid server. The target is a short ringing interval, configurable repeat attempts, and a stop when the recipient answers.

## Architecture choice

A Manifest V3 extension can reuse an existing authenticated Messenger browser session. Chrome Alarms wake an ephemeral worker, and local storage preserves schedule and execution state. This avoids separately collecting credentials or operating infrastructure. It requires an awake computer and running browser.

## Technical challenge

Messenger's call interface is a changing DOM, not a verified public unattended calling API. RingLater validates the conversation ID, accessible conversation region and exact recipient heading before an attempt. A durable claim and dispatch marker favor missed attempts over duplicate calls. Cancellation revokes authorization before dispatch.

One live native click opened a call window but encountered a microphone permission prompt. Active user activation was also reported. Therefore unattended compatibility remains an open question. Building a dashboard before resolving it would obscure the primary product risk.

## Evidence and analytics

The feasibility layer records what it can establish: verification, click dispatch and activation flags. It records the call outcome as unknown. A future analytics pipeline must model due occurrences, attempts and observable outcomes separately. Confirmed initiation and recipient answer rates cannot share a numerator. Unknown results require an explicit coverage figure.

## Privacy

No credentials, cookies, private conversation text or telemetry are collected. Recipient details remain in extension-local storage. Test traces and real recipient identifiers are excluded from the public repository. Host access is scoped to Messenger.

## Results and next gate

A minimal production extension and automated fixture tests make the mechanism reviewable. There are no adoption, answer-rate or performance claims. The next gate is a separately approved inactive-tab alarm test after normal microphone setup, followed by validation of ringing, answer and hang-up signals. Configurable 20-second ringing and retries remain deferred until those signals are reliable.
