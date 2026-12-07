import { AxiosResponse } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../../lib/axios';
import { UserService } from '../userService';

describe('Contrat de lecture des utilisateurs administrateur', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('adapte la liste backend en tableau en une page filtrée localement', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: [
        {
          id: 1,
          name: 'Admin',
          email: 'admin@example.com',
          phone: '0600000000',
          role: 'ADMIN',
          active: true,
        },
        {
          id: 2,
          name: 'Conducteur',
          email: 'driver@example.com',
          phone: '0600000001',
          role: 'DRIVER',
          active: true,
        },
        {
          id: 3,
          name: 'Passager',
          email: 'passenger@example.com',
          phone: '0600000002',
          role: 'PASSENGER',
          active: true,
        },
      ],
    } as AxiosResponse);

    await expect(UserService.list({ role: 'DRIVER', page: 0, size: 10 })).resolves.toEqual({
      content: [
        {
          id: 2,
          name: 'Conducteur',
          email: 'driver@example.com',
          phone: '0600000001',
          role: 'DRIVER',
          active: true,
        },
      ],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 10,
    });

    expect(getSpy).toHaveBeenCalledWith('/users');
  });
});
