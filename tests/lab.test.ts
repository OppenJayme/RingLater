import { describe, expect, it } from 'vitest';
import {
  due,
  emptyState,
  ready,
  recover,
  schedule,
  type LabIO,
  type State,
} from '../src/lab';

function fixture() {
  let state: State = structuredClone(emptyState);
  const opened: string[] = [];
  const clicks: string[] = [];
  const alarms = new Map<string, number>();
  const io: LabIO = {
    read: async () => structuredClone(state),
    write: async (value) => {
      state = { ...state, ...value };
    },
    alarm: async (name, when) => {
      alarms.set(name, when);
    },
    clear: async (name) => {
      alarms.delete(name);
    },
    open: async (url) => {
      opened.push(url);
      return 7;
    },
    send: async (_id, probe) => {
      clicks.push(probe.id);
      return {
        clickDispatched: true,
        verified: true,
        detail: 'Native click dispatched; result unknown.',
      };
    },
  };
  return { io, opened, clicks, alarms };
}
const input = {
  url: 'https://www.messenger.com/t/123',
  recipient: 'Test Person',
  consent: true,
  due: 100_000,
};

describe('persistent feasibility engine', () => {
  it('persists a canonical validated occurrence and alarm', async () => {
    const { io, alarms } = fixture();
    const probe = await schedule(
      io,
      { ...input, url: `${input.url}?private=discard` },
      0,
    );
    expect(probe.url).toBe(input.url);
    expect(alarms.get('probe')).toBe(100_000);
    expect((await io.read()).stopped).toBe(false);
  });
  it('rejects replacing an active probe and rejects missing consent', async () => {
    const { io } = fixture();
    await expect(
      schedule(io, { ...input, consent: false }, 0),
    ).rejects.toThrow();
    await schedule(io, input, 0);
    await expect(schedule(io, input, 0)).rejects.toThrow();
  });
  it('claims before opening and never opens twice for a duplicate alarm', async () => {
    const { io, opened } = fixture();
    await schedule(io, input, 0);
    const open = io.open;
    io.open = async (url) => {
      expect((await io.read()).probe?.status).toBe('initiating');
      return open(url);
    };
    await due(io, 100_000);
    await due(io, 100_000);
    expect(opened).toEqual([input.url]);
  });
  it('does not open early or replay a stale occurrence', async () => {
    const { io, opened } = fixture();
    await schedule(io, input, 0);
    await due(io, 99_999);
    expect(opened).toEqual([]);
    await due(io, 160_001);
    expect(opened).toEqual([]);
    expect((await io.read()).probe?.status).toBe('missed');
  });
  it('stops cancelled probes before opening', async () => {
    const { io, opened } = fixture();
    await schedule(io, input, 0);
    await io.write({ stopped: true });
    await due(io, 100_000);
    expect(opened).toEqual([]);
    expect((await io.read()).probe?.status).toBe('cancelled');
  });
  it('dispatches once only to the recorded tab and records unknown rather than answered', async () => {
    const { io, clicks } = fixture();
    await schedule(io, input, 0);
    await due(io, 100_000);
    await ready(io, 999, 100_001);
    expect(clicks).toEqual([]);
    await ready(io, 7, 100_001);
    await ready(io, 7, 100_002);
    expect(clicks).toHaveLength(1);
    expect((await io.read()).history[0]).toMatchObject({
      status: 'unknown',
      clickDispatched: true,
    });
  });
  it('suppresses dispatch after emergency stop', async () => {
    const { io, clicks } = fixture();
    await schedule(io, input, 0);
    await due(io, 100_000);
    await io.write({ stopped: true });
    await ready(io, 7, 100_001);
    expect(clicks).toEqual([]);
  });
  it('does not replace a cancellation with a late provider result', async () => {
    const { io } = fixture();
    await schedule(io, input, 0);
    await due(io, 100_000);
    io.send = async () => {
      const state = await io.read();
      await io.write({
        stopped: true,
        probe: { ...state.probe!, status: 'cancelled' },
      });
      return { clickDispatched: true };
    };
    await ready(io, 7, 100_001);
    expect((await io.read()).probe?.status).toBe('cancelled');
  });
  it('never retries ambiguous dispatch failures', async () => {
    const { io, clicks } = fixture();
    await schedule(io, input, 0);
    await due(io, 100_000);
    io.send = async () => {
      throw new Error('Disconnected');
    };
    await ready(io, 7, 100_001);
    await recover(io, 110_000);
    expect(clicks).toEqual([]);
    expect((await io.read()).probe?.status).toBe('unknown');
  });
  it('restores alarms from persisted scheduled state', async () => {
    const { io, alarms } = fixture();
    await schedule(io, input, 0);
    alarms.clear();
    await recover(io, 50_000);
    expect(alarms.get('probe')).toBe(100_000);
  });
  it('marks interrupted claims unknown without replaying after restart', async () => {
    const { io, opened, clicks } = fixture();
    await schedule(io, input, 0);
    await due(io, 100_000);
    await recover(io, 140_000);
    await ready(io, 7, 140_001);
    expect(opened).toHaveLength(1);
    expect(clicks).toEqual([]);
    expect((await io.read()).probe?.status).toBe('unknown');
  });
  it('rejects late readiness and handles failure to open a tab', async () => {
    const { io, clicks } = fixture();
    await schedule(io, input, 0);
    await due(io, 100_000);
    await ready(io, 7, 130_001);
    expect(clicks).toEqual([]);
    expect((await io.read()).probe?.status).toBe('unknown');
    await schedule(io, input, 0);
    io.open = async () => {
      throw new Error('No tab');
    };
    await due(io, 100_000);
    expect((await io.read()).probe?.status).toBe('failed');
  });
});
