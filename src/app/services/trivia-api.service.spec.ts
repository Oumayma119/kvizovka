import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TriviaApiService } from './trivia-api.service';

describe('TriviaApiService', () => {
  let service: TriviaApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TriviaApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('maps a successful Open Trivia response', async () => {
    const pending = service.loadQuestions(1, 0, 'easy');
    const request = http.expectOne((item) => item.url === 'https://opentdb.com/api.php');

    expect(request.request.params.get('amount')).toBe('1');
    expect(request.request.params.get('encode')).toBe('url3986');
    expect(request.request.params.has('category')).toBe(false);

    request.flush({
      response_code: 0,
      results: [
        {
          category: 'History',
          question: 'What%20was%20it%3F',
          correct_answer: 'Golf',
          incorrect_answers: ['Football', 'Tennis', 'Soccer'],
        },
      ],
    });

    const questions = await pending;
    expect(questions[0]?.text).toBe('What was it?');
    expect(questions[0]?.choices).toContain('Golf');
  });

  it('rejects an empty response so the page can use the backup set', async () => {
    const pending = service.loadQuestions(5, 9, 'easy');
    const request = http.expectOne((item) => item.url === 'https://opentdb.com/api.php');
    expect(request.request.params.get('category')).toBe('9');
    request.flush({ response_code: 1, results: [] });

    await expect(pending).rejects.toThrow('Open Trivia DB did not return questions.');
  });
});
