import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapPin } from 'lucide-react';
import { normalizeApiError } from '../../../lib/axios';
import { LocationService, normalizeLocationName } from '../../locations/locationService';
import { formatMad, formatTime } from '../../../lib/formatters';
import { LocationSuggestion, StopPoint } from '../../../types/api';

interface TripRouteMapProps {
  stopPoints: StopPoint[];
  selectedDepartureId?: number;
  selectedArrivalId?: number;
}

export function TripRouteMap({
  stopPoints,
  selectedDepartureId,
  selectedArrivalId,
}: TripRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [coordinatesByCity, setCoordinatesByCity] = useState<
    Record<string, LocationSuggestion>
  >({});
  const [isLoadingLocations, setIsLoadingLocations] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const cityNames = useMemo(
    () =>
      Array.from(
        new Set(
          stopPoints
            .map((stop) => normalizeLocationName(stop.city))
            .filter((city) => city.length >= 3),
        ),
      ),
    [stopPoints],
  );

  useEffect(() => {
    const controller = new AbortController();
    setCoordinatesByCity({});
    setLocationError(null);
    setIsLoadingLocations(cityNames.length > 0);

    void Promise.all(
      cityNames.map(async (city) => {
        const suggestions = await LocationService.search(city, controller.signal);
        const normalizedCity = city.toLowerCase();
        const location =
          suggestions.find((suggestion) => normalizeLocationName(suggestion.name).toLowerCase() === normalizedCity) ??
          suggestions[0];
        return location ? [normalizedCity, location] as const : null;
      }),
    )
      .then((locations) => {
        if (controller.signal.aborted) return;
        setCoordinatesByCity(Object.fromEntries(locations.filter((item) => item !== null)));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLocationError(normalizeApiError(error).message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingLocations(false);
      });

    return () => controller.abort();
  }, [cityNames]);

  const mappedPoints = useMemo(
    () =>
      stopPoints
        .map((sp) => {
          const coord = coordinatesByCity[normalizeLocationName(sp.city).toLowerCase()];
          return coord ? { stop: sp, coord } : null;
        })
        .filter(
          (
            item,
          ): item is {
            stop: StopPoint;
            coord: LocationSuggestion;
          } => Boolean(item),
        ),
    [stopPoints, coordinatesByCity],
  );

  useEffect(() => {
    if (!containerRef.current || mappedPoints.length === 0) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const latLngs: L.LatLngExpression[] = mappedPoints.map((m) => [
      m.coord.latitude,
      m.coord.longitude,
    ]);

    L.polyline(latLngs, {
      color: '#059669',
      weight: 4,
      opacity: 0.85,
    }).addTo(map);

    mappedPoints.forEach(({ stop, coord }, index) => {
      const isSelected = stop.id === selectedDepartureId || stop.id === selectedArrivalId;
      const isEndpoint = index === 0 || index === mappedPoints.length - 1;

      const marker = L.circleMarker([coord.latitude, coord.longitude], {
        radius: isSelected ? 9 : isEndpoint ? 8 : 6,
        fillColor: isSelected ? '#064E3B' : isEndpoint ? '#059669' : '#FFFFFF',
        color: '#059669',
        weight: 2.5,
        fillOpacity: 1,
      }).addTo(map);

      const popup = document.createElement('div');
      popup.style.fontFamily = "'DM Sans', sans-serif";
      popup.style.minWidth = '140px';
      const title = document.createElement('strong');
      title.style.color = '#0F172A';
      title.style.fontSize = '13px';
      title.textContent = `${stop.stopOrder}. ${stop.city}`;
      const passage = document.createElement('span');
      passage.style.color = '#64748B';
      passage.style.fontSize = '12px';
      passage.textContent = `Passage : ${formatTime(stop.passageTime)}`;
      const price = document.createElement('span');
      price.style.color = '#047857';
      price.style.fontWeight = '600';
      price.style.fontSize = '12px';
      price.textContent = formatMad(stop.cumulativePrice);
      popup.append(title, document.createElement('br'), passage, document.createElement('br'), price);
      marker.bindPopup(popup);
    });

    if (latLngs.length >= 2) {
      const bounds = L.latLngBounds(latLngs);
      map.fitBounds(bounds, { padding: [36, 36] });
    } else if (latLngs.length === 1) {
      map.setView(latLngs[0], 9);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [mappedPoints, selectedDepartureId, selectedArrivalId]);

  if (isLoadingLocations && mappedPoints.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center text-sm text-[#64748B]">
        Chargement des coordonnées de l’itinéraire...
      </div>
    );
  }

  if (mappedPoints.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center">
        <MapPin className="mb-2 h-6 w-6 text-[#64748B]" aria-hidden="true" />
        <p className="text-sm font-medium text-[#0F172A]">
          {locationError ? 'Impossible de charger la carte' : 'Carte indisponible pour cet itinéraire'}
        </p>
        <p className="mt-1 text-xs text-[#64748B]">
          {locationError ?? 'Les coordonnées géographiques des villes saisies ne sont pas disponibles.'}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
      <div ref={containerRef} className="h-72 w-full sm:h-80" aria-label="Carte de l'itinéraire" />
    </div>
  );
}
