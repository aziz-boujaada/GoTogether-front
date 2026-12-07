import { useEffect, useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  Car,
  ChevronDown,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ErrorState } from '../components/common/ErrorState';
import { CityAutocomplete } from '../components/common/CityAutocomplete';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { useTripsList } from '../features/trips/useTrips';
import { formatMad, formatShortDate, formatTime } from '../lib/formatters';

const FAQ_ITEMS = [
  {
    question: 'Comment fonctionne le calcul du prix sur un trajet multi-étapes ?',
    answer:
      'Chaque étape possède un prix cumulé depuis la ville de départ. Lorsque vous réservez un segment intermédiaire, le tarif par place correspond à la différence entre le prix cumulé de votre ville d’arrivée et celui de votre ville de départ, multipliée par le nombre de places choisies.',
  },
  {
    question: 'Comment est calculée la disponibilité des places par segment ?',
    answer:
      'Une place réservée entre Marrakech et Safi libère ce même siège entre Safi et Essaouira. GoTogether vérifie automatiquement la disponibilité minimale sur chacun des tronçons que vous traversez.',
  },
  {
    question: 'Puis-je annuler une réservation après confirmation ?',
    answer:
      'Oui. Conformément aux règles de la plateforme, une réservation peut être annulée jusqu’à 24 heures avant l’heure de départ prévue, directement depuis votre espace passager.',
  },
  {
    question: 'Quelles informations sont requises pour publier un trajet ?',
    answer:
      'Vous devez disposer d’un compte Conducteur avec un numéro de permis renseigné, enregistrer au moins un véhicule avec sa capacité, puis définir un itinéraire d’au moins deux étapes avec horaires et prix cumulés croissants.',
  },
];

const HERO_MESSAGES = [
  '"Ana mzaoug fik dini nchof LMGHRIB"',
  '"Ana mzaoug fik dini m3ak a LHBIB"',
];

export function LandingPage() {
  const navigate = useNavigate();
  const [from, setFrom] = useState('Marrakech');
  const [to, setTo] = useState('Essaouira');
  const [date, setDate] = useState('2026-12-10');
  const [seats, setSeats] = useState('1');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroMessageIndex, setHeroMessageIndex] = useState(0);
  const [heroText, setHeroText] = useState('');

  const popularTripsQuery = useTripsList({ status: 'PUBLIE', page: 0, size: 3 });

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setHeroText(HERO_MESSAGES.join(' '));
      return;
    }

    const message = HERO_MESSAGES[heroMessageIndex];
    const timeout = window.setTimeout(() => {
      if (heroText.length < message.length) {
        setHeroText(message.slice(0, heroText.length + 1));
      } else {
        setHeroText('');
        setHeroMessageIndex((heroMessageIndex + 1) % HERO_MESSAGES.length);
      }
    }, heroText.length < message.length ? 85 : 1200);

    return () => window.clearTimeout(timeout);
  }, [heroMessageIndex, heroText]);

  function handleSwapCities() {
    setFrom(to);
    setTo(from);
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (from.trim()) params.set('from', from.trim());
    if (to.trim()) params.set('to', to.trim());
    if (date) params.set('date', date);
    if (seats) params.set('seats', seats);
    navigate(`/search?${params.toString()}`);
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-center lg:col-span-6"
            >
              <p className="text-sm font-semibold text-[#059669]">
                Covoiturage interurbain au Maroc
              </p>
              <h1
                className="font-display mt-3 font-bold tracking-tight text-[#0F172A]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', lineHeight: 1.08, textWrap: 'balance' }}
              >
                Voyagez ensemble, allez plus loin.
              </h1>
              <p className="hero-typewriter mt-4 min-h-[2.5em] text-2xl font-bold leading-tight text-[#047857] sm:text-3xl">
                {heroText}
              </p>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg">
                Trouvez un trajet, choisissez vos étapes et partagez vos frais de voyage partout au
                Maroc.
              </p>

              {/* Main Search Bar */}
              <form
                onSubmit={handleSearchSubmit}
                className="mt-8 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="hero-from"
                      className="mb-1.5 block text-xs font-medium text-[#64748B]"
                    >
                      Ville de départ
                    </label>
                    <CityAutocomplete
                      id="hero-from"
                      value={from}
                      onChange={setFrom}
                      placeholder="Ex. Marrakech"
                      ariaLabel="Ville de départ"
                    />
                  </div>

                  <div className="flex justify-center sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleSwapCities}
                      aria-label="Inverser la ville de départ et la ville d'arrivée"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] transition-colors hover:border-[#059669] hover:text-[#059669] cursor-pointer"
                    >
                      <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="sm:col-span-5">
                    <label
                      htmlFor="hero-to"
                      className="mb-1.5 block text-xs font-medium text-[#64748B]"
                    >
                      Ville d’arrivée
                    </label>
                    <CityAutocomplete
                      id="hero-to"
                      value={to}
                      onChange={setTo}
                      placeholder="Ex. Essaouira"
                      ariaLabel="Ville d'arrivée"
                    />
                  </div>

                  <div className="sm:col-span-5">
                    <label
                      htmlFor="hero-date"
                      className="mb-1.5 block text-xs font-medium text-[#64748B]"
                    >
                      Date de voyage
                    </label>
                    <div className="relative">
                      <Calendar
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                        aria-hidden="true"
                      />
                      <input
                        id="hero-date"
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="flex h-11 w-full rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-3 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-3">
                    <label
                      htmlFor="hero-seats"
                      className="mb-1.5 block text-xs font-medium text-[#64748B]"
                    >
                      Passagers
                    </label>
                    <div className="relative">
                      <Users
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                        aria-hidden="true"
                      />
                      <select
                        id="hero-seats"
                        value={seats}
                        onChange={(e) => setSeats(e.target.value)}
                        className="flex h-11 w-full rounded-xl border border-[#E2E8F0] bg-white pl-9 pr-3 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                      >
                        <option value="1">1 place</option>
                        <option value="2">2 places</option>
                        <option value="3">3 places</option>
                        <option value="4">4 places</option>
                      </select>
                    </div>
                  </div>

                  <div className="sm:col-span-4">
                    <Button type="submit" size="lg" className="h-11 w-full">
                      <Search className="h-4 w-4" aria-hidden="true" />
                      Rechercher
                    </Button>
                  </div>
                </div>
              </form>
            </motion.div>

            {/* Hero Image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-100 sm:h-96 lg:h-full lg:min-h-[420px]">
                <img
                  src="/src/assets/images/hero_morocco_road_1796591483016.jpg"
                  alt="Voiture circulant sur une route panoramique au Maroc entre l'Atlas et l'Atlantique"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-white">
                  <p className="text-sm font-medium">
                    Axe Marrakech · Youssoufia · Safi · Essaouira
                  </p>
                  <span className="font-mono-tabular text-xs font-medium text-emerald-200">
                    Paiement par segment en MAD
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Popular Trips from live API */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              Trajets publiés récemment
            </h2>
            <p className="mt-1.5 text-sm text-[#64748B]">
              Consultez les prochains départs disponibles ou affinez votre segment dans la recherche.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/search">
              Explorer tous les trajets
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {popularTripsQuery.isLoading ? (
            [0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))
          ) : popularTripsQuery.isError ? (
            <div className="col-span-full">
              <ErrorState
                message={popularTripsQuery.error.message}
                onRetry={() => void popularTripsQuery.refetch()}
              />
            </div>
          ) : popularTripsQuery.data && popularTripsQuery.data.content.length > 0 ? (
            popularTripsQuery.data.content.map((trip) => {
              const stops = trip.stopPoints ?? [];
              const first = stops[0];
              const last = stops[stops.length - 1];
              return (
                <Link
                  key={trip.id}
                  to={`/trips/${trip.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 transition-colors hover:border-[#059669]"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#64748B]">
                      <span>{formatShortDate(trip.departureDate)}</span>
                      <span className="font-mono-tabular font-medium text-[#047857]">
                        {trip.availableSeats} places max
                      </span>
                    </div>

                    <h3 className="font-display mt-3 text-lg font-semibold text-[#0F172A] group-hover:text-[#059669]">
                      {first && last ? `${first.city} → ${last.city}` : `Trajet #${trip.id}`}
                    </h3>

                    {stops.length > 0 ? (
                      <p className="mt-2 text-xs text-[#64748B]">
                        {stops.map((s) => `${s.city} (${formatTime(s.passageTime)})`).join(' · ')}
                      </p>
                    ) : (
                      <p className="mt-2 text-xs text-[#64748B]">
                        Départ à {formatTime(trip.departureDate)} · Voir les étapes détaillées
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
                    <span className="text-sm text-[#64748B]">
                      {trip.driver?.name ?? `Conducteur #${trip.driverId}`}
                      {trip.vehicle ? ` · ${trip.vehicle.brand} ${trip.vehicle.model}` : ''}
                    </span>
                    {last ? (
                      <span className="font-mono-tabular text-base font-bold text-[#0F172A]">
                        {formatMad(last.cumulativePrice)}
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[#059669]">Voir détails →</span>
                    )}
                  </div>
                </Link>
              );
            })
          ) : (
            <div className="col-span-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
              Aucun trajet publié disponible pour le moment.
            </div>
          )}
        </div>
      </section>

      {/* How GoTogether Works */}
      <section id="comment-ca-marche" className="border-y border-[#E2E8F0] bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-100">
                <img
                  src="/src/assets/images/how_it_works_carpool_1796591483012.jpg"
                  alt="Voyageurs marocains préparant leurs bagages avant un départ en covoiturage"
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                Comment fonctionne GoTogether
              </h2>
              <p className="mt-2 text-sm text-[#64748B] sm:text-base">
                Une approche structurée pour réserver ou proposer uniquement les tronçons utiles.
              </p>

              <div className="mt-8 space-y-6">
                <div className="flex gap-4 border-b border-[#E2E8F0] pb-6">
                  <span className="font-mono-tabular text-sm font-bold text-[#059669]">01.</span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#0F172A]">
                      Recherchez votre segment exact
                    </h3>
                    <p className="mt-1 text-sm text-[#64748B]">
                      Indiquez votre ville de montée et votre ville de descente. Le moteur identifie
                      tous les trajets dont l’itinéraire ordonné traverse ces deux étapes avec des
                      places libres.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 border-b border-[#E2E8F0] pb-6">
                  <span className="font-mono-tabular text-sm font-bold text-[#059669]">02.</span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#0F172A]">
                      Visualisez les étapes et le tarif cumulé
                    </h3>
                    <p className="mt-1 text-sm text-[#64748B]">
                      Consultez la chronologie complète des arrêts, les horaires de passage, la
                      carte OpenStreetMap et la différence de tarif calculée automatiquement.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <span className="font-mono-tabular text-sm font-bold text-[#059669]">03.</span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#0F172A]">
                      Confirmez vos places en toute sérénité
                    </h3>
                    <p className="mt-1 text-sm text-[#64748B]">
                      Le serveur verrouille les places sur chaque sous-segment traversé et garantit
                      la possibilité d’annuler jusqu’à 24 heures avant le départ.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-step Carpooling Explanation */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Le covoiturage multi-étapes expliqué simplement
          </h2>
          <p className="mt-2 text-sm text-[#64748B] sm:text-base">
            Exemple concret sur l’axe Marrakech → Essaouira : un même siège peut accueillir plusieurs
            passagers sur des segments complémentaires.
          </p>
        </div>

        <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-4">
            {[
              { city: 'Marrakech', time: '08h00', price: 0, note: 'Point de départ' },
              { city: 'Youssoufia', time: '09h30', price: 30, note: 'Étape 2' },
              { city: 'Safi', time: '10h30', price: 50, note: 'Étape 3' },
              { city: 'Essaouira', time: '12h00', price: 80, note: 'Terminus' },
            ].map((step, idx) => (
              <div key={step.city} className="relative flex flex-col justify-between rounded-xl bg-[#F8FAFC] p-4">
                <div>
                  <span className="font-mono-tabular text-xs font-medium text-[#059669]">
                    Étape {idx + 1} · {step.time}
                  </span>
                  <h3 className="font-display mt-1 text-lg font-semibold text-[#0F172A]">
                    {step.city}
                  </h3>
                  <p className="text-xs text-[#64748B]">{step.note}</p>
                </div>
                <p className="font-mono-tabular mt-4 text-base font-bold text-[#0F172A]">
                  {formatMad(step.price)} <span className="text-xs font-normal text-[#64748B]">cumulé</span>
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-6 md:grid-cols-2">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#059669]" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold text-[#0F172A]">Passager A : Marrakech → Safi (1 place)</p>
                <p className="text-[#64748B]">
                  Tarif calculé : <span className="font-mono-tabular font-medium text-[#0F172A]">(50 - 0) × 1 = 50 MAD</span>.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#064E3B]" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold text-[#0F172A]">Passager B : Safi → Essaouira (1 place)</p>
                <p className="text-[#64748B]">
                  Tarif calculé : <span className="font-mono-tabular font-medium text-[#0F172A]">(80 - 50) × 1 = 30 MAD</span>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits: Drivers & Passengers + Shared Mobility */}
      <section className="border-y border-[#E2E8F0] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
              <Car className="h-6 w-6 text-[#059669]" aria-hidden="true" />
              <h3 className="font-display mt-4 text-lg font-semibold text-[#0F172A]">
                Pour les conducteurs
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#64748B]">
                <li>· Enregistrez plusieurs véhicules et maîtrisez la capacité proposée.</li>
                <li>· Valorisez les places libres sur les villes intermédiaires de votre axe.</li>
                <li>· Suivez vos trajets publiés, réservations reçues et clôtures depuis votre espace.</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
              <Wallet className="h-6 w-6 text-[#059669]" aria-hidden="true" />
              <h3 className="font-display mt-4 text-lg font-semibold text-[#0F172A]">
                Pour les passagers
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#64748B]">
                <li>· Ne payez que pour le segment parcouru grâce aux prix cumulés transparents.</li>
                <li>· Visualisez les horaires de passage et le tracé complet sur la carte.</li>
                <li>· Annulez sans friction jusqu’à 24 heures avant le départ prévu.</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
              <ShieldCheck className="h-6 w-6 text-[#059669]" aria-hidden="true" />
              <h3 className="font-display mt-4 text-lg font-semibold text-[#0F172A]">
                Économies et mobilité partagée
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
                En ouvrant les trajets interurbains aux arrêts intermédiaires, les véhicules roulent
                avec moins de sièges vides, les frais de route sont répartis équitablement en MAD et
                les villes moyennes gagnent en accessibilité quotidienne.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
          Questions fréquentes
        </h2>
        <div className="mt-6 divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] bg-white">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.question} className="px-6 py-4">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 py-1 text-left font-display text-sm font-semibold text-[#0F172A] sm:text-base cursor-pointer"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen ? (
                  <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">{item.answer}</p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-[#064E3B] px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Prêt à prendre la route ?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-emerald-100 sm:text-base">
              Rejoignez GoTogether en tant que passager ou conducteur et planifiez votre prochain
              déplacement interurbain au Maroc.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-white text-[#064E3B] hover:bg-emerald-50">
              <Link to="/search">Rechercher un trajet</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-emerald-300/40 bg-transparent text-white hover:bg-emerald-800"
            >
              <Link to="/register?role=DRIVER">Publier un trajet</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
