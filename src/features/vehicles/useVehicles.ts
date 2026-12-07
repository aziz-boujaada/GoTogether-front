import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { VehicleService } from './vehicleService';
import { VehicleRequest } from '../../types/api';

export function useVehicles(driverId?: number, enabled = true) {
  return useQuery({
    queryKey: ['vehicles', driverId ?? 'all'],
    queryFn: () => VehicleService.list(driverId),
    enabled,
  });
}

export function useVehicle(id?: number, enabled = true) {
  return useQuery({
    queryKey: ['vehicles', id],
    queryFn: () => VehicleService.getById(id!),
    enabled: enabled && typeof id === 'number' && id > 0,
  });
}

export function useCreateVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: VehicleRequest) => VehicleService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export function useUpdateVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: VehicleRequest }) =>
      VehicleService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export function useDeleteVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => VehicleService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}
