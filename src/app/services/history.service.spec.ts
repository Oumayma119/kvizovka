import { TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { GameRecord } from '../models/game-record';

import { HistoryService } from './history.service';

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

describe('HistoryService', () => {
  let service: HistoryService;
  const getMock = vi.mocked(Preferences.get);
  const setMock = vi.mocked(Preferences.set);
  const removeMock = vi.mocked(Preferences.remove);

  const record: GameRecord = {
    id: 'ABCD-2026',
    code: 'ABCD',
    score: 800,
    correctCount: 4,
    questionCount: 5,
    playedAt: '2026-11-14T10:00:00.000Z',
    source: 'opentdb',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    getMock.mockResolvedValue({ value: null });
    setMock.mockResolvedValue();
    removeMock.mockResolvedValue();

    TestBed.configureTestingModule({});
    service = TestBed.inject(HistoryService);
  });

  it('starts empty', async () => {
    await service.initialize();
    expect(service.records()).toEqual([]);
    expect(service.initialized()).toBe(true);
  });

  it('adds a record and stores JSON', async () => {
    await service.add(record);

    expect(service.records()).toEqual([record]);
    expect(setMock).toHaveBeenCalledWith({
      key: 'kvizovka-history',
      value: JSON.stringify([record]),
    });
  });

  it('does not store the same game twice', async () => {
    await service.add(record);
    await service.add(record);

    expect(service.records()).toHaveLength(1);
    expect(setMock).toHaveBeenCalledTimes(1);
  });

  it('clears only the history key', async () => {
    await service.add(record);
    await service.clear();

    expect(service.records()).toEqual([]);
    expect(removeMock).toHaveBeenCalledWith({ key: 'kvizovka-history' });
  });

  it('recovers from broken JSON', async () => {
    getMock.mockResolvedValue({ value: 'not-json' });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await service.initialize();

    expect(service.records()).toEqual([]);
    expect(service.initialized()).toBe(true);
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
