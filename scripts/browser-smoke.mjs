import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';
/* global document */

// All Messenger traffic is intercepted. These tests never contact or call a real recipient.
const extensionPath = path.resolve('.output/chrome-mv3');
const fixtureUrl = process.argv.includes('--facebook')
  ? 'https://www.facebook.com/messages/e2ee/t/123'
  : 'https://www.messenger.com/t/123';
await mkdir('output/playwright', { recursive: true });
const context = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  headless: true,
  ignoreDefaultArgs: ['--disable-popup-blocking'],
  args: [
    `--disable-extensions-except=${extensionPath}`,
    `--load-extension=${extensionPath}`,
    '--host-resolver-rules=MAP www.messenger.com 127.0.0.1, MAP www.facebook.com 127.0.0.1',
  ],
});

try {
  await context.route(
    /^https:\/\/www\.(messenger|facebook)\.com\//,
    async (route) => {
      if (new URL(route.request().url()).pathname.startsWith('/groupcall/')) {
        await route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><html><body><h2 id="call-state" role="alert">Calling…</h2><button aria-label="End call" onclick="document.body.dataset.endClicks=String(Number(document.body.dataset.endClicks||0)+1);document.getElementById(\'call-state\').textContent=\'Call ended\'">End fixture call</button></body></html>',
        });
        return;
      }
      await route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><head><title>Messenger fixture — no real calls</title></head><body>
      <h1>Messenger fixture</h1><h2 id="conversation-name">Conversation with Test Person</h2><section role="region" aria-labelledby="conversation-name">
      <h3>Test Person</h3><button aria-label="Start a voice call" onclick="document.body.dataset.clicks = String(Number(document.body.dataset.clicks || 0) + 1)">Call fixture</button></section>
      <button onclick="window.open('/groupcall/ROOM:123/','_blank')">Open fixture call</button>
      </body></html>`,
      });
    },
  );
  const worker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent('serviceworker'));
  const id = new URL(worker.url()).host;
  const messenger = await context.newPage();
  await messenger.goto(fixtureUrl);
  // Extension-created tab navigation can precede Playwright's request interception.
  // Substitute only the external tab-opening boundary with an already-routed fixture.
  await worker.evaluate(async (url) => {
    const [tab] = await chrome.tabs.query({
      url,
    });
    if (!tab) throw new Error('Fixture tab missing');
    chrome.tabs.create = async () => tab;
  }, fixtureUrl);
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 390, height: 850 });
  const errors = [];
  popup.on('pageerror', (error) => errors.push(error.message));
  await popup.goto(`chrome-extension://${id}/popup.html`);
  await popup
    .getByRole('status')
    .filter({ hasText: 'No test scheduled' })
    .waitFor();
  await popup.screenshot({
    path: 'output/playwright/feasibility-lab.png',
    fullPage: true,
  });

  await popup
    .locator('#url')
    .fill('https://www.messenger.com.attacker.test/t/123');
  await popup.locator('#recipient').fill('Test Person');
  await popup.locator('#consent').check();
  await popup.getByRole('button', { name: 'Schedule one test' }).click();
  await popup.getByRole('alert').filter({ hasText: 'Use an HTTPS' }).waitFor();
  await popup.locator('#url').fill(fixtureUrl);
  await popup.getByRole('button', { name: 'Schedule one test' }).click();
  await popup.getByRole('status').filter({ hasText: 'scheduled' }).waitFor();

  // Bring a real Chrome alarm forward in the isolated fixture profile to avoid a two-minute test.
  await worker.evaluate(async () => {
    const { probe } = await chrome.storage.local.get('probe');
    probe.due = Date.now() + 1000;
    await chrome.storage.local.set({ probe });
    await chrome.alarms.create('probe', { when: probe.due });
  });
  await popup
    .getByRole('status')
    .filter({ hasText: 'initiating' })
    .waitFor({ timeout: 45_000 });
  await messenger.reload();
  await popup
    .getByRole('status')
    .filter({ hasText: 'unknown' })
    .waitFor({ timeout: 45_000 });
  const state = await worker.evaluate(() => chrome.storage.local.get(null));
  assert.equal(state.history.length, 1);
  assert.equal(state.history[0].clickDispatched, true);
  assert.equal(state.history[0].activation, false);
  assert.equal(state.history[0].status, 'unknown');
  assert.equal(
    await messenger.locator('body').getAttribute('data-clicks'),
    '1',
  );

  // A matching answered heading in an unrelated window must remain untouched.
  const unrelated = await context.newPage();
  await unrelated.goto(new URL('/groupcall/ROOM:999/', fixtureUrl).href);
  await unrelated.locator('#call-state').evaluate((node) => {
    node.textContent = 'In call with Test Person';
  });
  await unrelated.waitForTimeout(700);
  assert.equal(
    await unrelated.locator('body').getAttribute('data-end-clicks'),
    null,
  );
  await unrelated.close();

  // The call fixture is opened by a trusted test click with normal popup protection.
  // Production calls still depend on the user's normal site popup permission.
  const callReady = messenger.waitForEvent('popup');
  await messenger.bringToFront();
  await messenger
    .getByRole('button', { name: 'Open fixture call', exact: true })
    .click();
  const callPage = await callReady;
  await callPage.waitForLoadState('domcontentloaded');
  for (let i = 0; i < 30; i++) {
    const bound = await worker.evaluate(
      async () =>
        (await chrome.storage.local.get('call')).call?.tabId !== undefined,
    );
    if (bound) break;
    await callPage.waitForTimeout(100);
  }
  assert.ok(
    (await worker.evaluate(() => chrome.storage.local.get('call'))).call?.tabId,
    'Call popup must bind to the recorded conversation opener',
  );
  assert.equal(
    await callPage.locator('body').getAttribute('data-end-clicks'),
    null,
  );
  await callPage.locator('#call-state').evaluate((node) => {
    node.textContent = 'In call with Other Person';
  });
  await callPage.waitForTimeout(700);
  assert.equal(
    await callPage.locator('body').getAttribute('data-end-clicks'),
    null,
  );
  await callPage.locator('#call-state').evaluate((node) => {
    node.textContent = 'In call with Test Person';
  });
  await callPage.waitForFunction(() => document.body.dataset.endClicks === '1');
  await popup.getByRole('status').filter({ hasText: 'answered' }).waitFor();
  for (let i = 0; i < 30; i++) {
    const ended = await worker.evaluate(
      async () => !!(await chrome.storage.local.get('call')).call?.endedAt,
    );
    if (ended) break;
    await callPage.waitForTimeout(100);
  }
  const callEvidence = await worker.evaluate(() =>
    chrome.storage.local.get('call'),
  );
  assert.ok(callEvidence.call.answeredAt);
  assert.ok(callEvidence.call.endClickAt);
  assert.ok(callEvidence.call.endedAt);
  await callPage.locator('#call-state').evaluate((node) => {
    node.textContent = 'In call with Test Person';
  });
  await callPage.waitForTimeout(700);
  assert.equal(
    await callPage.locator('body').getAttribute('data-end-clicks'),
    '1',
  );
  await callPage.close();

  // Replay readiness and reload the popup: neither may dispatch a second call.
  await popup.reload();
  await popup.getByRole('status').filter({ hasText: 'answered' }).waitFor();
  await messenger.reload();
  assert.equal(
    (await worker.evaluate(() => chrome.storage.local.get('history'))).history
      .length,
    1,
  );

  // A mismatched recipient must fail closed even though a voice button exists.
  await popup.locator('#url').fill(fixtureUrl);
  await popup.locator('#recipient').fill('Wrong Person');
  await popup.locator('#consent').check();
  await popup.getByRole('button', { name: 'Schedule one test' }).click();
  await popup.getByRole('status').filter({ hasText: 'scheduled' }).waitFor();
  await worker.evaluate(async () => {
    const { probe } = await chrome.storage.local.get('probe');
    probe.due = Date.now() + 1000;
    await chrome.storage.local.set({ probe });
    await chrome.alarms.create('probe', { when: probe.due });
  });
  await popup
    .getByRole('status')
    .filter({ hasText: 'initiating' })
    .waitFor({ timeout: 45_000 });
  await messenger.reload();
  await popup
    .getByRole('status')
    .filter({ hasText: 'failed' })
    .waitFor({ timeout: 45_000 });
  const failed = await worker.evaluate(() =>
    chrome.storage.local.get('history'),
  );
  assert.equal(failed.history.at(-1).verified, false);
  assert.equal(failed.history.at(-1).clickDispatched, undefined);

  // Emergency stop cancels a future alarm and survives reopening the popup.
  await popup.locator('#consent').check();
  await popup.getByRole('button', { name: 'Schedule one test' }).click();
  await popup.getByRole('status').filter({ hasText: 'scheduled' }).waitFor();
  await popup
    .getByRole('button', { name: 'Emergency stop', exact: false })
    .click();
  await popup.getByRole('status').filter({ hasText: 'cancelled' }).waitFor();
  assert.equal(
    await worker.evaluate(async () => !!(await chrome.alarms.get('probe'))),
    false,
  );
  await popup.reload();
  await popup.getByRole('status').filter({ hasText: 'cancelled' }).waitFor();
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log(
    'PASS: production extension; real fixture alarm; exact-recipient answer; one automatic hang-up; termination evidence; unrelated/wrong-recipient windows untouched; no replay; emergency stop; popup persistence. No real calls made.',
  );
} catch (error) {
  console.error(error);
  for (const worker of context.serviceWorkers()) {
    console.error(
      'Fixture state:',
      await worker
        .evaluate(() => chrome.storage.local.get(null))
        .catch(() => 'Worker unavailable'),
    );
    console.error(
      'Fixture tabs:',
      await worker.evaluate(async () =>
        (await chrome.tabs.query({})).map((tab) => ({
          id: tab.id,
          openerTabId: tab.openerTabId,
          url: tab.url,
        })),
      ),
    );
  }
  for (const page of context.pages()) {
    console.error(
      'Fixture page:',
      page.url(),
      await page
        .locator('body')
        .innerText()
        .catch(() => 'Unavailable'),
    );
  }
  process.exitCode = 1;
} finally {
  await context.close();
}
