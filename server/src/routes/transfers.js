const router = require('express').Router();
const controller = require('../controllers/transferController');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const requireIdempotencyKey = require('../middleware/idempotency');
const { transferSchema } = require('../schemas/transferSchemas');

router.use(requireAuth);

router.post('/', requireIdempotencyKey, validate(transferSchema), controller.create);

module.exports = router;