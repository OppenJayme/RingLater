import { describe, expect, it } from 'vitest';
import {
  canBindCall,
  isAnswered,
  isCallWindow,
  type CallObservation,
} from '../src/call-observation';

const call: CallObservation = {
  probeId: 'probe',
  recipient: 'Test Person',
  origin: 'https://www.facebook.com',
  openerTabId: 7,
  expires: 120_000,
};
describe('call-window safety', () => {
  it('accepts only supported call windows, not arbitrary Facebook pages', () => {
    expect(isCallWindow('https://www.facebook.com/groupcall/ROOM:123/')).toBe(
      true,
    );
    expect(isCallWindow('https://www.messenger.com/groupcall/ROOM:/')).toBe(
      true,
    );
    expect(isCallWindow('https://www.facebook.com/messages/t/123')).toBe(false);
    expect(
      isCallWindow('https://www.facebook.com.attacker.test/groupcall/ROOM:/'),
    ).toBe(false);
    expect(
      isCallWindow('https://user:password@www.facebook.com/groupcall/ROOM:/'),
    ).toBe(false);
  });
  it('requires the exact opener, origin, bound tab and unexpired observation', () => {
    const url = 'https://www.facebook.com/groupcall/ROOM:123/';
    expect(canBindCall(call, url, 8, 7, 100_000)).toBe(true);
    expect(canBindCall(call, url, 8, undefined, 100_000)).toBe(false);
    expect(canBindCall(call, url, 8, 99, 100_000)).toBe(false);
    expect(canBindCall(call, url, 8, 7, 120_001)).toBe(false);
    expect(
      canBindCall(call, url.replace('facebook', 'messenger'), 8, 7, 100_000),
    ).toBe(false);
    expect(canBindCall({ ...call, tabId: 9 }, url, 8, 7, 100_000)).toBe(false);
    expect(canBindCall({ ...call, endedAt: 110_000 }, url, 8, 7, 115_000)).toBe(
      false,
    );
  });
  it('requires the observed exact in-call heading, never calling or another recipient', () => {
    expect(isAnswered('Test Person', ['In call with Test Person'])).toBe(true);
    expect(isAnswered('Test Person', ['Calling…', 'Test Person'])).toBe(false);
    expect(isAnswered('Test Person', ['In call with Other Person'])).toBe(
      false,
    );
    expect(isAnswered('Test Person', ['Call ended'])).toBe(false);
  });
});
