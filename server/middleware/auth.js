function requireAuth(req, res, next) {
  if (req.session && req.session.adminId) {
    return next();
  }

  // If it's an API request, return JSON error
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }

  res.redirect('/login');
}

module.exports = { requireAuth };
