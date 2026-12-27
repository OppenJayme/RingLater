import { defineContentScript } from 'wxt/utils/define-content-script';
import { isAnswered } from '../src/call-observation';

export default defineContentScript({
  matches: [
    'https://www.facebook.com/groupcall/*',
    'https://www.messenger.com/groupcall/*',
  ],
  runAt: 'document_idle',
  main() {
    void (async () => {
      const binding = await chrome.runtime.sendMessage({ type: 'call-bind' });
      if (!binding?.ok || !binding.value?.bound) return;
      const { recipient, expires, endRequested } = binding.value as {
        recipient: string;
        expires: number;
        endRequested: boolean;
      };
      // Never replay an end request after a content-script reload or lost response.
      if (endRequested) return;
      let busy = false;
      let attempted = false;
      let dispatchRecorded = false;
      const visible = (node: Element) =>
        node.getClientRects().length > 0 &&
        getComputedStyle(node).visibility !== 'hidden';
      const headings = () =>
        [...document.querySelectorAll('h2,[role="heading"]')]
          .filter(visible)
          .map((node) => node.textContent?.trim() ?? '');
      const endButton = () => {
        const buttons = [
          ...document.querySelectorAll<HTMLElement>(
            'button[aria-label="End call"],[role="button"][aria-label="End call"]',
          ),
        ].filter(
          (node) =>
            visible(node) &&
            node.getAttribute('aria-disabled') !== 'true' &&
            !node.hasAttribute('disabled'),
        );
        return buttons.length === 1 ? buttons[0] : undefined;
      };
      function stop() {
        observer.disconnect();
        clearInterval(poll);
      }
      async function check() {
        if (busy) return;
        if (Date.now() > expires) {
          stop();
          return;
        }
        if (attempted) {
          const ended =
            headings().includes('How was the quality of your call?') ||
            [...document.querySelectorAll('[role="alert"]')]
              .filter(visible)
              .some((node) => node.textContent?.trim() === 'Call ended');
          if (dispatchRecorded && ended) {
            busy = true;
            try {
              await chrome.runtime.sendMessage({ type: 'ended' });
            } finally {
              stop();
            }
          }
          return;
        }
        const button = endButton();
        if (!isAnswered(recipient, headings()) || !button) return;
        busy = true;
        attempted = true;
        try {
          const auth = await chrome.runtime.sendMessage({ type: 'answered' });
          if (
            !auth?.ok ||
            !auth.value?.endAllowed ||
            !isAnswered(recipient, headings()) ||
            endButton() !== button ||
            !button.isConnected
          ) {
            stop();
            return;
          }
          button.click();
          await chrome.runtime.sendMessage({ type: 'hangup-dispatched' });
          dispatchRecorded = true;
        } catch {
          stop();
        } finally {
          busy = false;
        }
      }
      const observer = new MutationObserver(() => {
        void check().catch(stop);
      });
      const poll = setInterval(() => {
        void check().catch(stop);
      }, 500);
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: [
          'aria-label',
          'aria-disabled',
          'disabled',
          'style',
          'class',
        ],
      });
      await check();
    })().catch(() => {
      /* Unbound or disconnected call windows stay untouched. */
    });
  },
});
