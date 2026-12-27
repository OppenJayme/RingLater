import { expect, it } from 'vitest';
import { callEvent } from '../src/call-events';
import { emptyState, type LabIO, type State } from '../src/lab';

function fixture() {
  let state: State = {
    ...emptyState,
    stopped: false,
    probe: {
      id: 'p',
      url: 'https://www.facebook.com/messages/t/123',
      recipient: 'Test Person',
      consent: true,
      due: 1,
      status: 'unknown',
    },
    call: {
      probeId: 'p',
      recipient: 'Test Person',
      origin: 'https://www.facebook.com',
      openerTabId: 7,
      tabId: 8,
      expires: 120_000,
    },
    history: [{ probeId: 'p', at: 1, status: 'unknown', detail: 'Click only' }],
  };
  const io = {
    read: async () => structuredClone(state),
    write: async (patch: Partial<State>) => {
      state = { ...state, ...patch };
    },
  } as LabIO;
  return io;
}
it('persists an answer and authorizes exactly one hang-up', async () => {
  const io = fixture();
  expect(await callEvent(io, 8, 'answered', 100_000)).toEqual({
    endAllowed: true,
  });
  expect((await io.read()).probe?.status).toBe('answered');
  expect((await io.read()).call?.endRequested).toBe(true);
  expect(await callEvent(io, 8, 'answered', 100_001)).toEqual({
    endAllowed: false,
  });
  expect((await io.read()).history).toHaveLength(1);
});
it('separates end-button dispatch from observed call termination', async () => {
  const io = fixture();
  await callEvent(io, 8, 'answered', 100_000);
  await callEvent(io, 8, 'ended', 100_001);
  expect((await io.read()).call?.endedAt).toBeUndefined();
  await callEvent(io, 8, 'hangup-dispatched', 100_002);
  expect((await io.read()).call?.endedAt).toBeUndefined();
  await callEvent(io, 8, 'ended', 100_003);
  expect((await io.read()).call?.endedAt).toBe(100_003);
  expect((await io.read()).probe?.status).toBe('answered');
});
it('refuses unrelated windows, stopped probes and expired observations', async () => {
  const io = fixture();
  expect((await callEvent(io, 99, 'answered', 100_000)).endAllowed).toBe(false);
  expect((await callEvent(io, 8, 'answered', 120_001)).endAllowed).toBe(false);
  await io.write({ stopped: true });
  expect((await callEvent(io, 8, 'answered', 100_000)).endAllowed).toBe(false);
  expect((await io.read()).probe?.status).toBe('unknown');
});
