import { canExecute, validateProbe, type Probe } from './safety';
import type { CallObservation } from './call-observation';

export interface Attempt {
  probeId: string;
  at: number;
  status: Probe['status'];
  detail: string;
  verified?: boolean;
  clickDispatched?: boolean;
  activation?: boolean;
}

export interface State {
  schemaVersion: 1;
  stopped: boolean;
  probe?: Probe;
  tabId?: number;
  dispatched?: boolean;
  deadline?: number;
  call?: CallObservation;
  history: Attempt[];
}

export interface LabIO {
  read(): Promise<State>;
  write(value: Partial<State>): Promise<void>;
  alarm(name: string, when: number): Promise<void>;
  clear(name: string): Promise<void>;
  open(url: string): Promise<number>;
  send(tabId: number, probe: Probe): Promise<Partial<Attempt>>;
}

export const emptyState: State = {
  schemaVersion: 1,
  stopped: true,
  history: [],
};

// Call under one Web Lock; persistence is the source of truth across worker restarts.
export async function schedule(
  io: LabIO,
  value: unknown,
  now: number,
): Promise<Probe> {
  const state = await io.read();
  if (
    state.call?.tabId !== undefined &&
    !state.call.endedAt &&
    state.call.expires > now &&
    !state.stopped
  ) {
    throw new Error(
      'A call is still being observed. End it and stop the test before scheduling another.',
    );
  }
  if (state.probe && ['scheduled', 'initiating'].includes(state.probe.status)) {
    throw new Error('Stop the pending test before creating another.');
  }
  const probe = validateProbe(value, now);
  await io.write({
    probe,
    stopped: false,
    tabId: undefined,
    dispatched: false,
    deadline: undefined,
    call: undefined,
  });
  await io.alarm('probe', probe.due);
  return probe;
}

export async function finish(
  io: LabIO,
  probe: Probe,
  result: Partial<Attempt>,
): Promise<void> {
  const state = await io.read();
  if (state.probe?.id !== probe.id || state.probe.status !== 'initiating')
    return;
  const status = state.stopped
    ? 'cancelled'
    : result.status === 'failed'
      ? 'failed'
      : 'unknown';
  const entry: Attempt = {
    probeId: probe.id,
    at: Date.now(),
    ...result,
    status,
    detail: result.detail ?? 'Outcome not observable.',
  };
  await io.write({
    probe: { ...probe, status },
    history: [...state.history, entry].slice(-100),
  });
  await io.clear('watchdog');
}

export async function due(io: LabIO, now: number): Promise<void> {
  const state = await io.read();
  const probe = state.probe;
  if (!probe || probe.status !== 'scheduled') return;
  if (!canExecute(probe, state.stopped, now)) {
    if (now > probe.due + 60_000 || state.stopped) {
      const status: Probe['status'] = state.stopped ? 'cancelled' : 'missed';
      await io.write({
        probe: { ...probe, status },
        history: [
          ...state.history,
          {
            probeId: probe.id,
            at: now,
            status,
            detail: 'Skipped; stopped or outside the 60-second grace period.',
          },
        ].slice(-100),
      });
    }
    return;
  }
  await io.write({
    probe: { ...probe, status: 'initiating' },
    deadline: now + 30_000,
    dispatched: false,
  });
  await io.alarm('watchdog', now + 30_000);
  try {
    const tabId = await io.open(probe.url);
    await io.write({ tabId });
  } catch {
    await finish(io, probe, {
      status: 'failed',
      detail: 'Could not open the Messenger conversation.',
    });
  }
}

export async function ready(
  io: LabIO,
  tabId: number,
  now: number,
): Promise<void> {
  const state = await io.read();
  const probe = state.probe;
  if (
    !probe ||
    probe.status !== 'initiating' ||
    state.stopped ||
    state.tabId !== tabId ||
    state.dispatched
  )
    return;
  if (!state.deadline || now > state.deadline) {
    await finish(io, probe, {
      detail: 'Initialization deadline passed; no replay.',
    });
    return;
  }
  await io.write({ dispatched: true });
  await io.write({
    call: {
      probeId: probe.id,
      recipient: probe.recipient,
      origin: new URL(probe.url).origin,
      openerTabId: tabId,
      expires: now + 120_000,
    },
  });
  try {
    await finish(io, probe, await io.send(tabId, probe));
  } catch {
    await finish(io, probe, {
      detail:
        'Content script disconnected; dispatch outcome unknown. No retry.',
    });
  }
}

export async function recover(io: LabIO, now: number): Promise<void> {
  const state = await io.read();
  if (state.probe?.status === 'scheduled' && !state.stopped) {
    if (state.probe.due <= now) await due(io, now);
    else await io.alarm('probe', state.probe.due);
  }
  if (state.probe?.status === 'initiating') {
    if (!state.deadline || now >= state.deadline)
      await finish(io, state.probe, {
        detail: 'Interrupted or timed out. No replay and no automatic retry.',
      });
    else await io.alarm('watchdog', state.deadline);
  }
}
