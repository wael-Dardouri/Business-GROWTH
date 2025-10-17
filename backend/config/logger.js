const { createLogger, format, transports } = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');

const logFmt = format.printf(({ level, message, timestamp, ...meta }) => {
  const extras = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `[${timestamp}] ${level.toUpperCase()}: ${message}${extras}`;
});

const logger = createLogger({
  level: 'info',
  format: format.combine(format.timestamp(), format.errors({ stack: true }), logFmt),
  transports: [
    new transports.Console(),
    new DailyRotateFile({ filename: 'logs/app-%DATE%.log', datePattern: 'YYYY-MM-DD', maxFiles: '14d' }),
  ]
});

// niveau http dédié pour morgan
logger.http = (msg) => logger.log({ level: 'info', message: msg });

module.exports = logger;
