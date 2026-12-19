const router = require('express').Router();
const c = require('../controllers/teamController');
const validateObjectId = require('../middleware/validateObjectId');
const { requireAdmin } = require('../utils/adminAuth');

router.route('/').get(c.listTeams).post(requireAdmin, c.createTeam);
router.get('/:id', validateObjectId('id'), c.getTeam);
router.patch('/:id', requireAdmin, validateObjectId('id'), c.updateTeam);
router.delete('/:id', requireAdmin, validateObjectId('id'), c.deleteTeam);

module.exports = router;
