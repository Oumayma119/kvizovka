import type { Answer } from '../models/answer';
import type { Player } from '../models/player';
import type { Room } from '../models/room';

import {
  MAX_POINTS,
  MIN_CORRECT_POINTS,
  buildLeaderboard,
  nextHostAction,
  pointsForAnswer,
  scoreAnswers,
} from './game-rules';

function room(partial: Partial<Room> = {}): Room {
  return {
    code: 'ABCD',
    hostId: 'host',
    status: 'reveal',
    questionIndex: 0,
    questionStartedAt: 0,
    revealStartedAt: 0,
    durationMs: 20_000,
    revealMs: 4_500,
    questions: [{ text: 'Question', choices: ['a', 'b', 'c', 'd'], category: 'Test' }],
    correctIndex: 1,
    revealedCorrect: [1],
    questionSource: 'offline',
    createdAt: '2026-11-14T10:00:00.000Z',
    ...partial,
  };
}

describe('pointsForAnswer', () => {
  it('gives zero for a wrong answer', () => {
    expect(pointsForAnswer(false, 0, 20_000)).toBe(0);
  });

  it('gives full points for an instant correct answer', () => {
    expect(pointsForAnswer(true, 0, 20_000)).toBe(MAX_POINTS);
  });

  it('keeps a small reward for a correct answer at the last moment', () => {
    expect(pointsForAnswer(true, 20_000, 20_000)).toBe(MIN_CORRECT_POINTS);
  });

  it('scores the middle of the timer between the limits', () => {
    expect(pointsForAnswer(true, 10_000, 20_000)).toBe(600);
  });

  it('clamps time that falls outside the question', () => {
    expect(pointsForAnswer(true, -100, 20_000)).toBe(MAX_POINTS);
    expect(pointsForAnswer(true, 50_000, 20_000)).toBe(MIN_CORRECT_POINTS);
  });
});

describe('scoreAnswers', () => {
  const answers: Answer[] = [
    { playerId: 'a', questionIndex: 0, choiceIndex: 1, elapsedMs: 0 },
    { playerId: 'a', questionIndex: 1, choiceIndex: 0, elapsedMs: 0 },
  ];

  it('ignores a question that is not revealed yet', () => {
    const scored = scoreAnswers(answers, [1], 20_000);
    expect(scored).toEqual({ score: MAX_POINTS, correctCount: 1 });
  });

  it('counts one answer when the same question arrives twice', () => {
    const first = answers[0];
    expect(first).toBeDefined();
    const scored = scoreAnswers(
      [first as Answer, { playerId: 'a', questionIndex: 0, choiceIndex: 0, elapsedMs: 0 }],
      [1],
      20_000,
    );
    expect(scored.correctCount).toBe(1);
  });
});

describe('buildLeaderboard', () => {
  const players: Player[] = [
    { id: 'slow', name: 'Bára', avatar: '', joinedAt: '2026-11-14T10:00:00.000Z' },
    { id: 'fast', name: 'Adam', avatar: '', joinedAt: '2026-11-14T10:00:01.000Z' },
  ];

  it('orders players by score and then by name', () => {
    const rows = buildLeaderboard(
      players,
      [
        { playerId: 'slow', questionIndex: 0, choiceIndex: 1, elapsedMs: 10_000 },
        { playerId: 'fast', questionIndex: 0, choiceIndex: 1, elapsedMs: 0 },
      ],
      room(),
    );

    expect(rows.map((row) => row.playerId)).toEqual(['fast', 'slow']);
    expect(rows[0]?.score).toBeGreaterThan(rows[1]?.score ?? 0);
  });
});

describe('nextHostAction', () => {
  const base = {
    status: 'question' as const,
    questionIndex: 0,
    questionCount: 3,
    questionStartedAt: 1_000,
    revealStartedAt: 0,
    now: 1_000,
    durationMs: 20_000,
    revealMs: 4_500,
    answerCount: 0,
    playerCount: 2,
  };

  it('waits while the question is still open', () => {
    expect(nextHostAction(base)).toBe('wait');
  });

  it('reveals when everybody has answered', () => {
    expect(nextHostAction({ ...base, answerCount: 2, now: 2_000 })).toBe('reveal');
  });

  it('reveals when the timer runs out', () => {
    expect(nextHostAction({ ...base, now: 21_000 })).toBe('reveal');
  });

  it('does not treat an empty room as everybody answered', () => {
    expect(nextHostAction({ ...base, playerCount: 0, answerCount: 0 })).toBe('wait');
  });

  it('waits out the reveal pause', () => {
    expect(
      nextHostAction({
        ...base,
        status: 'reveal',
        revealStartedAt: 5_000,
        now: 6_000,
      }),
    ).toBe('wait');
  });

  it('moves to the next question after the reveal', () => {
    expect(
      nextHostAction({
        ...base,
        status: 'reveal',
        revealStartedAt: 5_000,
        now: 10_000,
      }),
    ).toBe('next');
  });

  it('finishes after the last reveal', () => {
    expect(
      nextHostAction({
        ...base,
        status: 'reveal',
        questionIndex: 2,
        revealStartedAt: 5_000,
        now: 10_000,
      }),
    ).toBe('finish');
  });

  it('stays in the lobby until the host starts', () => {
    expect(nextHostAction({ ...base, status: 'lobby' })).toBe('wait');
  });
});
