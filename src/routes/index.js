import { Router } from 'express';
import { send } from '../utils/ApiResponse.js';
import { userRoutes } from './user.routes.js';

export function apiRoutes(service) {
  const router = Router();
  router.get('/', (req, res) => send(res, 'UserHub DB API', { version: '2.0.0', docs: '/api-docs/' }));
  router.use('/users', userRoutes(service));
  return router;
}
