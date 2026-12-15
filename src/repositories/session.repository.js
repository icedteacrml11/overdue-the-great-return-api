const { Session } = require('../models');

function findByCode(joinCode) {
  return Session.findOne({ where: { join_code: joinCode } });
}

function create(data) {
  return Session.create(data);
}

function update(session, changes) {
  return session.update(changes);
}

function countByQuestionSet(questionSetId) {
  return Session.count({ where: { question_set_id: questionSetId } });
}

// Ends a RUNNING game with this winner. The WHERE status = 'RUNNING' makes it a
// compare-and-set: of two players who finish at the same moment, only the first
// update changes the row. Returns true when this call ended the game.
async function finishWithWinner(sessionId, winnerPlayerId) {
  const [changed] = await Session.update(
    { status: 'FINISHED', ended_at: new Date(), winner_player_id: winnerPlayerId },
    { where: { id: sessionId, status: 'RUNNING' } }
  );
  return changed === 1;
}

module.exports = { findByCode, create, update, countByQuestionSet, finishWithWinner };

