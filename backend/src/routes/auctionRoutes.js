const router = require('express').Router();
const c = require('../controllers/auctionController');
const validateObjectId = require('../middleware/validateObjectId');
const { requireAdmin } = require('../utils/adminAuth');

router.get('/current', c.getCurrent);
router.post('/start/:playerId', requireAdmin, validateObjectId('playerId'), c.startAuction);
router.post('/bid', c.placeBid);
router.post('/close', requireAdmin, c.closeBidding);

module.exports = router;
