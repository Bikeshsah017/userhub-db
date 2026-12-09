import { ApiError } from '../utils/ApiError.js';

function requireUser(result) {
  if (!result) throw new ApiError(404, 'User not found');
  return result;
}

export class UserService {
  constructor(repository) { this.repository = repository; }
  create(fields) { return this.repository.createUser(fields); }
  async get(id) { return requireUser(await this.repository.getUserById(id)); }
  async update(id, fields) { return requireUser(await this.repository.updateUser(id, fields)); }
  async remove(id) { requireUser(await this.repository.deleteUser(id)); }
  list(options) { return options.search ? this.repository.searchUsers(options) : this.repository.getAllUsers(options); }
  stats() { return this.repository.getUserStatistics(); }
}
