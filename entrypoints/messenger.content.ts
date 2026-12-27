import { defineContentScript } from 'wxt/utils/define-content-script';
import { verifyRecipient, type Probe } from '../src/safety';

function inspect(probe: Probe) {
  const regions = [...document.querySelectorAll('[role="region"]')].filter(
    (node) => {
      const name =
        node.getAttribute('aria-label') ??
        node
          .getAttribute('aria-labelledby')
          ?.split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
          .join(' ');
      return name === `Conversation with ${probe.recipient}`;
    },
  );
  const headings = regions
    .flatMap((region) => [
      ...region.querySelectorAll('h3,[role="heading"][aria-level="3"]'),
    ])
    .filter((node) => node.getClientRects().length > 0)
    .map((node) => node.textContent?.trim() ?? '');
  const buttons = regions
    .flatMap((region) => [
      ...region.querySelectorAll<HTMLElement>('[role="button"],button'),
    ])
    .filter(
      (button) =>
        button.getClientRects().length > 0 &&
        button.getAttribute('aria-label') === 'Start a voice call' &&
        button.getAttribute('aria-disabled') !== 'true' &&
        !button.hasAttribute('disabled'),
    );
  return verifyRecipient(probe, location.href, headings) && buttons.length === 1
    ? buttons[0]
    : undefined;
}

function waitForButton(probe: Probe): Promise<HTMLElement | undefined> {
  return new Promise((resolve) => {
    const observer = new MutationObserver(check);
    const timer = setTimeout(() => done(undefined), 12_000);
    function done(button: HTMLElement | undefined) {
      observer.disconnect();
      clearTimeout(timer);
      resolve(button);
    }
    function check() {
      const button = inspect(probe);
      if (button) done(button);
    }
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-label', 'aria-disabled', 'disabled'],
    });
    check();
  });
}

export default defineContentScript({
  matches: [
    'https://www.messenger.com/*',
    'https://www.facebook.com/messages/*',
  ],
  runAt: 'document_idle',
  main() {
    chrome.runtime.onMessage.addListener((message, sender, respond) => {
      if (sender.id !== chrome.runtime.id || message?.type !== 'attempt')
        return;
      void (async () => {
        try {
          const probe = message.probe as Probe;
          const button = await waitForButton(probe);
          if (!button) {
            const login = document.querySelector(
              'input[type="password"],a[href*="/login"],form[action*="login"]',
            );
            respond({
              status: 'failed',
              verified: false,
              detail: login
                ? 'Authentication required. Sign into Messenger normally.'
                : 'Recipient or voice button unverified. English UI required; no click.',
            });
            return;
          }
          const auth = await chrome.runtime.sendMessage({
            type: 'authorize',
            id: probe.id,
          });
          if (
            !auth?.ok ||
            !auth.value?.allowed ||
            inspect(probe) !== button ||
            !button.isConnected
          ) {
            respond({
              status: 'failed',
              detail: 'Cancelled, expired, or recipient changed. No click.',
            });
            return;
          }
          const activation = navigator.userActivation.isActive;
          button.click();
          respond({
            status: 'unknown',
            verified: true,
            clickDispatched: true,
            activation,
            detail:
              'Native click dispatched. Ringing and answer are unverified. Check Messenger, microphone permission and popup restrictions.',
          });
        } catch {
          respond({
            status: 'unknown',
            detail: 'Attempt interrupted. Outcome unknown; no retry.',
          });
        }
      })();
      return true;
    });
    void chrome.runtime.sendMessage({ type: 'ready' }).catch(() => {
      /* Extension reloaded. */
    });
  },
});
