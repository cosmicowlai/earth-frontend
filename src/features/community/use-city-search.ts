import { useEffect, useState } from 'react';
import { api, type CitySuggestion } from './http';
import { resolveCity } from './major-cities';

export function cityName(city: CitySuggestion) {
  const curated = resolveCity(city.name);
  return curated?.country === city.country ? curated.name : city.name;
}

export function useCitySearch(value: string, enabled = true) {
  const query = value.trim();
  const [response, setResponse] = useState<{
    query: string;
    cities: CitySuggestion[];
    failed: boolean;
  }>();

  useEffect(() => {
    if (!enabled || query.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const cities = await api<CitySuggestion[]>(
          `/location/cities?${new URLSearchParams({ q: query })}`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted)
          setResponse({ query, cities, failed: false });
      } catch {
        if (!controller.signal.aborted)
          setResponse({ query, cities: [], failed: true });
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, enabled]);

  const current = enabled && response?.query === query ? response : undefined;
  return {
    cities: current?.cities ?? [],
    failed: current?.failed ?? false,
    loading: enabled && query.length >= 2 && !current,
  };
}
