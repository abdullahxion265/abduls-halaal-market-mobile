import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { NO_FILTERS, type Filters } from '@/lib/types';

// Filters are kept per list so the shop, the farm page and an item page do not share them.
export type Scope = 'home' | 'farm' | 'snacks' | 'item';
type Ctx = { get: (s: Scope) => Filters; patch: (s: Scope, p: Partial<Filters>) => void; reset: (s: Scope) => void };
const FiltersCtx = createContext<Ctx | null>(null);

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [all, setAll] = useState<Record<Scope, Filters>>({ home: NO_FILTERS, farm: NO_FILTERS, snacks: NO_FILTERS, item: NO_FILTERS });
  const get = useCallback((s: Scope) => all[s], [all]);
  const patch = useCallback((s: Scope, p: Partial<Filters>) => setAll((cur) => ({ ...cur, [s]: { ...cur[s], ...p } })), []);
  const reset = useCallback((s: Scope) => setAll((cur) => ({ ...cur, [s]: NO_FILTERS })), []);
  const value = useMemo(() => ({ get, patch, reset }), [get, patch, reset]);
  return <FiltersCtx.Provider value={value}>{children}</FiltersCtx.Provider>;
}

export function useFilters(scope: Scope) {
  const c = useContext(FiltersCtx)!;
  const filters = c.get(scope);
  const count = (['district', 'reach', 'min', 'max'] as const).filter((k) => filters[k]).length + (filters.instock ? 1 : 0);
  return { filters, count, patch: (p: Partial<Filters>) => c.patch(scope, p), reset: () => c.reset(scope) };
}
