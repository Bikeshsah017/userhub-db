import { send } from '../utils/ApiResponse.js';

export function userController(service) {
  return {
    async create(req, res) {
      const user = await service.create(req.body);
      res.location(req.baseUrl + '/' + user.id);
      send(res, 'User created successfully', user, 201);
    },
    async list(req, res) {
      const { users, pagination } = await service.list(req.query);
      send(res, 'Users retrieved', users, 200, { pagination });
    },
    async get(req, res) { send(res, 'User retrieved', await service.get(req.params.id)); },
    async update(req, res) { send(res, 'User updated', await service.update(req.params.id, req.body)); },
    async remove(req, res) {
      await service.remove(req.params.id);
      send(res, 'User deleted', { id: req.params.id });
    },
    async stats(req, res) { send(res, 'User statistics', await service.stats()); }
  };
}
