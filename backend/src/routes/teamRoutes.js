const router = require('express').Router();
const c = require('../controllers/teamController');
const validateObjectId = require('../middleware/validateObjectId');

router.route('/').get(c.listTeams).post(c.createTeam);
router.get('/:id', validateObjectId('id'), c.getTeam);

module.exports = router;
