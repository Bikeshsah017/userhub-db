import { ApiError } from '../utils/ApiError.js';

const unavailable = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EHOSTUNREACH', 'ETIMEDOUT', 'ECONNRESET',
  'PROTOCOL_CONNECTION_LOST', 'ER_ACCESS_DENIED_ERROR', 'ER_DBACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR',
  'ER_CON_COUNT_ERROR', 'ER_TABLEACCESS_DENIED_ERROR', 'ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT']);

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let failure = error;
  if (!(error instanceof ApiError)) {
    if (error.code === 'ER_DUP_ENTRY') {
      failure = new ApiError(409, 'Email address already exists', [{ field: 'email', message: 'Use a different email address' }]);
    } else if (unavailable.has(error.code)) {
      failure = new ApiError(503, 'Database temporarily unavailable');
    } else if (error.code === 'ER_NO_SUCH_TABLE') {
      failure = new ApiError(503, 'Database schema is unavailable');
    } else if (error.errno === 4025 || ['ER_CHECK_CONSTRAINT_VIOLATED','ER_CONSTRAINT_FAILED','ER_DATA_TOO_LONG','ER_BAD_NULL_ERROR'].includes(error.code)) {
      failure = new ApiError(400, 'Invalid user data');
    } else {
      const messages = { 400: 'Invalid request syntax or JSON', 413: 'Request body exceeds 16 KB', 415: 'Unsupported body encoding' };
      const status = Object.hasOwn(messages, error.status) ? error.status : 500;
      failure = new ApiError(status, messages[status] || 'Internal server error');
    }
  }
  res.status(failure.status).json({ success: false, message: failure.message, errors: failure.errors });
}
