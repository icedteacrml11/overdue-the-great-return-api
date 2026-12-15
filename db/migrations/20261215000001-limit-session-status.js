'use strict';

// One name for a game in progress: RUNNING. ACTIVE was an older alias of the same state.
// up:   any ACTIVE game becomes RUNNING, and the CHECK allows LOBBY, RUNNING, FINISHED only.
// down: the CHECK allows ACTIVE again (no row needs to change back).
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query("UPDATE sessions SET status = 'RUNNING' WHERE status = 'ACTIVE'");
    await queryInterface.removeConstraint('sessions', 'ck_sessions_status');
    await queryInterface.addConstraint('sessions', {
      type: 'check',
      name: 'ck_sessions_status',
      fields: ['status'],
      where: { status: ['LOBBY', 'RUNNING', 'FINISHED'] },
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('sessions', 'ck_sessions_status');
    await queryInterface.addConstraint('sessions', {
      type: 'check',
      name: 'ck_sessions_status',
      fields: ['status'],
      where: { status: ['LOBBY', 'ACTIVE', 'RUNNING', 'FINISHED'] },
    });
  },
};
