const authService = require('../services/authService');

// Express 5 forwards rejected promises to the error handler automatically,
// so there's no try/catch here.
exports.register = async (req, res) => {
  res.status(201).json(await authService.register(req.body));
};

exports.login = async (req, res) => {
  res.json(await authService.login(req.body));
};

exports.me = async (req, res) => {
  res.json({ user: await authService.getMe(req.user.id) });
};