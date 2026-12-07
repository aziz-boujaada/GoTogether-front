import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, UserX, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import {
  ActiveStatusBadge,
  ReservationStatusBadge,
  TripStatusBadge,
  formatRoleLabel,
} from '../../components/common/StatusLabel';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Skeleton } from '../../components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { HttpApiError } from '../../lib/axios';
import { formatMad, formatShortDate } from '../../lib/formatters';
import { Reservation, Trip, User, UserRole } from '../../types/api';
import { useCancelReservation, useReservations } from '../reservations/useReservations';
import { useCancelTrip, useTripsList } from '../trips/useTrips';
import { useDeleteUser, useUsersList } from '../users/useUsers';
import { useVehicles } from '../vehicles/useVehicles';

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(0);
  const [roleFilter, setRoleFilter] = useState<UserRole | undefined>(undefined);

  const [tripPage, setTripPage] = useState(0);
  const [tripSearch, setTripSearch] = useState('');

  const [userToDisable, setUserToDisable] = useState<User | null>(null);
  const [tripToCancel, setTripToCancel] = useState<Trip | null>(null);
  const [resToCancel, setResToCancel] = useState<Reservation | null>(null);

  const usersQuery = useUsersList({ page: userPage, size: 10, role: roleFilter });
  const tripsQuery = useTripsList({ page: tripPage, size: 10 });
  const reservationsQuery = useReservations({ admin: true });
  const vehiclesQuery = useVehicles(undefined, activeTab === 'vehicles' || activeTab === 'overview');

  const disableUser = useDeleteUser();
  const cancelTrip = useCancelTrip();
  const cancelReservation = useCancelReservation();

  const filteredUsers = useMemo(() => {
    const list = usersQuery.data?.content ?? [];
    if (!userSearch.trim()) return list;
    const q = userSearch.toLowerCase();
    return list.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
    );
  }, [usersQuery.data, userSearch]);

  const filteredTrips = useMemo(() => {
    const list = tripsQuery.data?.content ?? [];
    if (!tripSearch.trim()) return list;
    const q = tripSearch.toLowerCase();
    return list.filter(
      (t) =>
        t.driver?.name.toLowerCase().includes(q) ||
        (t.stopPoints ?? []).some((s) => s.city.toLowerCase().includes(q)),
    );
  }, [tripsQuery.data, tripSearch]);

  function handleTabChange(nextTab: string) {
    setActiveTab(nextTab);
    setUserPage(0);
    if (nextTab === 'drivers') setRoleFilter('DRIVER');
    else if (nextTab === 'passengers') setRoleFilter('PASSENGER');
    else if (nextTab === 'users') setRoleFilter(undefined);
  }

  async function handleConfirmDisableUser() {
    if (!userToDisable) return;
    try {
      await disableUser.mutateAsync(userToDisable.id);
      toast.success('Compte utilisateur désactivé.');
      setUserToDisable(null);
    } catch (err) {
      toast.error((err as HttpApiError).message);
      setUserToDisable(null);
    }
  }

  async function handleConfirmCancelTrip() {
    if (!tripToCancel) return;
    try {
      await cancelTrip.mutateAsync(tripToCancel.id);
      toast.success('Trajet annulé.');
      setTripToCancel(null);
    } catch (err) {
      toast.error((err as HttpApiError).message);
      setTripToCancel(null);
    }
  }

  async function handleConfirmCancelRes() {
    if (!resToCancel) return;
    try {
      await cancelReservation.mutateAsync(resToCancel.id);
      toast.success('Réservation annulée.');
      setResToCancel(null);
    } catch (err) {
      toast.error((err as HttpApiError).message);
      setResToCancel(null);
    }
  }

  const usersPageData = usersQuery.data;
  const reservations = reservationsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">Administration</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Supervision des utilisateurs, conducteurs, passagers, trajets et réservations.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="flex w-full flex-wrap justify-start h-auto gap-1">
          <TabsTrigger value="overview">Vue d’ensemble</TabsTrigger>
          <TabsTrigger value="users">Utilisateurs</TabsTrigger>
          <TabsTrigger value="drivers">Conducteurs</TabsTrigger>
          <TabsTrigger value="passengers">Passagers</TabsTrigger>
          <TabsTrigger value="trips">Trajets</TabsTrigger>
          <TabsTrigger value="vehicles">Véhicules</TabsTrigger>
          <TabsTrigger value="reservations">Réservations</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-[#64748B]">Utilisateurs enregistrés</p>
                <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0F172A]">
                  {usersPageData?.totalElements ?? '—'}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-[#64748B]">Trajets recensés</p>
                <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#059669]">
                  {tripsQuery.data?.totalElements ?? '—'}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium text-[#64748B]">Réservations totales</p>
                <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0F172A]">
                  {reservations.length}
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {(['users', 'drivers', 'passengers'] as const).map((tabKey) => (
          <TabsContent key={tabKey} value={tabKey} className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative max-w-sm flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <Input
                  placeholder="Rechercher par nom ou email..."
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setUserPage(0);
                  }}
                  className="pl-10"
                />
              </div>
              <p className="text-xs text-[#64748B] tabular-nums">
                {usersPageData?.totalElements ?? 0} résultat(s)
              </p>
            </div>

            {usersQuery.isLoading ? (
              <Skeleton className="h-64 rounded-2xl" />
            ) : usersQuery.isError ? (
              <ErrorState
                message={usersQuery.error.message}
                onRetry={() => void usersQuery.refetch()}
              />
            ) : (
              <Card>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                          <th className="px-5 py-3.5 font-medium">Nom</th>
                          <th className="px-5 py-3.5 font-medium">Email & Téléphone</th>
                          <th className="px-5 py-3.5 font-medium">Rôle</th>
                          <th className="px-5 py-3.5 font-medium">Statut</th>
                          <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {filteredUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-[#F8FAFC]">
                            <td className="px-5 py-3.5 font-medium text-[#0F172A]">
                              {u.name}
                              {u.permisNumber ? (
                                <p className="font-mono-tabular text-xs text-[#64748B]">
                                  Permis : {u.permisNumber}
                                </p>
                              ) : null}
                            </td>
                            <td className="px-5 py-3.5 text-[#64748B]">
                              <p>{u.email}</p>
                              <p className="font-mono-tabular text-xs">{u.phone}</p>
                            </td>
                            <td className="px-5 py-3.5 text-[#0F172A]">
                              {formatRoleLabel(u.role)}
                            </td>
                            <td className="px-5 py-3.5">
                              <ActiveStatusBadge active={u.active} />
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              {u.active && u.role !== 'ADMIN' ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-[#EF4444] hover:bg-red-50"
                                  onClick={() => setUserToDisable(u)}
                                >
                                  <UserX className="h-4 w-4" aria-hidden="true" />
                                  Désactiver
                                </Button>
                              ) : null}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filteredUsers.length === 0 ? (
                    <p className="px-5 py-8 text-center text-sm text-[#64748B]">
                      Aucun utilisateur ne correspond à cette recherche.
                    </p>
                  ) : null}
                  {usersPageData && usersPageData.totalPages > 1 ? (
                    <div className="flex items-center justify-between border-t border-[#E2E8F0] px-5 py-3 text-xs text-[#64748B]">
                      <span>
                        Page {usersPageData.number + 1} sur {usersPageData.totalPages}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={userPage === 0}
                          onClick={() => setUserPage((p) => Math.max(0, p - 1))}
                        >
                          Précédent
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={userPage + 1 >= usersPageData.totalPages}
                          onClick={() => setUserPage((p) => p + 1)}
                        >
                          Suivant
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        ))}

        <TabsContent value="trips" className="space-y-4">
          <div className="relative max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <Input
              placeholder="Filtrer par ville ou conducteur..."
              value={tripSearch}
              onChange={(e) => setTripSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                      <th className="px-5 py-3.5 font-medium">Trajet</th>
                      <th className="px-5 py-3.5 font-medium">Conducteur</th>
                      <th className="px-5 py-3.5 font-medium">Date départ</th>
                      <th className="px-5 py-3.5 font-medium">Statut</th>
                      <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredTrips.map((t) => {
                      const stops = t.stopPoints ?? [];
                      const first = stops[0];
                      const last = stops[stops.length - 1];
                      return (
                        <tr key={t.id} className="hover:bg-[#F8FAFC]">
                          <td className="px-5 py-3.5 font-medium text-[#0F172A]">
                            <Link to={`/trips/${t.id}`} className="hover:text-[#059669]">
                              {first && last ? `${first.city} → ${last.city}` : `Trajet #${t.id}`}
                            </Link>
                          </td>
                          <td className="px-5 py-3.5 text-[#64748B]">
                            {t.driver?.name ?? `Conducteur #${t.driverId}`}
                          </td>
                          <td className="px-5 py-3.5 text-[#64748B]">
                            {formatShortDate(t.departureDate)}
                          </td>
                          <td className="px-5 py-3.5">
                            <TripStatusBadge status={t.status} />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {t.status === 'PUBLIE' || t.status === 'COMPLET' ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-[#EF4444] hover:bg-red-50"
                                onClick={() => setTripToCancel(t)}
                              >
                                <XCircle className="h-4 w-4" aria-hidden="true" />
                                Annuler
                              </Button>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {tripsQuery.data && tripsQuery.data.totalPages > 1 ? (
                <div className="flex items-center justify-between border-t border-[#E2E8F0] px-5 py-3 text-xs text-[#64748B]">
                  <span>
                    Page {tripsQuery.data.number + 1} sur {tripsQuery.data.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={tripPage === 0}
                      onClick={() => setTripPage((p) => Math.max(0, p - 1))}
                    >
                      Précédent
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={tripPage + 1 >= tripsQuery.data.totalPages}
                      onClick={() => setTripPage((p) => p + 1)}
                    >
                      Suivant
                    </Button>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vehicles" className="space-y-4">
          {vehiclesQuery.isLoading ? (
            <Skeleton className="h-64 rounded-2xl" />
          ) : vehiclesQuery.isError ? (
            <ErrorState
              message={vehiclesQuery.error.message}
              onRetry={() => void vehiclesQuery.refetch()}
            />
          ) : (vehiclesQuery.data ?? []).length === 0 ? (
            <EmptyState
              icon={Search}
              title="Aucun véhicule enregistré"
              description="Les véhicules ajoutés par les conducteurs apparaîtront ici."
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                        <th className="px-5 py-3.5 font-medium">Véhicule</th>
                        <th className="px-5 py-3.5 font-medium">Immatriculation</th>
                        <th className="px-5 py-3.5 font-medium">Couleur</th>
                        <th className="px-5 py-3.5 font-medium">Conducteur</th>
                        <th className="px-5 py-3.5 font-medium text-right">Capacité</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {(vehiclesQuery.data ?? []).map((vehicle) => (
                        <tr key={vehicle.id} className="hover:bg-[#F8FAFC]">
                          <td className="px-5 py-3.5 font-medium text-[#0F172A]">
                            {vehicle.brand} {vehicle.model}
                          </td>
                          <td className="px-5 py-3.5 font-mono-tabular text-[#64748B]">
                            {vehicle.registrationNumber}
                          </td>
                          <td className="px-5 py-3.5 text-[#64748B]">{vehicle.color}</td>
                          <td className="px-5 py-3.5 text-[#64748B]">
                            Conducteur #{vehicle.driverId}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono-tabular">
                            {vehicle.capacity}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="reservations">
          {reservationsQuery.isLoading ? (
            <Skeleton className="h-64 rounded-2xl" />
          ) : reservationsQuery.isError ? (
            <ErrorState
              message={reservationsQuery.error.message}
              onRetry={() => void reservationsQuery.refetch()}
            />
          ) : reservations.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Aucune réservation"
              description="Les réservations effectuées sur les trajets apparaîtront ici."
            />
          ) : <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                      <th className="px-5 py-3.5 font-medium">Réf.</th>
                      <th className="px-5 py-3.5 font-medium">Passager</th>
                      <th className="px-5 py-3.5 font-medium">Segment</th>
                      <th className="px-5 py-3.5 font-medium text-right">Places</th>
                      <th className="px-5 py-3.5 font-medium text-right">Montant</th>
                      <th className="px-5 py-3.5 font-medium">Statut</th>
                      <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {reservations.map((r) => (
                      <tr key={r.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-5 py-3.5 font-mono-tabular text-xs text-[#64748B]">
                          #{r.id}
                        </td>
                        <td className="px-5 py-3.5 font-medium text-[#0F172A]">
                          {r.passengerName ?? `Passager #${r.passengerId}`}
                        </td>
                        <td className="px-5 py-3.5 text-[#64748B]">
                          {r.departurePoint.city} → {r.arrivalPoint.city}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono-tabular">
                          {r.numberOfSeats}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono-tabular font-semibold">
                          {formatMad(r.totalPrice)}
                        </td>
                        <td className="px-5 py-3.5">
                          <ReservationStatusBadge status={r.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {r.status === 'CONFIRMEE' ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-[#EF4444] hover:bg-red-50"
                              onClick={() => setResToCancel(r)}
                            >
                              Annuler
                            </Button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>}
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={Boolean(userToDisable)}
        onOpenChange={(open) => !open && setUserToDisable(null)}
        title="Désactiver cet utilisateur ?"
        description={
          userToDisable
            ? `L'utilisateur ${userToDisable.name} (${userToDisable.email}) ne pourra plus se connecter.`
            : ''
        }
        confirmLabel="Désactiver"
        destructive
        isLoading={disableUser.isPending}
        onConfirm={() => void handleConfirmDisableUser()}
      />

      <ConfirmDialog
        open={Boolean(tripToCancel)}
        onOpenChange={(open) => !open && setTripToCancel(null)}
        title="Annuler ce trajet ?"
        description="Cette action annulera le trajet pour l'ensemble de ses étapes."
        confirmLabel="Annuler le trajet"
        destructive
        isLoading={cancelTrip.isPending}
        onConfirm={() => void handleConfirmCancelTrip()}
      />

      <ConfirmDialog
        open={Boolean(resToCancel)}
        onOpenChange={(open) => !open && setResToCancel(null)}
        title="Annuler cette réservation ?"
        description="Les places seront immédiatement libérées sur le segment concerné."
        confirmLabel="Annuler la réservation"
        destructive
        isLoading={cancelReservation.isPending}
        onConfirm={() => void handleConfirmCancelRes()}
      />
    </div>
  );
}
