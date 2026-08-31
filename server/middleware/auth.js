function requireAuth(req, res, next) {
  console.log('Auth check:', {
    path: req.path,
    hasSession: !!req.session,
    sessionData: req.session,
    adminId: req.session?.adminId
  });

  if (req.session && req.session.adminId) {
    console.log('Auth passed for adminId:', req.session.adminId);
    return next();
  }

  console.log('Auth failed, redirecting to login');

  // If it's an API request, return JSON error
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }

  res.redirect('/login');
}

module.exports = { requireAuth };
