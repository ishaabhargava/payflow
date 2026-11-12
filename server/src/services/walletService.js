const prisma = require('../lib/prisma');
const AppError = require('../utils/AppError');
const { formatPaise } = require('../utils/money');

// BigInt can't go through JSON.stringify, so we send strings.
function toPublicWallet(w) {
  return {
    id: w.id,
    currency: w.currency,
    balancePaise: w.balancePaise.toString(),
    balance: formatPaise(w.balancePaise),
  };
}

function toPublicTransaction(t) {
  return {
    id: t.id,
    type: t.type,
    status: t.status,
    amountPaise: t.amountPaise.toString(),
    amount: formatPaise(t.amountPaise),
    createdAt: t.createdAt,
  };
}

async function getWallet(userId) {
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) throw new AppError(404, 'WALLET_NOT_FOUND', 'Wallet not found');
  return toPublicWallet(wallet);
}

async function deposit(userId, amountPaise) {
  try {
    const { wallet, txn } = await prisma.$transaction(async (tx) => {
      // Atomic: SET balance_paise = balance_paise + $1 (row-locked by Postgres).
      const wallet = await tx.wallet.update({
        where: { userId },
        data: { balancePaise: { increment: amountPaise } },
      });
      // Same DB transaction: the balance change and its record commit together.
      const txn = await tx.transaction.create({
        data: {
          receiverWalletId: wallet.id,
          amountPaise,
          type: 'DEPOSIT',
          status: 'SUCCESS',
          note: 'Simulated deposit',
        },
      });
      return { wallet, txn };
    });
    return { wallet: toPublicWallet(wallet), transaction: toPublicTransaction(txn) };
  } catch (err) {
    if (err.code === 'P2025') { // update matched no row
      throw new AppError(404, 'WALLET_NOT_FOUND', 'Wallet not found');
    }
    throw err;
  }
}

module.exports = { getWallet, deposit, toPublicWallet, toPublicTransaction };