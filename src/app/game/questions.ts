import type { PublicQuestion, QuestionSource, RawTriviaQuestion, StoredQuestion } from '../models/question';

export interface TriviaCategory {
  id: number;
  label: string;
}

export const TRIVIA_CATEGORIES: readonly TriviaCategory[] = [
  { id: 0, label: 'Random mix' },
  { id: 9, label: 'General knowledge' },
  { id: 17, label: 'Science and nature' },
  { id: 18, label: 'Computers' },
  { id: 21, label: 'Sports' },
  { id: 22, label: 'Geography' },
  { id: 23, label: 'History' },
];

export const DIFFICULTIES = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
] as const;

const ENTITIES: Readonly<Record<string, string>> = {
  '&quot;': '"',
  '&#039;': "'",
  '&apos;': "'",
  '&eacute;': 'é',
  '&aacute;': 'á',
  '&iacute;': 'í',
  '&ntilde;': 'ñ',
  '&ouml;': 'ö',
  '&uuml;': 'ü',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&hellip;': '…',
  '&amp;': '&',
};

export function decodeTrivia(value: string): string {
  let text = value;
  try {
    text = decodeURIComponent(value);
  } catch {
    // Invalid percent-encoding stays as the original text.
  }

  for (const [entity, character] of Object.entries(ENTITIES)) {
    text = text.replaceAll(entity, character);
  }

  return text;
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = copy[index];
    const other = copy[swapIndex];
    if (current === undefined || other === undefined) {
      continue;
    }
    copy[index] = other;
    copy[swapIndex] = current;
  }

  return copy;
}

export function seededRandom(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) {
    state += 2147483646;
  }

  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

export function buildQuestion(raw: RawTriviaQuestion, random: () => number = Math.random): StoredQuestion {
  const correct = decodeTrivia(raw.correct_answer);
  const choices = shuffle([correct, ...raw.incorrect_answers.map((item) => decodeTrivia(item))], random);
  const correctIndex = choices.indexOf(correct);

  if (choices.length < 2 || correctIndex < 0) {
    throw new Error('The question does not have usable answers.');
  }

  return {
    text: decodeTrivia(raw.question),
    choices,
    correctIndex,
    category: decodeTrivia(raw.category),
  };
}

export function toPublicQuestion(question: StoredQuestion): PublicQuestion {
  return {
    text: question.text,
    choices: question.choices,
    category: question.category,
  };
}

export function sourceNote(source: QuestionSource): string {
  if (source === 'offline') {
    return 'Open Trivia DB did not respond. You are playing backup questions stored in the app.';
  }

  return 'Questions come from Open Trivia DB.';
}
