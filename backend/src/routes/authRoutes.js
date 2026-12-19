const router = require('express').Router();
const controller = require('../controllers/authController');
const { requireAdmin } = require('../utils/adminAuth');

router.post('/login', controller.login);
router.get('/me', requireAdmin, controller.currentAdmin);

module.exports = router;
