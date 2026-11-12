const walletService = require('../services/walletService');

exports.get = async (req, res) => {
  res.json({ wallet: await walletService.getWallet(req.user.id) });
};

exports.deposit = async (req, res) => {
  res.status(201).json(await walletService.deposit(req.user.id, req.body.amount));
};