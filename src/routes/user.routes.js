import { Router } from 'express';
import { userController } from '../controllers/user.controller.js';
import { idRules, listRules, userRules } from '../validators/user.validator.js';

export function userRoutes(service) {
  const router = Router();
  const users = userController(service);
  router.post('/', userRules(), users.create);
  router.get('/', listRules(), users.list);
  router.get('/stats', users.stats);
  router.get('/search', listRules(true), users.list);
  router.route('/:id')
    .get(idRules, users.get)
    .put(idRules, userRules(), users.update)
    .patch(idRules, userRules(true), users.update)
    .delete(idRules, users.remove);
  return router;
}
