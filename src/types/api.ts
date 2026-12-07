export type UserRole = 'ADMIN' | 'DRIVER' | 'PASSENGER';

export type TripStatus = 'PUBLIE' | 'COMPLET' | 'TERMINE' | 'ANNULE';

export type ReservationStatus = 'CONFIRMEE' | 'ANNULEE';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  active: boolean;
  permisNumber?: string;
}

export interface AuthSessionUser {
  id: number;
  name: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  user: AuthSessionUser;
}

export interface RegisterRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: 'DRIVER' | 'PASSENGER';
  permisNumber?: string;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  permisNumber?: string;
}

export interface UpdateUserRequest {
  name: string;
  email: string;
  phone: string;
}

export interface Vehicle {
  id: number;
  brand: string;
  model: string;
  registrationNumber: string;
  color?: string;
  capacity: number;
  driverId: number;
}

export interface DriverProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
}

export interface LocationSuggestion {
  name: string;
  region: string | null;
  latitude: number;
  longitude: number;
  sourceId: string;
}

export interface VehicleRequest {
  driverId: number;
  brand: string;
  model: string;
  registrationNumber: string;
  color: string;
  capacity: number;
}

export interface StopPoint {
  id: number;
  city: string;
  stopOrder: number;
  passageTime: string;
  cumulativePrice: number;
}

export interface StopPointInput {
  city: string;
  stopOrder: number;
  passageTime: string;
  cumulativePrice: number;
}

export interface Trip {
  id: number;
  driverId: number;
  vehicleId: number;
  availableSeats: number;
  departureDate: string;
  status: TripStatus;
  stopPoints?: StopPoint[];
  driver?: {
    id: number;
    name: string;
    phone?: string;
  };
  vehicle?: {
    id: number;
    brand: string;
    model: string;
    registrationNumber?: string;
    capacity?: number;
  };
  segmentAvailability?: Record<string, number>;
}

export interface CreateTripRequest {
  vehicleId: number;
  availableSeats: number;
  departureDate: string;
  stopPoints: StopPointInput[];
}

export interface TripSearchResult {
  tripId: number;
  driver: {
    id: number;
    name?: string;
  };
  vehicle: {
    id: number;
    brand?: string;
    model?: string;
  };
  departurePoint: {
    id: number;
    city: string;
    passageTime: string;
  };
  arrivalPoint: {
    id: number;
    city: string;
    passageTime: string;
  };
  pricePerSeat: number;
  availableSeats: number;
  status: TripStatus;
  stopPointsCount?: number;
  stopCities?: string[];
}

export interface TripSearchParams {
  from: string;
  to: string;
  date?: string;
  seats?: number;
}

export interface Reservation {
  id: number;
  tripId: number;
  passengerId: number;
  departurePoint: {
    id: number;
    city: string;
    passageTime?: string;
  };
  arrivalPoint: {
    id: number;
    city: string;
    passageTime?: string;
  };
  numberOfSeats: number;
  totalPrice: number;
  status: ReservationStatus;
  createdAt?: string;
  tripDepartureDate?: string;
  tripStatus?: TripStatus;
  passengerName?: string;
  passengerPhone?: string;
  driverName?: string;
  vehicleLabel?: string;
}

export interface CreateReservationRequest {
  passengerId: number;
  tripId: number;
  departurePointId: number;
  arrivalPointId: number;
  numberOfSeats: number;
}

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface ApiErrorPayload {
  status: number;
  message: string;
  errors?: Record<string, string>;
}
