// The scoring rule of Overdue: The Great Return, as one pure function.
// No database, no clock: the caller measures elapsedMs on the server and passes it in,
// so this rule is easy to unit-test at its edges and is shared by the seeders.
//
// Wrong or late answer -> 0.
// Correct answer       -> a fixed 60% of the base for returning the book,
//                         plus up to 40% as a speed bonus that shrinks to 0 at the time limit:
//                         round(base * (0.6 + 0.4 * (1 - elapsedMs / limitMs)))
// With base 1000 and a 20 s limit: 1000 at 0 s, 800 at 10 s, 600 at 20 s, 0 at 20.001 s.
const BOOK_SHARE = 0.6;
const SPEED_SHARE = 0.4;

function pointsFor(question, isCorrect, elapsedMs) {
  const limitMs = ((question && question.time_limit_seconds) || 20) * 1000;
  if (!isCorrect || elapsedMs < 0 || elapsedMs > limitMs) return 0;
  const base = (question && question.points) || 1000;
  return Math.round(base * (BOOK_SHARE + SPEED_SHARE * (1 - elapsedMs / limitMs)));
}

module.exports = { pointsFor };
