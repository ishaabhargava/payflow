const transferService = require('../services/transferService');

exports.create = async (req, res) => {
  const { status, body, replayed } = await transferService.transfer({
    userId: req.user.id,
    idempotencyKey: req.idempotencyKey,
    recipientEmail: req.body.recipientEmail,
    amountPaise: req.body.amount,
    note: req.body.note,
  });
  if (replayed) res.set('Idempotent-Replayed', 'true');
  res.status(status).json(body);
};