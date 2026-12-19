const router = require('express').Router();
const c = require('../controllers/playerController');
const validateObjectId = require('../middleware/validateObjectId');
const { requireAdmin } = require('../utils/adminAuth');

router.route('/').get(c.listPlayers).post(requireAdmin, c.createPlayer);
router.get('/:id', validateObjectId('id'), c.getPlayer);
router.patch('/:id', requireAdmin, validateObjectId('id'), c.updatePlayer);
router.delete('/:id', requireAdmin, validateObjectId('id'), c.deletePlayer);

module.exports = router;
