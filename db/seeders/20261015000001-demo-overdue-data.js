// Demo data for Overdue: The Great Return.
// One question set (5 questions), one finished game (482913) played to the end by three players.
// Every seeded answer is scored with the game's own rule (src/services/scoring.js), so the
// seeded scores, books returned and winner are exactly what the API would have produced.
const { pointsFor } = require('../../src/services/scoring');

// What each seeded player answered, question by question: [correct?, elapsed ms].
const PLAYS = [
  { schoolId: '2099-1001', nickname: 'Bookmarked', answers: [[true, 4000], [true, 6000], [true, 3000], [true, 8000], [true, 5000]] },
  { schoolId: '2099-1002', nickname: 'DeweyDecimal', answers: [[true, 7000], [true, 9000], [true, 6000], [false, 12000], [true, 4000]] },
  { schoolId: '2099-1003', nickname: 'LateReturner', answers: [[true, 11000], [false, 15000], [true, 9000], [false, 18000], [true, 10000]] },
];
const GAME_START = new Date('2026-10-15T09:00:00.000Z');

module.exports = {
  async up(queryInterface) {
    const db = queryInterface.sequelize;
    const [[existing]] = await db.query("SELECT user_id FROM users WHERE school_id = '2099-0001'");
    if (existing) return;

    await queryInterface.bulkInsert('users', [
      { school_id: '2099-0001', full_name: 'Librarian Marisol Gutierrez', email: 'marisol.gutierrez@overdue.test', role: 'HOST', created_at: new Date() },
      { school_id: '2099-0002', full_name: 'Rafael Dizon', email: 'rafael.dizon@overdue.test', role: 'ADMIN', created_at: new Date() },
      { school_id: '2099-1001', full_name: 'Joaquin Ramos', email: 'joaquin.ramos@overdue.test', role: 'PLAYER', created_at: new Date() },
      { school_id: '2099-1002', full_name: 'Carmela Aquino', email: 'carmela.aquino@overdue.test', role: 'PLAYER', created_at: new Date() },
      { school_id: '2099-1003', full_name: 'Nico Salazar', email: 'nico.salazar@overdue.test', role: 'PLAYER', created_at: new Date() },
      { school_id: '2099-1004', full_name: 'Trisha Manalo', email: 'trisha.manalo@overdue.test', role: 'PLAYER', created_at: new Date() },
    ]);
    const [[host]] = await db.query("SELECT user_id FROM users WHERE school_id = '2099-0001'");

    await queryInterface.bulkInsert('question_sets', [
      { host_id: host.user_id, title: 'Philippine Literature & Library Trivia', created_at: new Date() },
    ]);
    const [[qSet]] = await db.query("SELECT id FROM question_sets WHERE title = 'Philippine Literature & Library Trivia'");

    await queryInterface.bulkInsert('questions', [
      { question_set_id: qSet.id, question_type: 'MULTIPLE_CHOICE', prompt_text: 'Who wrote Noli Me Tangere?', position: 1, time_limit_seconds: 20 },
      { question_set_id: qSet.id, question_type: 'MULTIPLE_CHOICE', prompt_text: 'What classification system is most commonly used in university libraries?', position: 2, time_limit_seconds: 20 },
      { question_set_id: qSet.id, question_type: 'TRUE_FALSE', prompt_text: 'El Filibusterismo is the sequel to Noli Me Tangere.', position: 3, time_limit_seconds: 15 },
      { question_set_id: qSet.id, question_type: 'MULTIPLE_CHOICE', prompt_text: 'Which pen name was used by Marcelo H. del Pilar?', position: 4, time_limit_seconds: 20 },
      { question_set_id: qSet.id, question_type: 'TRUE_FALSE', prompt_text: 'Reference books like encyclopedias can normally be checked out for two weeks.', position: 5, time_limit_seconds: 15 },
    ]);
    const [questions] = await db.query(
      `SELECT id, position, time_limit_seconds FROM questions WHERE question_set_id = ${qSet.id} ORDER BY position ASC`
    );
    const qMap = Object.fromEntries(questions.map((q) => [q.position, q.id]));

    await queryInterface.bulkInsert('choices', [
      { question_id: qMap[1], choice_text: 'Jose Rizal', position: 1, is_correct: true },
      { question_id: qMap[1], choice_text: 'Andres Bonifacio', position: 2, is_correct: false },
      { question_id: qMap[1], choice_text: 'Francisco Balagtas', position: 3, is_correct: false },
      { question_id: qMap[1], choice_text: 'Apolinario Mabini', position: 4, is_correct: false },
      { question_id: qMap[2], choice_text: 'Library of Congress Classification', position: 1, is_correct: true },
      { question_id: qMap[2], choice_text: 'Periodic Table System', position: 2, is_correct: false },
      { question_id: qMap[2], choice_text: 'Binary Index System', position: 3, is_correct: false },
      { question_id: qMap[2], choice_text: 'Chronological Ledger', position: 4, is_correct: false },
      { question_id: qMap[3], choice_text: 'True', position: 1, is_correct: true },
      { question_id: qMap[3], choice_text: 'False', position: 2, is_correct: false },
      { question_id: qMap[4], choice_text: 'Plaridel', position: 1, is_correct: true },
      { question_id: qMap[4], choice_text: 'Laong Laan', position: 2, is_correct: false },
      { question_id: qMap[4], choice_text: 'Taga-Ilog', position: 3, is_correct: false },
      { question_id: qMap[4], choice_text: 'Huseng Batute', position: 4, is_correct: false },
      { question_id: qMap[5], choice_text: 'True', position: 1, is_correct: false },
      { question_id: qMap[5], choice_text: 'False', position: 2, is_correct: true },
    ]);
    // For each question: its correct choice and its first wrong choice.
    const [choiceRows] = await db.query(
      `SELECT id, question_id, is_correct FROM choices WHERE question_id IN (${questions.map((q) => q.id).join(', ')}) ORDER BY position ASC`
    );
    const pick = (questionId, correct) => choiceRows.find((c) => c.question_id === questionId && c.is_correct === correct).id;

    // Score every seeded answer with the real rule before anything is inserted.
    const played = PLAYS.map((play) => {
      const answers = play.answers.map(([isCorrect, elapsedMs], index) => {
        const question = questions[index];
        const points = pointsFor(question, isCorrect, elapsedMs);
        return {
          question_id: question.id,
          choice_id: pick(question.id, isCorrect),
          is_correct: isCorrect,
          points_awarded: points,
          elapsed_ms: elapsedMs,
          answered_at: new Date(GAME_START.getTime() + index * 60000 + elapsedMs),
        };
      });
      return {
        ...play,
        answers,
        score: answers.reduce((sum, a) => sum + a.points_awarded, 0),
        books: answers.filter((a) => a.points_awarded > 0).length,
      };
    });

    await queryInterface.bulkInsert('sessions', [
      {
        join_code: '482913',
        host_id: host.user_id,
        question_set_id: qSet.id,
        status: 'FINISHED',
        winner_player_id: null,
        current_position: questions.length,
        started_at: GAME_START,
        ended_at: new Date('2026-10-15T09:06:00.000Z'),
        created_at: new Date('2026-10-15T08:50:00.000Z'),
      },
    ]);
    const [[session]] = await db.query("SELECT id FROM sessions WHERE join_code = '482913'");

    const [players] = await db.query(
      `SELECT user_id, school_id FROM users WHERE school_id IN (${PLAYS.map((p) => `'${p.schoolId}'`).join(', ')})`
    );
    const userIdOf = Object.fromEntries(players.map((u) => [u.school_id, u.user_id]));

    await queryInterface.bulkInsert('session_players', played.map((p) => ({
      session_id: session.id,
      user_id: userIdOf[p.schoolId],
      nickname: p.nickname,
      score: p.score,
      distance_progress: p.books,
    })));
    const [seats] = await db.query(`SELECT id, nickname FROM session_players WHERE session_id = ${session.id}`);
    const seatOf = Object.fromEntries(seats.map((s) => [s.nickname, s.id]));

    await queryInterface.bulkInsert('player_answers', played.flatMap((p) => (
      p.answers.map((a) => ({ ...a, session_player_id: seatOf[p.nickname] }))
    )));

    // Nobody returned 10 books (the set has 5 questions), so the host ended the game: top score wins.
    const winner = [...played].sort((a, b) => b.score - a.score)[0];
    await db.query(`UPDATE sessions SET winner_player_id = ${seatOf[winner.nickname]} WHERE id = ${session.id}`);
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete('player_answers', null, {});
    await queryInterface.bulkDelete('session_players', null, {});
    await queryInterface.bulkDelete('sessions', null, {});
    await queryInterface.bulkDelete('choices', null, {});
    await queryInterface.bulkDelete('questions', null, {});
    await queryInterface.bulkDelete('question_sets', null, {});
    await queryInterface.bulkDelete('users', null, {});
  },
};
