import { CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';
import { ReservationStatus, TripStatus, UserRole } from '../../types/api';

interface TripStatusProps {
  status: TripStatus;
}

export function TripStatusBadge({ status }: TripStatusProps) {
  const map: Record<TripStatus, { label: string; className: string; icon: typeof CheckCircle2 }> = {
    PUBLIE: {
      label: 'Publié',
      className: 'text-[#047857] bg-emerald-50 border-emerald-200',
      icon: CheckCircle2,
    },
    COMPLET: {
      label: 'Complet',
      className: 'text-amber-700 bg-amber-50 border-amber-200',
      icon: Clock,
    },
    TERMINE: {
      label: 'Terminé',
      className: 'text-slate-700 bg-slate-100 border-slate-200',
      icon: CheckCircle2,
    },
    ANNULE: {
      label: 'Annulé',
      className: 'text-red-700 bg-red-50 border-red-200',
      icon: XCircle,
    },
  };
  const cfg = map[status];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${cfg.className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

interface ReservationStatusProps {
  status: ReservationStatus;
}

export function ReservationStatusBadge({ status }: ReservationStatusProps) {
  const isConfirmed = status === 'CONFIRMEE';
  const Icon = isConfirmed ? CheckCircle2 : XCircle;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${
        isConfirmed
          ? 'text-[#047857] bg-emerald-50 border-emerald-200'
          : 'text-red-700 bg-red-50 border-red-200'
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{isConfirmed ? 'Confirmée' : 'Annulée'}</span>
    </span>
  );
}

export function formatRoleLabel(role: UserRole): string {
  switch (role) {
    case 'DRIVER':
      return 'Conducteur';
    case 'PASSENGER':
      return 'Passager';
    case 'ADMIN':
      return 'Administrateur';
  }
}

export function ActiveStatusBadge({ active }: { active: boolean }) {
  const Icon = active ? CheckCircle2 : AlertCircle;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${
        active
          ? 'text-[#047857] bg-emerald-50 border-emerald-200'
          : 'text-slate-600 bg-slate-100 border-slate-200'
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{active ? 'Actif' : 'Désactivé'}</span>
    </span>
  );
}
