import {
  Car,
  History,
  LayoutDashboard,
  PlusCircle,
  Route,
  Search,
  Shield,
  Ticket,
  User,
  Users,
} from 'lucide-react';
import { DashboardLayout, DashboardNavItem } from './DashboardLayout';

const DRIVER_NAV: DashboardNavItem[] = [
  { label: 'Vue d’ensemble', to: '/driver/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Mes trajets', to: '/driver/trips', icon: Route, end: true },
  { label: 'Publier un trajet', to: '/driver/trips/create', icon: PlusCircle },
  { label: 'Mes véhicules', to: '/driver/vehicles', icon: Car },
  { label: 'Réservations reçues', to: '/driver/reservations', icon: Users },
  { label: 'Mon profil', to: '/driver/profile', icon: User },
];

const PASSENGER_NAV: DashboardNavItem[] = [
  { label: 'Vue d’ensemble', to: '/passenger/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Rechercher un trajet', to: '/search', icon: Search },
  { label: 'Mes réservations', to: '/passenger/reservations', icon: Ticket },
  { label: 'Historique', to: '/passenger/history', icon: History },
  { label: 'Mon profil', to: '/passenger/profile', icon: User },
];

const ADMIN_NAV: DashboardNavItem[] = [
  { label: 'Administration', to: '/admin/dashboard', icon: Shield, end: true },
];

export function DriverLayout() {
  return <DashboardLayout title="Espace Conducteur" navItems={DRIVER_NAV} />;
}

export function PassengerLayout() {
  return <DashboardLayout title="Espace Passager" navItems={PASSENGER_NAV} />;
}

export function AdminLayout() {
  return <DashboardLayout title="Espace Administrateur" navItems={ADMIN_NAV} />;
}
