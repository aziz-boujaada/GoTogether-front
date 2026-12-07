import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Plus,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { CityAutocomplete } from '../../components/common/CityAutocomplete';
import { ErrorState } from '../../components/common/ErrorState';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { normalizeApiError } from '../../lib/axios';
import { formatMad, formatTime } from '../../lib/formatters';
import { useAuth } from '../auth/AuthContext';
import { CreateTripFormValues, buildCreateTripSchema } from '../trips/tripSchemas';
import { useCreateTrip } from '../trips/useTrips';
import { useVehicles } from '../vehicles/useVehicles';

const STEPS = [
  'Informations générales',
  'Itinéraire',
  'Tarification',
  'Vérification et publication',
];

function formatLocalDateTime(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function createDefaultValues(): CreateTripFormValues {
  const departure = new Date();
  departure.setDate(departure.getDate() + 1);
  departure.setHours(8, 0, 0, 0);

  const middleStop = new Date(departure);
  middleStop.setMinutes(middleStop.getMinutes() + 90);
  const destination = new Date(middleStop);
  destination.setHours(destination.getHours() + 1);

  return {
    vehicleId: 0,
    departureDate: formatLocalDateTime(departure),
    availableSeats: 3,
    stopPoints: [
      { city: 'Marrakech', stopOrder: 1, passageTime: formatLocalDateTime(departure), cumulativePrice: 0 },
      { city: 'Youssoufia', stopOrder: 2, passageTime: formatLocalDateTime(middleStop), cumulativePrice: 30 },
      { city: 'Safi', stopOrder: 3, passageTime: formatLocalDateTime(destination), cumulativePrice: 50 },
    ],
  };
}

export function CreateTripPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const submissionInProgress = useRef(false);

  const vehiclesQuery = useVehicles(user?.id, Boolean(user?.id));
  const createTrip = useCreateTrip();
  const vehicles = vehiclesQuery.data ?? [];

  const [selectedVehicleId, setSelectedVehicleId] = useState<number>(0);

  const activeVehicle = useMemo(() => {
    const id = selectedVehicleId || vehicles[0]?.id || 0;
    return vehicles.find((v) => v.id === id);
  }, [selectedVehicleId, vehicles]);

  const schema = useMemo(
    () => buildCreateTripSchema(activeVehicle?.capacity),
    [activeVehicle?.capacity],
  );

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<CreateTripFormValues>({
    resolver: zodResolver(schema),
    defaultValues: createDefaultValues(),
  });

  const { fields, append, remove, swap } = useFieldArray({
    control,
    name: 'stopPoints',
  });

  const watchedValues = watch();

  useEffect(() => {
    if (selectedVehicleId === 0 && vehicles[0]) {
      setSelectedVehicleId(vehicles[0].id);
      setValue('vehicleId', vehicles[0].id, { shouldValidate: true });
    }
  }, [selectedVehicleId, setValue, vehicles]);

  function syncOrders(nextListLength?: number) {
    const current = watch('stopPoints');
    const len = nextListLength ?? current.length;
    for (let i = 0; i < len; i++) {
      setValue(`stopPoints.${i}.stopOrder`, i + 1, { shouldValidate: true });
    }
  }

  async function handleNextStep() {
    if (step === 0) {
      const ok = await trigger(['vehicleId', 'departureDate', 'availableSeats']);
      if (!ok) return;
    }
    if (step === 1) {
      syncOrders();
      const ok = await trigger(['stopPoints']);
      if (!ok) return;
    }
    setStep((prev) => Math.min(STEPS.length - 1, prev + 1));
  }

  async function onSubmit(values: CreateTripFormValues) {
    if (submissionInProgress.current) return;
    submissionInProgress.current = true;
    try {
      const created = await createTrip.mutateAsync({
        vehicleId: values.vehicleId,
        availableSeats: values.availableSeats,
        departureDate: values.departureDate,
        stopPoints: values.stopPoints.map((sp, index) => ({
          city: sp.city.trim(),
          stopOrder: index + 1,
          passageTime: sp.passageTime,
          cumulativePrice: Number(sp.cumulativePrice),
        })),
      });
      toast.success('Trajet publié avec succès !');
      navigate(`/trips/${created.id}`);
    } catch (err) {
      const apiError = normalizeApiError(err);
      const details = Object.values(apiError.fieldErrors ?? {}).filter(Boolean);
      if (apiError.status !== 401) {
        toast.error([apiError.message, ...details].join(' '));
      }
    } finally {
      submissionInProgress.current = false;
    }
  }

  if (vehiclesQuery.isLoading) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">Publier un trajet</h1>
        <Card>
          <CardContent className="p-8 text-center text-sm text-[#64748B]">
            Chargement de vos véhicules...
          </CardContent>
        </Card>
      </div>
    );
  }

  if (vehiclesQuery.isError) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">Publier un trajet</h1>
        <ErrorState
          message={vehiclesQuery.error.message}
          onRetry={() => void vehiclesQuery.refetch()}
        />
      </div>
    );
  }

  if (vehicles.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">Publier un trajet</h1>
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm text-[#64748B]">
              Vous devez enregistrer au moins un véhicule avant de publier un trajet.
            </p>
            <Button asChild className="mt-4">
              <Link to="/driver/vehicles">Ajouter un véhicule</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          Publier un trajet multi-étapes
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Définissez votre véhicule, vos villes d’arrêt et vos prix cumulés en MAD.
        </p>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STEPS.map((label, idx) => {
          const isCurrent = idx === step;
          const isDone = idx < step;
          return (
            <li
              key={label}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-xs font-medium ${
                isCurrent
                  ? 'border-[#059669] bg-emerald-50 text-[#047857]'
                  : isDone
                    ? 'border-[#E2E8F0] bg-white text-[#0F172A]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  isDone
                    ? 'bg-[#059669] text-white'
                    : isCurrent
                      ? 'border-2 border-[#059669] text-[#059669]'
                      : 'border border-[#CBD5E1] text-[#64748B]'
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </span>
              <span className="truncate">{label}</span>
            </li>
          );
        })}
      </ol>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Step 1: General Info */}
        {step === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Étape 1 : Informations générales</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="trip-vehicle">Véhicule</Label>
                  <select
                    id="trip-vehicle"
                    value={watchedValues.vehicleId}
                    onChange={(e) => {
                      const id = Number(e.target.value);
                      setSelectedVehicleId(id);
                      setValue('vehicleId', id, { shouldValidate: true });
                    }}
                    className="mt-1.5 flex h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.brand} {v.model} ({v.registrationNumber} · {v.capacity} places)
                      </option>
                    ))}
                  </select>
                  {errors.vehicleId ? (
                    <p className="mt-1 text-xs text-[#EF4444]">{errors.vehicleId.message}</p>
                  ) : null}
                </div>

                <div>
                  <Label htmlFor="trip-seats">Nombre de places proposées</Label>
                  <Input
                    id="trip-seats"
                    type="number"
                    min={1}
                    max={activeVehicle?.capacity ?? 8}
                    className="mt-1.5"
                    {...register('availableSeats', { valueAsNumber: true })}
                  />
                  {activeVehicle ? (
                    <p className="mt-1 text-xs text-[#64748B]">
                      Maximum autorisé par votre véhicule : {activeVehicle.capacity} places
                    </p>
                  ) : null}
                  {errors.availableSeats ? (
                    <p className="mt-1 text-xs text-[#EF4444]">{errors.availableSeats.message}</p>
                  ) : null}
                </div>
              </div>

              <div className="max-w-sm">
                <Label htmlFor="trip-date">Date et heure de départ</Label>
                <Input
                  id="trip-date"
                  type="datetime-local"
                  className="mt-1.5"
                  {...register('departureDate')}
                />
                {errors.departureDate ? (
                  <p className="mt-1 text-xs text-[#EF4444]">{errors.departureDate.message}</p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ) : null}

        {/* Step 2: StopPoints */}
        {step === 1 ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Étape 2 : Itinéraire multi-étapes</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const last = watchedValues.stopPoints[watchedValues.stopPoints.length - 1];
                  append({
                    city: '',
                    stopOrder: fields.length + 1,
                    passageTime: last?.passageTime || watchedValues.departureDate,
                    cumulativePrice: (last?.cumulativePrice ?? 0) + 20,
                  });
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Ajouter une étape
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {fields.map((field, index) => {
                const stopErrors = errors.stopPoints?.[index];
                return (
                  <div
                    key={field.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular text-xs font-semibold text-[#059669]">
                        Étape {index + 1} {index === 0 ? '(Départ)' : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          disabled={index === 0}
                          aria-label="Monter l'étape"
                          onClick={() => {
                            swap(index, index - 1);
                            setTimeout(() => syncOrders(), 0);
                          }}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          disabled={index === fields.length - 1}
                          aria-label="Descendre l'étape"
                          onClick={() => {
                            swap(index, index + 1);
                            setTimeout(() => syncOrders(), 0);
                          }}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 text-[#EF4444]"
                          disabled={fields.length <= 2}
                          aria-label="Supprimer l'étape"
                          onClick={() => {
                            remove(index);
                            setTimeout(() => syncOrders(fields.length - 1), 0);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <Label>Ville</Label>
                        <div className="mt-1">
                          <CityAutocomplete
                            value={watchedValues.stopPoints[index]?.city ?? ''}
                            onChange={(val) =>
                              setValue(`stopPoints.${index}.city`, val, { shouldValidate: true })
                            }
                            placeholder="Nom de la ville"
                          />
                        </div>
                        {stopErrors?.city ? (
                          <p className="mt-1 text-xs text-[#EF4444]">{stopErrors.city.message}</p>
                        ) : null}
                      </div>

                      <div>
                        <Label>Heure de passage</Label>
                        <Input
                          type="datetime-local"
                          className="mt-1"
                          {...register(`stopPoints.${index}.passageTime`)}
                        />
                        {stopErrors?.passageTime ? (
                          <p className="mt-1 text-xs text-[#EF4444]">
                            {stopErrors.passageTime.message}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <Label>Prix cumulé (MAD)</Label>
                        <Input
                          type="number"
                          min={0}
                          readOnly={index === 0}
                          className="mt-1 font-mono-tabular"
                          {...register(`stopPoints.${index}.cumulativePrice`, {
                            valueAsNumber: true,
                          })}
                        />
                        {stopErrors?.cumulativePrice ? (
                          <p className="mt-1 text-xs text-[#EF4444]">
                            {stopErrors.cumulativePrice.message}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}

              {errors.stopPoints?.root ? (
                <p className="text-xs text-[#EF4444]">{errors.stopPoints.root.message}</p>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {/* Step 3: Segment Pricing Matrix */}
        {step === 2 ? (
          <Card>
            <CardHeader>
              <CardTitle>Étape 3 : Récapitulatif tarifaire par segment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                      <th className="py-2 pr-4 font-medium">Segment</th>
                      <th className="py-2 pr-4 font-medium">Départ</th>
                      <th className="py-2 pr-4 font-medium">Arrivée</th>
                      <th className="py-2 font-medium text-right">Prix / place</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {watchedValues.stopPoints.flatMap((dep, i) =>
                      watchedValues.stopPoints.slice(i + 1).map((arr) => (
                        <tr key={`${i}-${arr.stopOrder}`}>
                          <td className="py-2.5 pr-4 font-medium text-[#0F172A]">
                            {dep.city} → {arr.city}
                          </td>
                          <td className="py-2.5 pr-4 font-mono-tabular text-[#64748B]">
                            {formatTime(dep.passageTime)}
                          </td>
                          <td className="py-2.5 pr-4 font-mono-tabular text-[#64748B]">
                            {formatTime(arr.passageTime)}
                          </td>
                          <td className="py-2.5 text-right font-mono-tabular font-semibold text-[#059669]">
                            {formatMad(Math.max(0, arr.cumulativePrice - dep.cumulativePrice))}
                          </td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {/* Step 4: Final Review */}
        {step === 3 ? (
          <Card>
            <CardHeader>
              <CardTitle>Étape 4 : Vérification avant publication</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-4 rounded-xl bg-[#F8FAFC] p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-[#64748B]">Véhicule</p>
                  <p className="font-semibold text-[#0F172A]">
                    {activeVehicle
                      ? `${activeVehicle.brand} ${activeVehicle.model}`
                      : `Véhicule #${watchedValues.vehicleId}`}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Places proposées</p>
                  <p className="font-mono-tabular font-semibold text-[#0F172A]">
                    {watchedValues.availableSeats} places
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Étapes</p>
                  <p className="font-mono-tabular font-semibold text-[#0F172A]">
                    {watchedValues.stopPoints.length} points d’arrêt
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {watchedValues.stopPoints.map((sp, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between border-b border-[#E2E8F0] py-2 last:border-b-0"
                  >
                    <span className="font-medium text-[#0F172A]">
                      {idx + 1}. {sp.city}
                    </span>
                    <span className="font-mono-tabular text-[#64748B]">
                      {formatTime(sp.passageTime)} · {formatMad(sp.cumulativePrice)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}

        {/* Wizard Navigation */}
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            disabled={step === 0}
            onClick={() => setStep((prev) => Math.max(0, prev - 1))}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Précédent
          </Button>

          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={() => void handleNextStep()}>
              Suivant
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button type="submit" disabled={isSubmitting || createTrip.isPending}>
              {createTrip.isPending ? 'Publication en cours...' : 'Publier le trajet'}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
