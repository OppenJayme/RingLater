import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    name: 'RingLater — Feasibility Lab',
    description:
      'Local-only Messenger voice-call feasibility tests. Unattended calling is not yet verified.',
    minimum_chrome_version: '120',
    permissions: ['alarms', 'storage'],
    host_permissions: [
      'https://www.messenger.com/*',
      'https://www.facebook.com/*',
    ],
  },
});
