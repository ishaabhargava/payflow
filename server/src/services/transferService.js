const crypto = require('crypto');
const prisma = require('../lib/prisma');
const AppError = require('../utils/AppError');
const { formatPaise } = require('../utils/money');

function hashRequest(recipientEmail, amountPaise, note) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify([recipientEmail, amountPaise.toString(), note ?? '']))
    .digest('hex');
}

function toPublicTransfer(t, senderEmail, receiverEmail) {
  return {
    id: t.id,
    type: t.type,
    status: t.status,
    amountPaise: t.amountPaise.toString(),
    amount: formatPaise(t.amountPaise),
    sender: senderEmail,
    receiver: receiverEmail,
    note: t.note,
    createdAt: t.createdAt,
  };
}

async function transfer({ userId, idempotencyKey, recipientEmail, amountPaise, note }) {
  const requestHash = hashRequest(recipientEmail, amountPaise, note);

  // Fast path: this key was already completed -> replay the stored response.
  const existing = await prisma.idempotencyKey.findUnique({
    where: { userId_key: { userId, key: idempotencyKey } },
  });
  if (existing) return replay(existing, requestHash);

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. The gate. UNIQUE(user_id, key) blocks a concurrent duplicate here
      //    until we commit, then that duplicate fails with P2002.
      const keyRow = await tx.idempotencyKey.create({
        data: { userId, key: idempotencyKey, requestHash },
      });

      // 2. Resolve both parties.
      const sender = await tx.user.findUnique({ where: { id: userId }, include: { wallet: true } });
      const receiver = await tx.user.findUnique({
        where: { email: recipientEmail },
        include: { wallet: true },
      });
      if (!sender?.wallet) throw new AppError(404, 'WALLET_NOT_FOUND', 'Your wallet was not found');
      if (!receiver?.wallet) throw new AppError(404, 'RECIPIENT_NOT_FOUND', 'No user with that email');
      if (receiver.id === sender.id) {
        throw new AppError(400, 'SELF_TRANSFER', 'You cannot transfer money to yourself');
      }

      // 3. Lock both wallet rows in sorted id order (deadlock avoidance).
      const ids = [sender.wallet.id, receiver.wallet.id].sort();
      await tx.$queryRaw`SELECT id FROM wallets WHERE id IN (${ids[0]}::uuid, ${ids[1]}::uuid) ORDER BY id FOR UPDATE`;

      // 4. Re-read the sender balance AFTER the lock. A value read before
      //    the lock could be stale.
      const [locked] = await tx.$queryRaw`SELECT balance_paise FROM wallets WHERE id = ${sender.wallet.id}::uuid`;
      if (locked.balance_paise < amountPaise) {
        throw new AppError(422, 'INSUFFICIENT_BALANCE', 'Insufficient wallet balance');
      }
      
      // 5. Move the money. Defence in depth: the CHECK constraint backs this up.
      await tx.wallet.update({
        where: { id: sender.wallet.id },
        data: { balancePaise: { decrement: amountPaise } },
      });
      await tx.wallet.update({
        where: { id: receiver.wallet.id },
        data: { balancePaise: { increment: amountPaise } },
      });

      // 6. Record it, then store the response on the idempotency row.
      const txn = await tx.transaction.create({
        data: {
          senderWalletId: sender.wallet.id,
          receiverWalletId: receiver.wallet.id,
          amountPaise,
          type: 'TRANSFER',
          status: 'SUCCESS',
          note: note ?? null,
        },
      });
      const body = { transaction: toPublicTransfer(txn, sender.email, receiver.email) };
      await tx.idempotencyKey.update({
        where: { id: keyRow.id },
        data: { responseStatus: 201, responseBody: body, transactionId: txn.id },
      });
      return { status: 201, body };
    });
    return result;
  } catch (err) {
    // A concurrent request with the same key won the race.
    if (err.code === 'P2002') {
      const winner = await prisma.idempotencyKey.findUnique({
        where: { userId_key: { userId, key: idempotencyKey } },
      });
      if (winner) return replay(winner, requestHash);
    }
    throw err;
  }
}

function replay(row, requestHash) {
  if (row.requestHash !== requestHash) {
    throw new AppError(
      422,
      'IDEMPOTENCY_KEY_REUSED',
      'This Idempotency-Key was already used with a different request'
    );
  }
  return { status: row.responseStatus, body: row.responseBody, replayed: true };
}

module.exports = { transfer };