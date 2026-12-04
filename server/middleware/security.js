// ============================================================
// Cowdi English — HTTP Security Headers Middleware (Rule 9)
// Không phụ thuộc npm ngoài (tương đương helmet cơ bản).
// ============================================================

export function securityHeaders() {
  const isProd = process.env.NODE_ENV === 'production';

  return function securityHeadersMiddleware(req, res, next) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');

    if (isProd) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }

    if (req.path.startsWith('/api') || req.path.startsWith('/auth')) {
      res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
      res.setHeader('Cache-Control', 'no-store');
    }

    next();
  };
}
