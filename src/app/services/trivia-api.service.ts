import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';

import { buildQuestion } from '../game/questions';
import type { RawTriviaQuestion, StoredQuestion } from '../models/question';

interface TriviaResponse {
  response_code: number;
  results?: RawTriviaQuestion[];
}

@Injectable({ providedIn: 'root' })
export class TriviaApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'https://opentdb.com/api.php';

  async loadQuestions(amount: number, categoryId: number, difficulty: string): Promise<StoredQuestion[]> {
    const params: Record<string, string> = {
      amount: String(amount),
      type: 'multiple',
      difficulty,
      encode: 'url3986',
    };

    if (categoryId > 0) {
      params['category'] = String(categoryId);
    }

    const response = await firstValueFrom(this.http.get<TriviaResponse>(this.apiUrl, { params }).pipe(timeout(10000)));

    if (response.response_code === 5) {
      throw new Error('Open Trivia DB allows one request every 5 seconds.');
    }

    if (response.response_code !== 0 || !Array.isArray(response.results) || response.results.length === 0) {
      throw new Error('Open Trivia DB did not return questions.');
    }

    return response.results.map((item) => buildQuestion(item));
  }
}
