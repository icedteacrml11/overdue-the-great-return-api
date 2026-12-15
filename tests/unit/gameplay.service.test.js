jest.mock('../../src/services/session.service');
jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/repositories/player.repository');
jest.mock('../../src/repositories/answer.repository');
jest.mock('../../src/repositories/session.repository');

const sessionService = require('../../src/services/session.service');
const questionRepository = require('../../src/repositories/question.repository');
const playerRepository = require('../../src/repositories/player.repository');
const answerRepository = require('../../src/repositories/answer.repository');
const sessionRepository = require('../../src/repositories/session.repository');
const { pointsFor, rankLeaderboard, submitAnswer } = require('../../src/services/gameplay.service');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('pointsFor scoring rule', () => {
  const question = { time_limit_seconds: 20, points: 1000 };

  test('awards full points (1000) at 0 ms', () => {
    expect(pointsFor(question, true, 0)).toBe(1000);
  });

  test('awards 800 points half-way through the time limit (10000 ms)', () => {
    expect(pointsFor(question, true, 10000)).toBe(800);
  });

  test('awards the 600-point book share exactly at the time limit (20000 ms)', () => {
    expect(pointsFor(question, true, 20000)).toBe(600);
  });

  test('uses the question time limit: a 15 s true/false question at 7500 ms gives 800', () => {
    expect(pointsFor({ time_limit_seconds: 15 }, true, 7500)).toBe(800);
  });

  test('awards 0 points for a wrong answer even at 0 ms', () => {
    expect(pointsFor(question, false, 0)).toBe(0);
  });

  test('awards 0 points when 1 ms late (20001 ms)', () => {
    expect(pointsFor(question, true, 20001)).toBe(0);
  });
});

describe('rankLeaderboard', () => {
  test('shares ranks on ties and skips the next rank (1, 2, 2, 4)', () => {
    const ranked = rankLeaderboard([
      { id: 1, user_id: 4, nickname: 'ReaderOne', score: 1500, distance_progress: 2 },
      { id: 2, user_id: 5, nickname: 'ReaderTwo', score: 1000, distance_progress: 1 },
      { id: 3, user_id: 6, nickname: 'ReaderThree', score: 1000, distance_progress: 1 },
      { id: 4, user_id: 7, nickname: 'ReaderFour', score: 500, distance_progress: 1 },
    ]);
    expect(ranked.map((r) => [r.nickname, r.rank])).toEqual([
      ['ReaderOne', 1],
      ['ReaderThree', 2],
      ['ReaderTwo', 2],
      ['ReaderFour', 4],
    ]);
  });
});

describe('submitAnswer unit checks', () => {
  test('refuses an answer when the caller is not seated and never calls recordAnswer', async () => {
    sessionService.findOrFail.mockResolvedValue({
      id: 10,
      status: 'RUNNING',
      current_position: 1,
      question_set_id: 1,
    });
    playerRepository.findSeat.mockResolvedValue(null);

    await expect(
      submitAnswer('123456', { question_id: 1, choice_id: 1 }, { user_id: 99 })
    ).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });

    expect(answerRepository.recordAnswer).not.toHaveBeenCalled();
  });

  test('refuses an answer when the session is not active (409 SESSION_NOT_ACTIVE)', async () => {
    sessionService.findOrFail.mockResolvedValue({
      id: 10,
      status: 'LOBBY',
      current_position: null,
      question_set_id: 1,
    });

    await expect(
      submitAnswer('123456', { question_id: 1, choice_id: 1 }, { user_id: 4 })
    ).rejects.toMatchObject({
      status: 409,
      code: 'SESSION_NOT_ACTIVE',
    });

    expect(answerRepository.recordAnswer).not.toHaveBeenCalled();
  });

  test('refuses an answer for a non-current question (409 NOT_CURRENT_QUESTION)', async () => {
    sessionService.findOrFail.mockResolvedValue({
      id: 10,
      status: 'RUNNING',
      current_position: 1,
      question_set_id: 1,
    });
    playerRepository.findSeat.mockResolvedValue({ id: 5, user_id: 4, distance_progress: 0 });
    questionRepository.findBySetAndPosition.mockResolvedValue({
      id: 1,
      position: 1,
      choices: [{ id: 10, is_correct: true }],
    });

    await expect(
      submitAnswer('123456', { question_id: 2, choice_id: 10 }, { user_id: 4 })
    ).rejects.toMatchObject({
      status: 409,
      code: 'NOT_CURRENT_QUESTION',
    });

    expect(answerRepository.recordAnswer).not.toHaveBeenCalled();
  });
});

describe('submitAnswer race rules', () => {
  const runningSession = {
    id: 10,
    status: 'RUNNING',
    current_position: 1,
    question_set_id: 1,
    question_started_at: new Date(),
  };
  const currentQuestion = {
    id: 1,
    position: 1,
    time_limit_seconds: 20,
    choices: [{ id: 10, is_correct: true }, { id: 11, is_correct: false }],
  };

  function arrange({ distanceBefore, distanceAfter, startedAt = new Date() }) {
    sessionService.findOrFail.mockResolvedValue({ ...runningSession, question_started_at: startedAt });
    playerRepository.findSeat.mockResolvedValue({ id: 5, user_id: 4, distance_progress: distanceBefore });
    questionRepository.findBySetAndPosition.mockResolvedValue(currentQuestion);
    answerRepository.recordAnswer.mockResolvedValue({
      answer: { id: 77 },
      player: { id: 5, score: 9000, distance_progress: distanceAfter },
    });
    sessionRepository.finishWithWinner.mockResolvedValue(true);
  }

  test('the 10th book ends the race and records this player as the winner', async () => {
    arrange({ distanceBefore: 9, distanceAfter: 10 });
    const result = await submitAnswer('123456', { question_id: 1, choice_id: 10 }, { user_id: 4 });
    expect(sessionRepository.finishWithWinner).toHaveBeenCalledWith(10, 5);
    expect(result.game_finished).toBe(true);
  });

  test('the 9th book does not end the race', async () => {
    arrange({ distanceBefore: 8, distanceAfter: 9 });
    const result = await submitAnswer('123456', { question_id: 1, choice_id: 10 }, { user_id: 4 });
    expect(sessionRepository.finishWithWinner).not.toHaveBeenCalled();
    expect(result.game_finished).toBe(false);
  });

  test('a player who loses the race to the same last book is not the winner', async () => {
    arrange({ distanceBefore: 9, distanceAfter: 10 });
    sessionRepository.finishWithWinner.mockResolvedValue(false);
    const result = await submitAnswer('123456', { question_id: 1, choice_id: 10 }, { user_id: 4 });
    expect(result.game_finished).toBe(false);
  });

  test('a wrong answer scores 0 and returns no book', async () => {
    arrange({ distanceBefore: 3, distanceAfter: 3 });
    const result = await submitAnswer('123456', { question_id: 1, choice_id: 11 }, { user_id: 4 });
    expect(result.points_awarded).toBe(0);
    expect(answerRepository.recordAnswer).toHaveBeenCalledWith(expect.objectContaining({ points: 0, incrementDistance: false }));
  });

  test('a correct but late answer scores 0 and returns no book', async () => {
    arrange({ distanceBefore: 3, distanceAfter: 3, startedAt: new Date(Date.now() - 25000) });
    const result = await submitAnswer('123456', { question_id: 1, choice_id: 10 }, { user_id: 4 });
    expect(result.points_awarded).toBe(0);
    expect(answerRepository.recordAnswer).toHaveBeenCalledWith(expect.objectContaining({ isCorrect: true, points: 0, incrementDistance: false }));
  });

  test('a correct answer in time returns one book', async () => {
    arrange({ distanceBefore: 3, distanceAfter: 4 });
    await submitAnswer('123456', { question_id: 1, choice_id: 10 }, { user_id: 4 });
    expect(answerRepository.recordAnswer).toHaveBeenCalledWith(expect.objectContaining({ isCorrect: true, incrementDistance: true }));
  });
});
