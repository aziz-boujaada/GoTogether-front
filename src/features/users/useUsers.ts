import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ListUsersParams, UserService } from './userService';
import { UpdateUserRequest } from '../../types/api';

export function useUsersList(params: ListUsersParams = {}, enabled = true) {
  return useQuery({
    queryKey: ['users', params],
    queryFn: () => UserService.list(params),
    enabled,
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateUserRequest }) =>
      UserService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => UserService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
    },
  });
}
