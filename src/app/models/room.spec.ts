import { readRoom } from './room';

describe('readRoom', () => {
  const valid = {
    code: 'ABCD',
    hostId: 'host',
    status: 'lobby',
    questionIndex: 0,
    questionStartedAt: 0,
    revealStartedAt: 0,
    durationMs: 20000,
    revealMs: 4500,
    questions: [],
    correctIndex: null,
    revealedCorrect: [],
    questionSource: 'offline',
    createdAt: '2026-11-14T10:00:00.000Z',
  };

  it('accepts a room written by the app', () => {
    expect(readRoom(valid)?.code).toBe('ABCD');
  });

  it('rejects a document with an unknown status', () => {
    expect(readRoom({ ...valid, status: 'pause' })).toBeNull();
    expect(readRoom(null)).toBeNull();
  });
});
