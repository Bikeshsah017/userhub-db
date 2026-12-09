import dotenv from 'dotenv';

dotenv.config({ quiet: true });
const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

export const config = {
  port,
  environment: process.argv.includes('--production') ? 'production' : (process.env.NODE_ENV || 'development'),
  origins: (process.env.CORS_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean)
};
