const router = require('express').Router();
const c = require('../controllers/auctionController');
const validateObjectId = require('../middleware/validateObjectId');
const { requireTeam } = require('../utils/teamAuth');

router.get('/current', c.getCurrent);
router.post('/start/:playerId', validateObjectId('playerId'), c.startAuction);
router.post('/bid', requireTeam, c.placeBid);
router.post('/close', c.closeBidding);

module.exports = router;
