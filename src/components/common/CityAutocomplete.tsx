import * as React from 'react';
import { MapPin } from 'lucide-react';
import { normalizeApiError } from '../../lib/axios';
import { LocationSuggestion } from '../../types/api';
import { LocationService, normalizeLocationName } from '../../features/locations/locationService';
import { cn } from '../../lib/utils';

interface CityAutocompleteProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

const SEARCH_DEBOUNCE_MS = 400;

export function CityAutocomplete({
  id,
  value,
  onChange,
  placeholder = 'Ville',
  ariaLabel,
  className,
}: CityAutocompleteProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const listId = `${inputId}-locations`;
  const [locations, setLocations] = React.useState<LocationSuggestion[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isOpen, setIsOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [retryCount, setRetryCount] = React.useState(0);
  const [selectedValue, setSelectedValue] = React.useState<string | null>(null);
  const abortControllerRef = React.useRef<AbortController | null>(null);
  const debounceTimeoutRef = React.useRef<number | null>(null);
  const normalizedValue = normalizeLocationName(value);

  React.useEffect(() => {
    if (normalizedValue.length < 3 || normalizedValue === selectedValue) {
      setLocations([]);
      setErrorMessage(null);
      setIsLoading(false);
      setIsOpen(false);
      return;
    }

    debounceTimeoutRef.current = window.setTimeout(() => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsLoading(true);
      setErrorMessage(null);
      setActiveIndex(-1);
      setIsOpen(true);

      void LocationService.search(normalizedValue, controller.signal)
        .then((results) => {
          if (!controller.signal.aborted) {
            setLocations(results);
            setIsOpen(true);
          }
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            setLocations([]);
            setErrorMessage(normalizeApiError(error).message);
            setIsOpen(true);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsLoading(false);
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      if (debounceTimeoutRef.current !== null) {
        window.clearTimeout(debounceTimeoutRef.current);
      }
      abortControllerRef.current?.abort();
    };
  }, [normalizedValue, retryCount, selectedValue]);

  function chooseLocation(location: LocationSuggestion) {
    abortControllerRef.current?.abort();
    const name = normalizeLocationName(location.name);
    setSelectedValue(name);
    setLocations([]);
    setErrorMessage(null);
    setIsOpen(false);
    setActiveIndex(-1);
    onChange(name);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      if (debounceTimeoutRef.current !== null) {
        window.clearTimeout(debounceTimeoutRef.current);
        debounceTimeoutRef.current = null;
      }
      abortControllerRef.current?.abort();
      setIsOpen(false);
      setIsLoading(false);
      setActiveIndex(-1);
      return;
    }
    if (event.key === 'ArrowDown' && locations.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => (index + 1) % locations.length);
    } else if (event.key === 'ArrowUp' && locations.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => (index <= 0 ? locations.length - 1 : index - 1));
    } else if (event.key === 'Enter' && isOpen && activeIndex >= 0) {
      event.preventDefault();
      chooseLocation(locations[activeIndex]);
    }
  }

  const showResults = normalizedValue.length >= 3 && isOpen;

  return (
    <div className="relative w-full">
      <MapPin
        className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[#64748B]"
        aria-hidden="true"
      />
      <input
        id={inputId}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showResults}
        aria-controls={listId}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined}
        aria-label={ariaLabel ?? placeholder}
        autoComplete="off"
        value={value}
        onChange={(event) => {
          const nextValue = event.target.value;
          setSelectedValue(null);
          setActiveIndex(-1);
          setLocations([]);
          setErrorMessage(null);
          setIsOpen(true);
          setIsLoading(normalizeLocationName(nextValue).length >= 3);
          onChange(nextValue);
        }}
        onBlur={() => setIsOpen(false)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={cn(
          'flex h-11 w-full rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:border-[#059669]',
          className,
        )}
      />
      {showResults ? (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-lg">
          <ul id={listId} role="listbox" aria-label="Suggestions de lieux" className="max-h-60 overflow-y-auto py-1">
            {isLoading ? (
              <li role="status" className="px-3.5 py-3 text-sm text-[#64748B]">
                Recherche de lieux...
              </li>
            ) : null}
            {!isLoading && errorMessage ? (
              <li role="alert" className="px-3.5 py-3 text-sm text-[#B91C1C]">
                <p>{errorMessage}</p>
                <button
                  type="button"
                  className="mt-1 font-medium text-[#047857] underline"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => setRetryCount((count) => count + 1)}
                >
                  Réessayer
                </button>
              </li>
            ) : null}
            {!isLoading && !errorMessage && locations.length === 0 ? (
              <li role="status" className="px-3.5 py-3 text-sm text-[#64748B]">
                Aucun lieu trouvé.
              </li>
            ) : null}
            {!isLoading
              ? locations.map((location, index) => (
                  <li
                    id={`${listId}-option-${index}`}
                    key={location.sourceId}
                    role="option"
                    aria-label={`${location.name}${location.region ? `, ${location.region}` : ''}`}
                    aria-selected={index === activeIndex}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => chooseLocation(location)}
                    className={`cursor-pointer px-3.5 py-2.5 text-sm ${
                      index === activeIndex ? 'bg-emerald-50 text-[#047857]' : 'text-[#0F172A]'
                    }`}
                  >
                    <span className="font-medium">{location.name}</span>
                    {location.region ? (
                      <span className="ml-2 text-xs text-[#64748B]">{location.region}</span>
                    ) : null}
                  </li>
                ))
              : null}
          </ul>
          <p className="border-t border-[#E2E8F0] px-3.5 py-1.5 text-[11px] text-[#64748B]">
            © OpenStreetMap contributors
          </p>
        </div>
      ) : null}
    </div>
  );
}
