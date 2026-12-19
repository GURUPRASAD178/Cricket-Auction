const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { authenticateTeam, createTeamToken } = require('../utils/teamAuth');

exports.login = asyncHandler(async (req, res) => {
  const { teamName, password } = req.body;
  if (typeof teamName !== 'string' || typeof password !== 'string') {
    throw new AppError(400, 'Team name and password are required');
  }
  const team = await authenticateTeam(teamName, password);
  if (!team) throw new AppError(401, 'Invalid team name or password');
  res.json({
    success: true,
    data: { token: createTeamToken(team), team: { id: team.id, name: team.name } },
  });
});
