import './style.css';
import type { State } from '../../src/lab';

const form = document.querySelector<HTMLFormElement>('#probe-form')!;
const feedback = document.querySelector<HTMLElement>('#feedback')!;
const dueInput = document.querySelector<HTMLInputElement>('#due')!;
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
document.querySelector('#timezone')!.textContent = `(${timezone})`;
const defaultTime = new Date(Date.now() + 120_000);
dueInput.value = new Date(
  defaultTime.getTime() - defaultTime.getTimezoneOffset() * 60_000,
)
  .toISOString()
  .slice(0, 16);

async function send(type: string, value?: unknown) {
  const response = await chrome.runtime.sendMessage({ type, value });
  if (!response?.ok)
    throw new Error(
      response?.error ?? 'Extension unavailable. Reload the extension.',
    );
  return response.value;
}

async function refresh() {
  const state = (await send('state')) as State;
  const status = document.querySelector<HTMLElement>('#status')!;
  status.textContent = state.probe
    ? `${state.probe.status} · ${state.probe.recipient} · ${new Date(state.probe.due).toLocaleString()}`
    : 'No test scheduled. Calling is stopped.';
  const list = document.querySelector<HTMLOListElement>('#history')!;
  list.replaceChildren();
  for (const attempt of [...state.history].reverse().slice(0, 10)) {
    const item = document.createElement('li');
    item.textContent = `${new Date(attempt.at).toLocaleString()} · ${attempt.status}: ${attempt.detail}${attempt.activation === undefined ? '' : ` User activation: ${attempt.activation}.`}`;
    list.append(item);
  }
  if (!state.history.length) {
    const item = document.createElement('li');
    item.textContent = 'No recorded test results.';
    list.append(item);
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  void (async () => {
    try {
      await send('schedule', {
        url: document.querySelector<HTMLInputElement>('#url')!.value,
        recipient:
          document.querySelector<HTMLInputElement>('#recipient')!.value,
        due: new Date(dueInput.value).getTime(),
        consent: document.querySelector<HTMLInputElement>('#consent')!.checked,
      });
      document.querySelector<HTMLInputElement>('#consent')!.checked = false;
      feedback.textContent = 'One test scheduled. No automatic retries.';
      await refresh();
    } catch (error) {
      feedback.textContent =
        error instanceof Error ? error.message : 'Scheduling failed.';
    }
  })();
});

document.querySelector('#stop')!.addEventListener('click', () => {
  void (async () => {
    try {
      await send('stop');
      feedback.textContent =
        'Pending calling stopped. End any live call in Messenger.';
      await refresh();
    } catch {
      feedback.textContent =
        'Stop could not be confirmed. Disable the extension and end any call in Messenger.';
    }
  })();
});
chrome.storage.onChanged.addListener(() => {
  void refresh().catch(() => {
    feedback.textContent = 'Could not refresh local state.';
  });
});
void refresh().catch(() => {
  feedback.textContent = 'Could not load local state. Reload the extension.';
});
