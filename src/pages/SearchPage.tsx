import { FormEvent, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, Calendar, Search, SlidersHorizontal, Users } from 'lucide-react';
import { CityAutocomplete } from '../components/common/CityAutocomplete';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Skeleton } from '../components/ui/skeleton';
import { TripSearchCard } from '../features/trips/components/TripSearchCard';
import { useSearchTrips } from '../features/trips/useTrips';

type SortOption = 'price_asc' | 'time_asc' | 'duration_asc';
type TimeWindow = 'all' | 'morning' | 'afternoon' | 'evening';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFrom = searchParams.get('from') ?? 'Marrakech';
  const initialTo = searchParams.get('to') ?? 'Essaouira';
  const initialDate = searchParams.get('date') ?? '';
  const initialSeats = Number(searchParams.get('seats') ?? '1') || 1;

  const [fromInput, setFromInput] = useState(initialFrom);
  const [toInput, setToInput] = useState(initialTo);
  const [dateInput, setDateInput] = useState(initialDate);
  const [seatsInput, setSeatsInput] = useState(String(initialSeats));

  // Client filters
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('all');
  const [minSeatsFilter, setMinSeatsFilter] = useState<number>(initialSeats);
  const [sortBy, setSortBy] = useState<SortOption>('time_asc');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const searchQuery = useSearchTrips({
    from: initialFrom,
    to: initialTo,
    date: initialDate || undefined,
    seats: initialSeats,
  });

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams();
    if (fromInput.trim()) next.set('from', fromInput.trim());
    if (toInput.trim()) next.set('to', toInput.trim());
    if (dateInput) next.set('date', dateInput);
    if (seatsInput) next.set('seats', seatsInput);
    setMinSeatsFilter(Number(seatsInput) || 1);
    setSearchParams(next);
  }

  function handleSwap() {
    setFromInput(toInput);
    setToInput(fromInput);
  }

  const filteredAndSorted = useMemo(() => {
    const raw = searchQuery.data ?? [];
    const maxP = maxPrice ? Number(maxPrice) : undefined;

    const filtered = raw.filter((item) => {
      if (maxP !== undefined && !Number.isNaN(maxP) && item.pricePerSeat > maxP) {
        return false;
      }
      if (item.availableSeats < minSeatsFilter) {
        return false;
      }
      if (timeWindow !== 'all') {
        const hour = new Date(item.departurePoint.passageTime).getHours();
        if (timeWindow === 'morning' && (hour < 5 || hour >= 12)) return false;
        if (timeWindow === 'afternoon' && (hour < 12 || hour >= 18)) return false;
        if (timeWindow === 'evening' && hour < 18) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price_asc') {
        return a.pricePerSeat - b.pricePerSeat;
      }
      if (sortBy === 'duration_asc') {
        const durA =
          new Date(a.arrivalPoint.passageTime).getTime() -
          new Date(a.departurePoint.passageTime).getTime();
        const durB =
          new Date(b.arrivalPoint.passageTime).getTime() -
          new Date(b.departurePoint.passageTime).getTime();
        return durA - durB;
      }
      return (
        new Date(a.departurePoint.passageTime).getTime() -
        new Date(b.departurePoint.passageTime).getTime()
      );
    });
  }, [searchQuery.data, maxPrice, minSeatsFilter, timeWindow, sortBy]);

  const filterControls = (
    <div className="space-y-5">
      <div>
        <Label htmlFor="filter-sort">Trier par</Label>
        <select
          id="filter-sort"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          className="mt-1.5 flex h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
        >
          <option value="time_asc">Heure de départ (plus tôt)</option>
          <option value="price_asc">Prix croissant (MAD)</option>
          <option value="duration_asc">Durée la plus courte</option>
        </select>
      </div>

      <div>
        <Label htmlFor="filter-max-price">Prix maximum par place (MAD)</Label>
        <input
          id="filter-max-price"
          type="number"
          min={0}
          placeholder="Ex. 100"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className="mt-1.5 flex h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
        />
      </div>

      <div>
        <span className="block text-sm font-medium text-[#0F172A]">Heure de départ</span>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(
            [
              { value: 'all', label: 'Toute heure' },
              { value: 'morning', label: 'Matin (05h-12h)' },
              { value: 'afternoon', label: 'Après-midi' },
              { value: 'evening', label: 'Soir (18h+)' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setTimeWindow(opt.value)}
              className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                timeWindow === opt.value
                  ? 'border-[#059669] bg-emerald-50 text-[#047857]'
                  : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="filter-min-seats">Places minimales disponibles</Label>
        <select
          id="filter-min-seats"
          value={String(minSeatsFilter)}
          onChange={(e) => setMinSeatsFilter(Number(e.target.value))}
          className="mt-1.5 flex h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
        >
          <option value="1">1 place et plus</option>
          <option value="2">2 places et plus</option>
          <option value="3">3 places et plus</option>
          <option value="4">4 places et plus</option>
        </select>
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() => {
          setMaxPrice('');
          setTimeWindow('all');
          setMinSeatsFilter(1);
          setSortBy('time_asc');
        }}
      >
        Réinitialiser les filtres
      </Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Editable Search Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-3">
            <Label htmlFor="search-from">Départ</Label>
            <div className="mt-1">
              <CityAutocomplete
                id="search-from"
                value={fromInput}
                onChange={setFromInput}
                placeholder="Ville de départ"
              />
            </div>
          </div>

          <div className="flex justify-center md:col-span-1">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Inverser départ et arrivée"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#059669] hover:text-[#059669] cursor-pointer"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="md:col-span-3">
            <Label htmlFor="search-to">Arrivée</Label>
            <div className="mt-1">
              <CityAutocomplete
                id="search-to"
                value={toInput}
                onChange={setToInput}
                placeholder="Ville d'arrivée"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="search-date">Date</Label>
            <div className="relative mt-1">
              <Calendar
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="search-date"
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-[#E2E8F0] bg-white pl-9 pr-2.5 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
              />
            </div>
          </div>

          <div className="md:col-span-1">
            <Label htmlFor="search-seats">Places</Label>
            <div className="relative mt-1">
              <Users
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <select
                id="search-seats"
                value={seatsInput}
                onChange={(e) => setSeatsInput(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-[#E2E8F0] bg-white pl-8 pr-2 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
              >
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
              </select>
            </div>
          </div>

          <div className="md:col-span-2">
            <Button type="submit" className="h-11 w-full">
              <Search className="h-4 w-4" aria-hidden="true" />
              Rechercher
            </Button>
          </div>
        </div>
      </form>

      {/* Results Header + Mobile Filter Trigger */}
      <div className="mt-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-[#0F172A] sm:text-2xl">
            {initialFrom && initialTo
              ? `${initialFrom} → ${initialTo}`
              : 'Rechercher un trajet'}
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B]">
            {searchQuery.isLoading
              ? 'Recherche des trajets disponibles...'
              : `${filteredAndSorted.length} trajet${filteredAndSorted.length > 1 ? 's' : ''} disponible${filteredAndSorted.length > 1 ? 's' : ''}`}
            {initialDate ? ` · le ${initialDate}` : ''}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          className="lg:hidden"
          onClick={() => setMobileFiltersOpen(true)}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filtres
        </Button>
      </div>

      {/* Main Grid: Filters Sidebar + Results */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <h2 className="font-display mb-4 text-base font-semibold text-[#0F172A]">Filtres</h2>
            {filterControls}
          </div>
        </aside>

        <div className="space-y-4 lg:col-span-9">
          {!initialFrom.trim() || !initialTo.trim() ? (
            <EmptyState
              icon={Search}
              title="Saisissez un itinéraire"
              description="Indiquez une ville de départ et une ville d’arrivée ci-dessus pour consulter les segments disponibles."
            />
          ) : searchQuery.isLoading ? (
            [0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4">
                <div className="flex justify-between">
                  <Skeleton className="h-6 w-44" />
                  <Skeleton className="h-8 w-24" />
                </div>
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))
          ) : searchQuery.isError ? (
            <ErrorState
              message={searchQuery.error.message}
              onRetry={() => void searchQuery.refetch()}
            />
          ) : filteredAndSorted.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Aucun trajet ne correspond à votre recherche"
              description="Essayez de modifier la date, d’élargir la plage horaire ou de retirer le filtre de prix maximum."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setDateInput('');
                    setMaxPrice('');
                    setTimeWindow('all');
                    const next = new URLSearchParams();
                    if (fromInput.trim()) next.set('from', fromInput.trim());
                    if (toInput.trim()) next.set('to', toInput.trim());
                    next.set('seats', '1');
                    setSearchParams(next);
                  }}
                >
                  Rechercher sans date précise
                </Button>
              }
            />
          ) : (
            filteredAndSorted.map((item) => (
              <TripSearchCard
                key={`${item.tripId}-${item.departurePoint.id}-${item.arrivalPoint.id}`}
                result={item}
                requestedSeats={initialSeats}
              />
            ))
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer Dialog */}
      <Dialog open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Filtrer les trajets</DialogTitle>
          </DialogHeader>
          <div className="mt-2">{filterControls}</div>
          <Button className="mt-2 w-full" onClick={() => setMobileFiltersOpen(false)}>
            Appliquer les filtres
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
