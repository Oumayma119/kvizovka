import type { Answer } from '../models/answer';
import type { Player } from '../models/player';
import type { Room, RoomStatus } from '../models/room';

// A correct answer scores 200 to 1000 points. A faster answer scores more.
// A wrong answer scores 0. The host moves the round when time runs out or everyone has answered.

export const QUESTION_MS = 20_000;
export const REVEAL_MS = 4_500;
export const MIN_CORRECT_POINTS = 200;
export const MAX_POINTS = 1000;

export type HostAction = 'wait' | 'reveal' | 'next' | 'finish';

export interface ScoreRow {
  playerId: string;
  name: string;
  avatar: string;
  score: number;
  correctCount: number;
}

export function pointsForAnswer(correct: boolean, elapsedMs: number, durationMs: number): number {
  if (!correct || durationMs <= 0) {
    return 0;
  }

  const elapsed = Math.min(Math.max(elapsedMs, 0), durationMs);
  const remainingRatio = (durationMs - elapsed) / durationMs;
  const extra = Math.round((MAX_POINTS - MIN_CORRECT_POINTS) * remainingRatio);
  return MIN_CORRECT_POINTS + extra;
}

export function scoreAnswers(
  answers: readonly Answer[],
  revealedCorrect: readonly number[],
  durationMs: number,
): { score: number; correctCount: number } {
  const seen = new Set<number>();
  let score = 0;
  let correctCount = 0;

  for (const answer of answers) {
    if (seen.has(answer.questionIndex)) {
      continue;
    }
    seen.add(answer.questionIndex);

    const correctIndex = revealedCorrect[answer.questionIndex];
    if (correctIndex === undefined) {
      continue;
    }

    const correct = answer.choiceIndex === correctIndex;
    score += pointsForAnswer(correct, answer.elapsedMs, durationMs);
    if (correct) {
      correctCount += 1;
    }
  }

  return { score, correctCount };
}

export function buildLeaderboard(
  players: readonly Player[],
  answers: readonly Answer[],
  room: Room | null,
): ScoreRow[] {
  if (!room) {
    return [];
  }

  const rows = players.map((player) => {
    const mine = answers.filter((answer) => answer.playerId === player.id);
    const scored = scoreAnswers(mine, room.revealedCorrect, room.durationMs);
    return {
      playerId: player.id,
      name: player.name,
      avatar: player.avatar,
      score: scored.score,
      correctCount: scored.correctCount,
    };
  });

  rows.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'en'));
  return rows;
}

export function nextHostAction(state: {
  status: RoomStatus;
  questionIndex: number;
  questionCount: number;
  questionStartedAt: number;
  revealStartedAt: number;
  now: number;
  durationMs: number;
  revealMs: number;
  answerCount: number;
  playerCount: number;
}): HostAction {
  if (state.status === 'question') {
    const elapsed = state.now - state.questionStartedAt;
    const everyone = state.playerCount > 0 && state.answerCount >= state.playerCount;
    if (everyone || elapsed >= state.durationMs) {
      return 'reveal';
    }
    return 'wait';
  }

  if (state.status === 'reveal' && state.now - state.revealStartedAt >= state.revealMs) {
    return state.questionIndex + 1 >= state.questionCount ? 'finish' : 'next';
  }

  return 'wait';
}
