'use client';

import { useSyncExternalStore } from 'react';

const subscribeToHydration = () => () => {};
const getClientReady = () => true;
const getServerReady = () => false;

/** Disable client-only form actions until React has attached their event handlers. */
export function useLoanClientReady() {
  return useSyncExternalStore(subscribeToHydration, getClientReady, getServerReady);
}

const query = '(prefers-reduced-motion: reduce)';
const getSnapshot = () => window.matchMedia(query).matches;
const getServerSnapshot = () => false;
const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

/** Keep the server and first client render identical, then apply the browser preference. */
export function useLoanReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
