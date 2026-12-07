import { apiClient, HttpApiError } from '../../lib/axios';
import {
  CreateUserRequest,
  SpringPage,
  UpdateUserRequest,
  User,
  UserRole,
} from '../../types/api';

export interface ListUsersParams {
  page?: number;
  size?: number;
  role?: UserRole;
}

export const UserService = {
  async list(params: ListUsersParams = {}): Promise<SpringPage<User>> {
    const { data } = await apiClient.get<unknown>('/users');
    if (
      data != null &&
      (!Array.isArray(data) ||
        !data.every(
          (user) =>
            typeof user === 'object' &&
            user !== null &&
            typeof user.id === 'number' &&
            typeof user.name === 'string' &&
            typeof user.email === 'string' &&
            typeof user.phone === 'string' &&
            (user.role === 'ADMIN' || user.role === 'DRIVER' || user.role === 'PASSENGER') &&
            typeof user.active === 'boolean',
        ))
    ) {
      throw new HttpApiError(
        502,
        'Le serveur a renvoyé une liste d’utilisateurs dans un format inattendu.',
      );
    }

    const users = (data ?? []) as User[];
    const filtered = params.role ? users.filter((user) => user.role === params.role) : users;
    const page = Math.max(0, params.page ?? 0);
    const size = Math.max(1, params.size ?? (filtered.length || 1));
    const start = page * size;
    return {
      content: filtered.slice(start, start + size),
      totalElements: filtered.length,
      totalPages: Math.ceil(filtered.length / size),
      number: page,
      size,
    };
  },

  async getById(id: number): Promise<User> {
    const { data } = await apiClient.get<User>(`/users/${id}`);
    return data;
  },

  async create(payload: CreateUserRequest): Promise<User> {
    const { data } = await apiClient.post<User>('/users', payload);
    return data;
  },

  async update(id: number, payload: UpdateUserRequest): Promise<User> {
    const { data } = await apiClient.put<User>(`/users/${id}`, payload);
    return data;
  },

  async remove(id: number): Promise<void> {
    await apiClient.delete(`/users/${id}`);
  },
};
