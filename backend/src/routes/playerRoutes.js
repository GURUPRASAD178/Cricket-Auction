const router = require('express').Router();
const c = require('../controllers/playerController');
const validateObjectId = require('../middleware/validateObjectId');

router.route('/').get(c.listPlayers).post(c.createPlayer);
router.get('/:id', validateObjectId('id'), c.getPlayer);

module.exports = router;
