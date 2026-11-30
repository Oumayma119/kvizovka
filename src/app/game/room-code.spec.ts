import { makeRoomCode, normalizeCode } from './room-code';

describe('room code', () => {
  it('builds four letters from the alphabet', () => {
    expect(makeRoomCode(() => 0)).toBe('AAAA');
    expect(makeRoomCode(() => 0.999999)).toHaveLength(4);
  });

  it('normalizes spaces and lowercase', () => {
    expect(normalizeCode(' ab-12 ')).toBe('AB12');
  });
});
