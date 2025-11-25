import winston from 'winston';

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
  ],
});

// DISABLED: File-based logging to ensure no customer data is written to disk
// All logging is console-only for privacy compliance
// if (process.env.NODE_ENV !== 'production') {
//   logger.add(
//     new winston.transports.File({
//       filename: 'error.log',
//       level: 'error',
//     })
//   );
//   logger.add(
//     new winston.transports.File({
//       filename: 'combined.log',
//     })
//   );
// }

