import { describe, expect, it } from 'vitest';
import {
  conversation,
  validateProbe,
  canExecute,
  verifyRecipient,
} from '../src/safety';

const probe = {
  id: 'test-id',
  url: 'https://www.messenger.com/e2ee/t/1234567890',
  recipient: 'Test Person',
  consent: true,
  due: 100_000,
  status: 'scheduled' as const,
};

describe('recipient safety', () => {
  it('accepts and canonicalizes encrypted conversation links', () => {
    expect(conversation(`${probe.url}?tracking=discarded`)).toEqual({
      id: '1234567890',
      url: probe.url,
    });
  });
  it.each([
    'https://www.facebook.com/messages/e2ee/t/1234567890',
    'https://www.facebook.com/messages/t/1234567890',
    'https://facebook.com/messages/e2ee/t/1234567890',
  ])('accepts Facebook conversation URLs: %s', (url) => {
    expect(conversation(`${url}/?tracking=discarded`).url).toBe(
      url.replace('https://facebook.com/', 'https://www.facebook.com/'),
    );
    expect(verifyRecipient(probe, url, ['Test Person'])).toBe(true);
    expect(
      verifyRecipient(probe, url.replace('1234567890', '999'), ['Test Person']),
    ).toBe(false);
  });
  it.each([
    'http://www.messenger.com/t/123',
    'https://www.messenger.com.attacker.test/t/123',
    'https://user:password@www.messenger.com/t/123',
    'https://www.messenger.com/groupcall/123',
    'https://www.messenger.com/t/123/other',
    'https://www.facebook.com.attacker.test/messages/t/123',
    'https://www.facebook.com/t/123',
    'https://www.messenger.com/messages/t/123',
    'https://www.facebook.com/messages/t/123/other',
    'https://user:password@www.facebook.com/messages/t/123',
    'http://www.facebook.com/messages/t/123',
  ])('rejects unsupported or deceptive links: %s', (url) => {
    expect(() => conversation(url)).toThrow();
  });
  it('requires explicit consent and a recipient name', () => {
    expect(() => validateProbe({ ...probe, consent: false }, 0)).toThrow();
    expect(() => validateProbe({ ...probe, recipient: ' ' }, 0)).toThrow();
  });
  it('requires a future bounded test time', () => {
    expect(() => validateProbe({ ...probe, due: NaN }, 0)).toThrow();
    expect(() => validateProbe(probe, 100_001)).toThrow();
    expect(() => validateProbe({ ...probe, due: 90_000_000 }, 0)).toThrow();
  });
  it('rejects changed conversation IDs and wrong recipients', () => {
    expect(verifyRecipient(probe, probe.url, ['Test Person'])).toBe(true);
    expect(
      verifyRecipient(probe, 'https://www.messenger.com/t/999', [
        'Test Person',
      ]),
    ).toBe(false);
    expect(verifyRecipient(probe, probe.url, ['Other Person'])).toBe(false);
    expect(
      verifyRecipient(probe, probe.url, ['Conversation with Test Person']),
    ).toBe(false);
  });
});

describe('one-shot execution gate', () => {
  it('allows only a due, unclaimed occurrence within grace', () => {
    expect(canExecute(probe, false, 100_000)).toBe(true);
    expect(canExecute(probe, false, 99_999)).toBe(false);
    expect(canExecute(probe, false, 160_001)).toBe(false);
    expect(canExecute({ ...probe, status: 'initiating' }, false, 100_000)).toBe(
      false,
    );
    expect(canExecute(probe, true, 100_000)).toBe(false);
  });
});
