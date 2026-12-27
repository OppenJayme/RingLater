export interface CallObservation {
  probeId: string;
  recipient: string;
  origin: string;
  openerTabId: number;
  tabId?: number;
  expires: number;
  answeredAt?: number;
  endRequested?: boolean;
  endClickAt?: number;
  endedAt?: number;
}

export function isCallWindow(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      ['https://www.facebook.com', 'https://www.messenger.com'].includes(
        url.origin,
      ) &&
      !url.username &&
      !url.password &&
      /^\/groupcall\/ROOM:\d*\/?$/.test(url.pathname)
    );
  } catch {
    return false;
  }
}
export function canBindCall(
  call: CallObservation,
  url: string,
  tabId: number,
  opener: number | undefined,
  now: number,
): boolean {
  return (
    isCallWindow(url) &&
    new URL(url).origin === call.origin &&
    opener === call.openerTabId &&
    (call.tabId === undefined || call.tabId === tabId) &&
    now <= call.expires &&
    !call.endedAt
  );
}
export function isAnswered(recipient: string, headings: string[]): boolean {
  return headings.includes(`In call with ${recipient}`);
}
