import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ListReservationsParams, ReservationService } from './reservationService';
import { CreateReservationRequest } from '../../types/api';

export function useReservations(params: ListReservationsParams = {}, enabled = true) {
  return useQuery({
    queryKey: ['reservations', params],
    queryFn: () => ReservationService.list(params),
    enabled,
  });
}

export function useCreateReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateReservationRequest) => ReservationService.create(payload),
    onSuccess: (_res, variables) => {
      qc.invalidateQueries({ queryKey: ['reservations'] });
      qc.invalidateQueries({ queryKey: ['trip-detail', variables.tripId] });
      qc.invalidateQueries({ queryKey: ['trip-search'] });
    },
  });
}

export function useCancelReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => ReservationService.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservations'] });
      qc.invalidateQueries({ queryKey: ['trip-detail'] });
      qc.invalidateQueries({ queryKey: ['trip-search'] });
    },
  });
}
