const pino = require('pino');

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  redact: {
    paths: [
      'authorization',
      'req.headers.authorization',
      'password',
      'token',
      'secret',
      'accountNumber',
      'pin',
      '*.password',
      '*.token',
      '*.accountNumber',
      '*.pin'
    ],
    censor: '[REDACTED]'
  }
});

module.exports = logger;
