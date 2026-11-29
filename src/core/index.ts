/**
 * Routing core.
 *
 * Purity rule (scope §3.1): code under src/core must stay pure. It must not touch the DOM,
 * the network, React, Leaflet or Supabase, and it must not use global randomness
 * (Math.random). Randomness comes from an injected RNG. ESLint enforces this boundary.
 */
export const CORE_PACKAGE = 'route-gen-core' as const;
