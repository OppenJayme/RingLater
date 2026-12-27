# RingLater development rules

- Read PROJECT_STATUS.md and DECISIONS.md before extending the product.
- Keep core operation client-side, free, and local. Never store credentials, cookies, tokens, or messages.
- Use strict TypeScript, Manifest V3, Chrome Storage and Alarms. Keep permissions scoped.
- Validate conversation ID and exact recipient heading before every attempt. Require consent.
- No real test calls without explicit recipient approval and a limited attempt count.
- Never report a click, opened call window, or unknown outcome as ringing or answered.
- Feasibility gates the dashboard, recurrence, analytics, retries, and store publication.
- Target: configurable ringing duration (for example 20 seconds), bounded retry count and interval, stopping on answer. Implement only after reliable status and hang-up detection are verified.
- Default to stopping on ambiguous outcomes. Never replay old or already claimed occurrences.
- Use small, testable modules. Do not add dependencies for deferred features.
- Run tests, typecheck, lint, format checks, and production build before milestones.
- Keep recipient details and browser traces out of Git. Update status after milestones.
- Do not publish store packages or releases without approval. GitHub source work is authorized.
