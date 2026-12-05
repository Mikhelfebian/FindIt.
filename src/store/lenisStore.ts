import { createContext, useContext } from 'react';

export interface ScrollToParams {
  offset?: number;
  duration?: number;
  immediate?: boolean;
}

export interface LenisContextValue {
  scrollTo: (target: number | string | HTMLElement, options?: ScrollToParams) => void;
  refreshScroll: () => void;
}

export const LenisContext = createContext<LenisContextValue | undefined>(undefined);

export function useLenisScroll(): LenisContextValue {
  const ctx = useContext(LenisContext);
  if (!ctx) {
    throw new Error('useLenisScroll must be used within LenisProvider');
  }
  return ctx;
}
