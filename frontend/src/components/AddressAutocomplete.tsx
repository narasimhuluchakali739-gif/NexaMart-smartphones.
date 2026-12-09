'use client';

import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, MapPin, Search } from 'lucide-react';

export type AddressSuggestion = {
  label: string;
  streetLine: string;
  city: string;
  postalCode: string;
  country: string;
};

type PhotonProperties = {
  name?: string;
  street?: string;
  housenumber?: string;
  city?: string;
  town?: string;
  village?: string;
  locality?: string;
  suburb?: string;
  district?: string;
  county?: string;
  postcode?: string;
  country?: string;
  state?: string;
};

type PhotonResponse = {
  features?: Array<{ properties?: PhotonProperties }>;
};

const directAddressSearch = process.env.NEXT_PUBLIC_ADDRESS_SEARCH_URL || 'https://photon.komoot.io/api/';

export function AddressAutocomplete({
  id,
  value,
  country,
  onChange,
  onSelect,
}: {
  id: string;
  value: string;
  country: string;
  onChange: (value: string) => void;
  onSelect: (suggestion: AddressSuggestion) => void;
}) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchEnabled, setSearchEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const cache = useRef(new Map<string, AddressSuggestion[]>());
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    const query = value.trim();
    if (!searchEnabled) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    if (query.length < 5) {
      setSuggestions([]);
      setSearching(false);
      setMessage('');
      return;
    }

    const cacheKey = query.toLowerCase() + '|' + country.toLowerCase();
    const cached = cache.current.get(cacheKey);
    if (cached) {
      setSuggestions(cached);
      setOpen(true);
      return;
    }

    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setMessage('');
      try {
        const targets = [new URL('/address-search', window.location.origin), new URL(directAddressSearch)];
        let data: PhotonResponse | null = null;
        for (const url of targets) {
          url.searchParams.set('q', query);
          url.searchParams.set('limit', '5');
          url.searchParams.set('lang', 'en');
          if (country.trim().toLowerCase() === 'india') url.searchParams.set('countrycode', 'in');
          try {
            const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
            if (response.ok) {
              data = await response.json() as PhotonResponse;
              break;
            }
          } catch (cause) {
            if (cause instanceof Error && cause.name === 'AbortError') throw cause;
          }
        }
        if (!data) throw new Error('Address search is unavailable.');
        const results = (data.features || []).flatMap(({ properties = {} }) => {
          const locality = properties.city || properties.town || properties.village || properties.locality || properties.suburb || properties.district || properties.county || '';
          const streetLine = [properties.housenumber, properties.street].filter(Boolean).join(' ') || properties.street || properties.name || '';
          if (!streetLine) return [];
          const postalCode = properties.postcode || '';
          const selectedCountry = properties.country || country || 'India';
          const label = [streetLine, locality, properties.state, postalCode, selectedCountry].filter(Boolean).join(', ');
          return [{ label, streetLine, city: locality, postalCode, country: selectedCountry }];
        });
        const unique = results.filter((item, index) => results.findIndex((other) => other.label === item.label) === index);
        cache.current.set(cacheKey, unique);
        setSuggestions(unique);
        setOpen(true);
        if (!unique.length) setMessage('No exact match yet. You can keep entering the address manually.');
      } catch (cause) {
        if (cause instanceof Error && cause.name === 'AbortError') return;
        setSuggestions([]);
        setOpen(false);
        setMessage('Address search is temporarily unavailable. You can still enter the address manually.');
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 800);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, country, searchEnabled]);

  const choose = (suggestion: AddressSuggestion) => {
    setSearchEnabled(false);
    onSelect(suggestion);
    setSuggestions([]);
    setOpen(false);
    setMessage('Street, city, and postal code filled from the selected address.');
  };

  return (
    <div className="address-lookup" onBlurCapture={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
        window.setTimeout(() => setOpen(false), 120);
      }
    }}>
      <div className="address-lookup-input">
        <Search size={16} aria-hidden="true" />
        <input
          id={id}
          role="combobox"
          value={value}
          onChange={(event) => {
            setSearchEnabled(true);
            setMessage('');
            onChange(event.target.value);
            setOpen(true);
          }}
          onFocus={() => value.trim().length >= 5 && setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
            if (event.key === 'Enter' && open && suggestions[0]) {
              event.preventDefault();
              choose(suggestions[0]);
            }
          }}
          autoComplete="street-address"
          aria-autocomplete="list"
          aria-controls={id + '-suggestions'}
          aria-expanded={open && suggestions.length > 0}
          placeholder="Start with a street, landmark, or area"
        />
        {searching && <LoaderCircle size={16} className="spin" aria-label="Searching addresses" />}
      </div>
      {open && suggestions.length > 0 && (
        <div className="address-suggestions" id={id + '-suggestions'} role="listbox" aria-label="Address suggestions">
          {suggestions.map((suggestion) => (
            <button
              type="button"
              className="address-suggestion"
              key={suggestion.label}
              role="option"
              aria-selected="false"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(suggestion)}
            >
              <span className="address-suggestion-icon"><MapPin size={16} /></span>
              <span><b>{suggestion.streetLine}</b><small>{suggestion.label}</small></span>
            </button>
          ))}
          <div className="address-attribution">Address results by Photon · © OpenStreetMap contributors</div>
        </div>
      )}
      <p className={message.includes('filled') ? 'address-lookup-note selected' : 'address-lookup-note'}>
        {message || 'Suggestions help fill the city and postal code. You can edit every field.'}
        {!message && <span> Search uses Photon and sends this query to the address provider.</span>}
      </p>
    </div>
  );
}
