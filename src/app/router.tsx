import { Route, Routes } from 'react-router-dom';
import { AdminDashboardPage } from '../features/admin/AdminDashboardPage';
import { CreateTripPage } from '../features/driver/CreateTripPage';
import { DriverOverviewPage } from '../features/driver/DriverOverviewPage';
import { DriverReservationsPage } from '../features/driver/DriverReservationsPage';
import { DriverTripsPage } from '../features/driver/DriverTripsPage';
import { DriverVehiclesPage } from '../features/driver/DriverVehiclesPage';
import { PassengerOverviewPage } from '../features/passenger/PassengerOverviewPage';
import { PassengerReservationsPage } from '../features/passenger/PassengerReservationsPage';
import { ProfilePage } from '../features/users/ProfilePage';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminLayout, DriverLayout, PassengerLayout } from '../layouts/RoleLayouts';
import { ForbiddenPage, NotFoundPage, ServerErrorPage } from '../pages/ErrorPages';
import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { SearchPage } from '../pages/SearchPage';
import { TripDetailPage } from '../pages/TripDetailPage';
import { ProtectedRoute } from '../routes/ProtectedRoute';
import { RoleRoute } from '../routes/RoleRoute';

export function AppRouter() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/trips/:id" element={<TripDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/403" element={<ForbiddenPage />} />
        <Route path="/500" element={<ServerErrorPage />} />
      </Route>

      {/* Protected Role Routes */}
      <Route element={<ProtectedRoute />}>
        {/* Driver */}
        <Route element={<RoleRoute allowedRoles={['DRIVER']} />}>
          <Route element={<DriverLayout />}>
            <Route path="/driver/dashboard" element={<DriverOverviewPage />} />
            <Route path="/driver/trips" element={<DriverTripsPage />} />
            <Route path="/driver/trips/create" element={<CreateTripPage />} />
            <Route path="/driver/vehicles" element={<DriverVehiclesPage />} />
            <Route path="/driver/reservations" element={<DriverReservationsPage />} />
            <Route path="/driver/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Passenger */}
        <Route element={<RoleRoute allowedRoles={['PASSENGER']} />}>
          <Route element={<PassengerLayout />}>
            <Route path="/passenger/dashboard" element={<PassengerOverviewPage />} />
            <Route path="/passenger/reservations" element={<PassengerReservationsPage mode="all" />} />
            <Route path="/passenger/history" element={<PassengerReservationsPage mode="history" />} />
            <Route path="/passenger/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Admin */}
        <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          </Route>
        </Route>
      </Route>

      {/* Fallback 404 */}
      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
