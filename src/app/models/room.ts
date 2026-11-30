import type { PublicQuestion, QuestionSource } from './question';

export type RoomStatus = 'lobby' | 'question' | 'reveal' | 'finished';

export interface Room {
  code: string;
  hostId: string;
  status: RoomStatus;
  questionIndex: number;
  questionStartedAt: number;
  revealStartedAt: number;
  durationMs: number;
  revealMs: number;
  questions: PublicQuestion[];
  correctIndex: number | null;
  revealedCorrect: number[];
  questionSource: QuestionSource;
  createdAt: string;
}

const STATUSES: readonly RoomStatus[] = ['lobby', 'question', 'reveal', 'finished'];

export function readRoom(data: unknown): Room | null {
  if (typeof data !== 'object' || data === null) {
    return null;
  }

  const room = data as Room;
  if (!STATUSES.includes(room.status)) {
    return null;
  }
  if (typeof room.code !== 'string' || typeof room.hostId !== 'string') {
    return null;
  }
  if (typeof room.durationMs !== 'number' || typeof room.questionIndex !== 'number') {
    return null;
  }
  if (!Array.isArray(room.questions) || !Array.isArray(room.revealedCorrect)) {
    return null;
  }

  return room;
}
