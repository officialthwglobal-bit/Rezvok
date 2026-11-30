import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  matchRoute,
  normalizeHash,
  normalizePathname,
  resolveNavigationAction,
  type RouterLocationState,
} from './routes.ts';

export interface NavigateOptions {
  readonly replace?: boolean;
}

interface RouterContextValue {
  readonly pathname: string;
  readonly hash: string;
  navigate: (to: string, options?: NavigateOptions) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

function readWindowLocation(): RouterLocationState {
  if (typeof window === 'undefined') {
    return { pathname: '/', hash: '' };
  }
  return {
    pathname: normalizePathname(window.location.pathname),
    hash: normalizeHash(window.location.hash),
  };
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function scrollToLocationTarget(hash: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';

  if (hash.length > 1) {
    const targetId = hash.slice(1);
    window.requestAnimationFrame(() => {
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior });
      }
    });
    return;
  }

  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

export function RouterProvider({ children }: { readonly children: ReactNode }) {
  const [location, setLocation] = useState<RouterLocationState>(readWindowLocation);

  useEffect(() => {
    const handlePopState = () => {
      const next = readWindowLocation();
      setLocation(next);
      scrollToLocationTarget(next.hash);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    const route = matchRoute(location.pathname);
    document.title = route ? route.documentTitle : 'Page Not Found — Rezvok Shopping Mall';
  }, [location.pathname]);

  const navigate = useCallback(
    (to: string, options?: NavigateOptions) => {
      const action = resolveNavigationAction(location, to, options);

      if (action.kind === 'external') {
        return;
      }

      if (action.kind === 'noop') {
        scrollToLocationTarget(action.hash);
        return;
      }

      try {
        if (action.kind === 'replace') {
          window.history.replaceState(null, '', action.url);
        } else {
          window.history.pushState(null, '', action.url);
        }
        setLocation({ pathname: action.pathname, hash: action.hash });
        scrollToLocationTarget(action.hash);
      } catch {
        // Fallback safely without throwing unhandled navigation exceptions
        window.location.assign(action.url);
      }
    },
    [location],
  );

  const value = useMemo<RouterContextValue>(
    () => ({
      pathname: location.pathname,
      hash: location.hash,
      navigate,
    }),
    [location.pathname, location.hash, navigate],
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterContextValue {
  const context = useContext(RouterContext);
  if (!context) {
    throw new Error('useRouter must be used inside a RouterProvider.');
  }
  return context;
}
