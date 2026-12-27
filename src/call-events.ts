import type { LabIO } from './lab';

export async function callEvent(
  io: LabIO,
  tabId: number,
  event: 'answered' | 'hangup-dispatched' | 'ended',
  now: number,
): Promise<{ endAllowed: boolean }> {
  const state = await io.read();
  const call = state.call;
  if (
    state.stopped ||
    !call ||
    call.tabId !== tabId ||
    state.probe?.id !== call.probeId ||
    now > call.expires ||
    call.endedAt
  )
    return { endAllowed: false };
  let endAllowed = false;
  let detail: string;
  if (event === 'answered' && !call.answeredAt && !call.endRequested) {
    call.answeredAt = now;
    call.endRequested = true;
    endAllowed = true;
    detail =
      'Exact recipient in-call heading observed. Answer recorded; immediate hang-up authorized.';
  } else if (
    event === 'hangup-dispatched' &&
    call.endRequested &&
    !call.endClickAt
  ) {
    call.endClickAt = now;
    detail =
      'Answered. End call button clicked; termination not yet confirmed.';
  } else if (event === 'ended' && call.endClickAt) {
    call.endedAt = now;
    detail = 'Answered. End call button clicked and call-ended UI observed.';
  } else return { endAllowed: false };
  const entry = {
    probeId: call.probeId,
    at: now,
    status: 'answered' as const,
    detail,
  };
  const existing = state.history.findIndex(
    (item) => item.probeId === call.probeId,
  );
  const history = [...state.history];
  if (existing >= 0) history[existing] = { ...history[existing]!, ...entry };
  else history.push(entry);
  await io.write({
    call,
    probe: { ...state.probe, status: 'answered' },
    history: history.slice(-100),
  });
  return { endAllowed };
}
