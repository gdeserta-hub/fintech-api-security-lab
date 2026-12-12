const rateLimit = require('express-rate-limit');

const sensitiveActionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too Many Requests',
    message: 'Rate limit exceeded for sensitive endpoint. Please try again shortly.'
  }
});

module.exports = {
  sensitiveActionLimiter
};
