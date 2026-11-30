import type { RawTriviaQuestion, StoredQuestion } from '../models/question';

import { buildQuestion, seededRandom } from './questions';

const OFFLINE: readonly RawTriviaQuestion[] = [
  {
    category: 'Backup set',
    question: 'What is the capital of the Czech Republic?',
    correct_answer: 'Prague',
    incorrect_answers: ['Brno', 'Ostrava', 'Pilsen'],
  },
  {
    category: 'Backup set',
    question: 'How many days are in a leap year?',
    correct_answer: '366',
    incorrect_answers: ['365', '364', '367'],
  },
  {
    category: 'Backup set',
    question: 'Which planet is closest to the Sun?',
    correct_answer: 'Mercury',
    incorrect_answers: ['Venus', 'Mars', 'Jupiter'],
  },
  {
    category: 'Backup set',
    question: 'What is 12 × 12?',
    correct_answer: '144',
    incorrect_answers: ['124', '132', '148'],
  },
  {
    category: 'Backup set',
    question: 'What color do you get by mixing blue and yellow?',
    correct_answer: 'Green',
    incorrect_answers: ['Purple', 'Orange', 'Brown'],
  },
  {
    category: 'Backup set',
    question: 'Which river is the longest in the Czech Republic?',
    correct_answer: 'Elbe',
    incorrect_answers: ['Vltava', 'Morava', 'Ohře'],
  },
  {
    category: 'Backup set',
    question: 'Which gas makes up most of the air?',
    correct_answer: 'Nitrogen',
    incorrect_answers: ['Oxygen', 'Carbon dioxide', 'Hydrogen'],
  },
  {
    category: 'Backup set',
    question: 'In which year did the independent Czech Republic begin?',
    correct_answer: '1993',
    incorrect_answers: ['1989', '1918', '2004'],
  },
  {
    category: 'Backup set',
    question: 'How many sides does a hexagon have?',
    correct_answer: '6',
    incorrect_answers: ['5', '8', '7'],
  },
  {
    category: 'Backup set',
    question: 'What is the chemical formula of water?',
    correct_answer: 'H2O',
    incorrect_answers: ['CO2', 'O2', 'NaCl'],
  },
];

export function offlineQuestions(amount: number): StoredQuestion[] {
  return OFFLINE.slice(0, amount).map((item, index) => buildQuestion(item, seededRandom(2026 + index)));
}
