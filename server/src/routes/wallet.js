const router = require('express').Router();
const controller = require('../controllers/walletController');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const { depositSchema } = require('../schemas/walletSchemas');

router.use(requireAuth); // every wallet route needs a valid token

router.get('/', controller.get);
router.post('/deposit', validate(depositSchema), controller.deposit);

module.exports = router;