// The scoring rule of Overdue: The Great Return, as one pure function.
// No database, no clock: the caller measures elapsedMs on the server and passes it in,
// so this rule is easy to unit-test at its edges and is shared by the seeders.
//
// Wrong or late answer -> 0. Correct answer -> round(base * (1 - elapsedMs / (2 * limitMs))).
function pointsFor(question, isCorrect, elapsedMs) {
  const limitMs = ((question && question.time_limit_seconds) || 20) * 1000;
  if (!isCorrect || elapsedMs < 0 || elapsedMs > limitMs) return 0;
  const base = (question && question.points) || 1000;
  return Math.round(base * (1 - elapsedMs / (2 * limitMs)));
}

module.exports = { pointsFor };
