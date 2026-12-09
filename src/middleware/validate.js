import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

export function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array({ onlyFirstError: true }).map(({ path, msg }) => ({
    field: path || 'body', message: msg
  }));
  next(new ApiError(400, 'Validation failed', errors));
}

export function allowKeys(location, keys) {
  return (req, res, next) => {
    const value = req[location];
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        (location === 'body' && !Object.keys(value).length)) {
      return next(new ApiError(400, 'Validation failed', [{ field: location, message: 'Provide a nonempty object' }]));
    }
    const errors = Object.keys(value).filter(key => !keys.includes(key))
      .map(field => ({ field, message: 'Unsupported field' }));
    next(errors.length ? new ApiError(400, 'Validation failed', errors) : undefined);
  };
}
