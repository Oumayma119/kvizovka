import { offlineQuestions } from './offline-questions';
import { buildQuestion, decodeTrivia, shuffle } from './questions';

describe('decodeTrivia', () => {
  it('decodes URL text from Open Trivia DB', () => {
    expect(decodeTrivia('What%20was%20the%20first%3F')).toBe('What was the first?');
  });

  it('decodes the HTML entities the API sometimes returns', () => {
    expect(decodeTrivia('Tom&amp;Jerry &#039;Hi&#039;')).toBe("Tom&Jerry 'Hi'");
  });
});

describe('buildQuestion', () => {
  it('keeps the correct text on the stored index after shuffling', () => {
    const question = buildQuestion(
      {
        category: 'History',
        question: 'What%20was%20it%3F',
        correct_answer: 'Golf',
        incorrect_answers: ['Football', 'Tennis', 'Soccer'],
      },
      () => 0,
    );

    expect(question.text).toBe('What was it?');
    expect(question.choices).toHaveLength(4);
    expect(question.choices[question.correctIndex]).toBe('Golf');
  });
});

describe('shuffle', () => {
  it('returns the same items', () => {
    expect(shuffle(['a', 'b', 'c'], () => 0).sort()).toEqual(['a', 'b', 'c']);
  });
});

describe('offlineQuestions', () => {
  it('builds a fixed backup set', () => {
    const questions = offlineQuestions(5);
    expect(questions).toHaveLength(5);
    for (const question of questions) {
      expect(question.choices).toHaveLength(4);
      expect(question.correctIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctIndex).toBeLessThan(4);
    }
  });
});
