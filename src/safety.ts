export interface Probe {
  id: string;
  url: string;
  recipient: string;
  consent: boolean;
  due: number;
  status:
    | 'scheduled'
    | 'initiating'
    | 'unknown'
    | 'failed'
    | 'cancelled'
    | 'missed'
    | 'answered';
}

export function conversation(value: string): { id: string; url: string } {
  const url = new URL(value);
  if (url.hostname === 'facebook.com') url.hostname = 'www.facebook.com';
  const facebook = url.origin === 'https://www.facebook.com';
  const match = (
    facebook
      ? /^\/messages\/(?:e2ee\/)?t\/(\d+)\/?$/
      : /^\/(?:e2ee\/)?t\/(\d+)\/?$/
  ).exec(url.pathname);
  if (
    (!facebook && url.origin !== 'https://www.messenger.com') ||
    url.username ||
    url.password ||
    !match?.[1]
  ) {
    throw new Error(
      'Use an HTTPS Messenger /t/numeric-id or Facebook /messages/t/numeric-id conversation URL (e2ee supported).',
    );
  }
  return {
    id: match[1],
    url: `${url.origin}${url.pathname.replace(/\/$/, '')}`,
  };
}
export function validateProbe(value: unknown, now: number): Probe {
  if (!value || typeof value !== 'object') throw new Error('Invalid test.');
  const p = value as Record<string, unknown>;
  if (
    typeof p.recipient !== 'string' ||
    !p.recipient.trim() ||
    p.recipient.length > 100 ||
    p.consent !== true
  ) {
    throw new Error(
      'Enter the exact recipient name and confirm consent for one test call.',
    );
  }
  if (typeof p.url !== 'string') throw new Error('Conversation URL required.');
  const { url } = conversation(p.url);
  if (
    typeof p.due !== 'number' ||
    !Number.isFinite(p.due) ||
    p.due <= now ||
    p.due > now + 86_400_000
  ) {
    throw new Error('Choose a future test time within 24 hours.');
  }
  return {
    id: crypto.randomUUID(),
    url,
    recipient: p.recipient.trim(),
    consent: true,
    due: p.due,
    status: 'scheduled',
  };
}
export function verifyRecipient(
  probe: Probe,
  url: string,
  headings: string[],
): boolean {
  try {
    return (
      conversation(probe.url).id === conversation(url).id &&
      headings.includes(probe.recipient)
    );
  } catch {
    return false;
  }
}
export function canExecute(
  probe: Probe,
  stopped: boolean,
  now: number,
): boolean {
  return (
    !stopped &&
    probe.consent === true &&
    probe.status === 'scheduled' &&
    Number.isFinite(probe.due) &&
    now >= probe.due &&
    now - probe.due <= 60_000
  );
}
