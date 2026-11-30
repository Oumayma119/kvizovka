export interface RawTriviaQuestion {
  category: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
}

export interface StoredQuestion {
  text: string;
  choices: string[];
  correctIndex: number;
  category: string;
}

export interface PublicQuestion {
  text: string;
  choices: string[];
  category: string;
}

export type QuestionSource = 'opentdb' | 'offline';
