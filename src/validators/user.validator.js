import { body, param, query } from 'express-validator';
import { allowKeys, validate } from '../middleware/validate.js';

export const sortFields = ['name', 'email', 'age', 'createdAt', 'updatedAt'];
export const idRules = [param('id').isUUID().withMessage('Enter a valid UUID').bail().toLowerCase(), validate];

export function userRules(partial = false) {
  const field = key => partial ? body(key).optional() : body(key);
  return [
    allowKeys('body', ['name', 'email', 'age']),
    field('name').isString().withMessage('Name must be text').bail().trim()
      .isLength({ min: 2, max: 100 }).withMessage('Use 2 to 100 characters'),
    field('email').isString().withMessage('Email must be text').bail().trim()
      .isLength({ max: 255 }).withMessage('Use at most 255 characters').bail().isEmail().withMessage('Enter a valid email address').bail().toLowerCase(),
    field('age').custom(age => Number.isInteger(age) && age >= 1 && age <= 120)
      .withMessage('Enter a JSON integer from 1 to 120'),
    validate
  ];
}

function integerQuery(key, max) {
  return query(key).optional().isString().bail().isInt({ min: 1, max, allow_leading_zeroes: false })
    .withMessage('Enter an integer from 1 to ' + max);
}

export function listRules(requireSearch = false) {
  const search = query('search');
  return [
    allowKeys('query', ['search', 'page', 'limit', 'sortBy', 'order', 'age', 'minAge', 'maxAge']),
    (requireSearch ? search : search.optional()).isString().bail().trim().notEmpty().withMessage('Provide search text'),
    integerQuery('page', Math.floor(Number.MAX_SAFE_INTEGER / 100)), integerQuery('limit', 100),
    ...['age', 'minAge', 'maxAge'].map(key => integerQuery(key, 120)),
    query('maxAge').optional().custom((max, { req }) => !req.query.minAge || +max >= +req.query.minAge)
      .withMessage('Maximum age must be at least minimum age'),
    query('age').optional().custom((age, { req }) =>
      (!req.query.minAge || +age >= +req.query.minAge) && (!req.query.maxAge || +age <= +req.query.maxAge))
      .withMessage('Exact age must be inside the requested range'),
    query('sortBy').optional().custom(value => sortFields.includes(value)).withMessage('Unsupported sort field'),
    query('order').optional().custom(value => ['asc', 'desc'].includes(value)).withMessage('Use asc or desc'),
    validate
  ];
}
