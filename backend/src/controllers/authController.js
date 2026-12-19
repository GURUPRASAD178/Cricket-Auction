const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { authenticateAdmin, createAdminToken } = require('../utils/adminAuth');

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError(400, 'Email and password are required');
  }
  const admin = await authenticateAdmin(email, password);
  if (!admin) throw new AppError(401, 'Invalid email or password');
  res.json({
    success: true,
    data: { token: createAdminToken(admin), admin: { id: admin.id, email: admin.email } },
  });
});

exports.currentAdmin = (req, res) => {
  res.json({ success: true, data: { id: req.admin.id, email: req.admin.email } });
};
