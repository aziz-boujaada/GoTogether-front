import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ListTripsParams, TripService } from './tripService';
import { CreateTripRequest, TripSearchParams } from '../../types/api';

export function useSearchTrips(params: TripSearchParams, enabled = true) {
  return useQuery({
    queryKey: ['trip-search', params.from, params.to, params.date ?? '', params.seats ?? 1],
    queryFn: () => TripService.search(params),
    enabled: enabled && Boolean(params.from.trim()) && Boolean(params.to.trim()),
  });
}

export function useTripsList(params: ListTripsParams = {}, enabled = true) {
  return useQuery({
    queryKey: ['trips', params],
    queryFn: () => TripService.list(params),
    enabled,
  });
}

export function useTripDetail(id: number | undefined) {
  return useQuery({
    queryKey: ['trip-detail', id],
    queryFn: () => TripService.getById(id!),
    enabled: typeof id === 'number' && !Number.isNaN(id),
  });
}

export function useTripDriverProfile(tripId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: ['trip-driver-profile', tripId],
    queryFn: () => TripService.getDriverProfile(tripId!),
    enabled: enabled && typeof tripId === 'number' && tripId > 0,
  });
}

export function useCreateTrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTripRequest) => TripService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trips'] });
      qc.invalidateQueries({ queryKey: ['trip-search'] });
    },
  });
}

export function useCancelTrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => TripService.cancel(id),
    onSuccess: (_res, id) => {
      qc.invalidateQueries({ queryKey: ['trips'] });
      qc.invalidateQueries({ queryKey: ['trip-detail', id] });
      qc.invalidateQueries({ queryKey: ['trip-search'] });
    },
  });
}

export function useCompleteTrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => TripService.complete(id),
    onSuccess: (_res, id) => {
      qc.invalidateQueries({ queryKey: ['trips'] });
      qc.invalidateQueries({ queryKey: ['trip-detail', id] });
    },
  });
}
