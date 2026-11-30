import type { QuestionSource } from './question';

export interface GameRecord {
  id: string;
  code: string;
  score: number;
  correctCount: number;
  questionCount: number;
  playedAt: string;
  source: QuestionSource;
}

export function isGameRecord(value: unknown): value is GameRecord {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'code' in value &&
    typeof value.code === 'string' &&
    'score' in value &&
    typeof value.score === 'number' &&
    'correctCount' in value &&
    typeof value.correctCount === 'number' &&
    'questionCount' in value &&
    typeof value.questionCount === 'number' &&
    'playedAt' in value &&
    typeof value.playedAt === 'string' &&
    'source' in value &&
    (value.source === 'opentdb' || value.source === 'offline')
  );
}
