import assert from 'node:assert/strict';
import { chromium } from 'playwright';
/* global setTimeout, navigator, window */

// Synthetic page only. Restore normal browser popup protection; never contact Meta.
const browser = await chromium.launch({
  channel: 'chromium',
  headless: true,
  ignoreDefaultArgs: ['--disable-popup-blocking'],
});
try {
  const context = await browser.newContext();
  await context.route('https://ringlater.test/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: "<button onclick=\"window.open('/call','_blank')\">Open synthetic call</button>",
    }),
  );
  const page = await context.newPage();
  await page.goto('https://ringlater.test/');
  const result = await page.evaluate(
    () =>
      new Promise((resolve) =>
        setTimeout(() => {
          const activation = navigator.userActivation.isActive;
          const popup = window.open('/call', '_blank');
          resolve({ activation, blocked: popup === null });
        }, 7000),
      ),
  );
  assert.deepEqual(result, { activation: false, blocked: true });
  const popupReady = page.waitForEvent('popup');
  await page.getByRole('button').click();
  const popup = await popupReady;
  await popup.close();
  console.log(
    'PASS: normal Chromium blocks a synthetic popup without activation; a direct user click opens it. No real calls made.',
  );
} finally {
  await browser.close();
}
