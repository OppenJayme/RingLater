import { defineBackground } from 'wxt/utils/define-background';
import { conversation } from '../src/safety';
import { canBindCall, isCallWindow } from '../src/call-observation';
import { callEvent } from '../src/call-events';
import {
  due,
  emptyState,
  ready,
  recover,
  schedule,
  type LabIO,
  type State,
} from '../src/lab';

export default defineBackground(() => {
  const io: LabIO = {
    read: async () =>
      ({ ...emptyState, ...(await chrome.storage.local.get(null)) }) as State,
    write: async (value) => {
      // Chrome storage serializes undefined inconsistently; remove cleared keys explicitly.
      const cleared = Object.entries(value)
        .filter(([, v]) => v === undefined)
        .map(([k]) => k);
      if (cleared.length) await chrome.storage.local.remove(cleared);
      await chrome.storage.local.set(
        Object.fromEntries(
          Object.entries(value).filter(([, v]) => v !== undefined),
        ),
      );
    },
    alarm: async (name, when) => chrome.alarms.create(name, { when }),
    clear: async (name) => {
      await chrome.alarms.clear(name);
    },
    open: async (url) => {
      const tab = await chrome.tabs.create({ url, active: false });
      if (tab.id === undefined) throw new Error('No tab ID');
      return tab.id;
    },
    send: async (tabId, probe) =>
      chrome.tabs.sendMessage(tabId, { type: 'attempt', probe }),
  };
  const locked = <T>(action: () => Promise<T>) =>
    navigator.locks.request('ringlater-engine', action);
  const recoverState = () =>
    locked(async () => {
      await chrome.storage.local.setAccessLevel({
        accessLevel: 'TRUSTED_CONTEXTS',
      });
      await recover(io, Date.now());
    });
  const reportError = () => {
    console.error(
      'RingLater operation failed; inspect local state. No automatic retry.',
    );
  };

  chrome.runtime.onInstalled.addListener(() => {
    void recoverState().catch(reportError);
  });
  chrome.runtime.onStartup.addListener(() => {
    void recoverState().catch(reportError);
  });
  chrome.alarms.onAlarm.addListener((alarm) => {
    void locked(async () => {
      if (alarm.name === 'probe') await due(io, Date.now());
      if (alarm.name === 'watchdog') await recover(io, Date.now());
    }).catch(reportError);
  });
  chrome.tabs.onUpdated.addListener((tabId, info) => {
    if (info.status === 'complete')
      void locked(() => ready(io, tabId, Date.now())).catch(reportError);
  });

  chrome.runtime.onMessage.addListener((message: unknown, sender, respond) => {
    if (!message || typeof message !== 'object' || !('type' in message)) return;
    const msg = message as { type: string; value?: unknown; id?: string };
    const callWindow =
      sender.id === chrome.runtime.id &&
      sender.frameId === 0 &&
      sender.tab?.id !== undefined &&
      isCallWindow(sender.url ?? '');
    const popup =
      sender.id === chrome.runtime.id &&
      sender.url === chrome.runtime.getURL('/popup.html');
    let content =
      sender.id === chrome.runtime.id &&
      sender.tab?.id !== undefined &&
      sender.frameId === 0;
    if (content) {
      try {
        conversation(sender.url ?? '');
      } catch {
        content = false;
      }
    }
    if (!popup && !content && !callWindow) return;
    const handle = async () => {
      if (callWindow)
        return locked(async () => {
          const state = await io.read();
          const call = state.call;
          const tab = await chrome.tabs.get(sender.tab!.id!);
          if (
            !call ||
            state.stopped ||
            state.probe?.id !== call.probeId ||
            !canBindCall(
              call,
              sender.url!,
              tab.id!,
              tab.openerTabId,
              Date.now(),
            )
          )
            return { bound: false };
          if (msg.type === 'call-bind') {
            await io.write({ call: { ...call, tabId: tab.id } });
            return {
              bound: true,
              recipient: call.recipient,
              expires: call.expires,
              endRequested: !!call.endRequested,
            };
          }
          if (call.tabId !== tab.id) return { endAllowed: false };
          if (
            msg.type === 'answered' ||
            msg.type === 'hangup-dispatched' ||
            msg.type === 'ended'
          )
            return callEvent(io, tab.id!, msg.type, Date.now());
          return { endAllowed: false };
        });
      if (content) {
        if (msg.type === 'ready')
          return locked(() => ready(io, sender.tab!.id!, Date.now()));
        if (msg.type === 'authorize') {
          const state = await io.read();
          return {
            allowed:
              !state.stopped &&
              !!state.probe &&
              state.probe.id === msg.id &&
              state.probe.status === 'initiating' &&
              state.dispatched === true &&
              state.tabId === sender.tab!.id &&
              !!state.deadline &&
              Date.now() <= state.deadline,
          };
        }
        throw new Error('Unsupported content message.');
      }
      if (msg.type === 'state')
        return locked(async () => {
          await recover(io, Date.now());
          return io.read();
        });
      if (msg.type === 'schedule')
        return locked(() => schedule(io, msg.value, Date.now()));
      if (msg.type === 'stop') {
        // Stop does not wait behind an in-flight provider; revoke authorization first.
        await io.write({ stopped: true, call: undefined });
        await io.clear('probe');
        await io.clear('watchdog');
        return locked(async () => {
          const state = await io.read();
          if (
            state.probe &&
            ['scheduled', 'initiating'].includes(state.probe.status)
          ) {
            await io.write({ probe: { ...state.probe, status: 'cancelled' } });
          }
          return { stopped: true };
        });
      }
      throw new Error('Unsupported popup message.');
    };
    void (async () => {
      try {
        respond({ ok: true, value: await handle() });
      } catch (error) {
        respond({
          ok: false,
          error: error instanceof Error ? error.message : 'Operation failed.',
        });
      }
    })();
    return true;
  });
});
