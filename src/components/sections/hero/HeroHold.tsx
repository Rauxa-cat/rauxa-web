'use client';

import { useEffect, useLayoutEffect } from 'react';
import { holdUntilDecoded } from './hold';

// The hold has to land before the browser paints the incoming hero, which a
// layout effect does and `useEffect` does not. The server has nothing to pause,
// so that side takes the plain effect and React stops warning about one it
// cannot run.
const useHoldEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

// Arms the hold on a client navigation; a cold load is armed by the script.
export function HeroHold() {
  useHoldEffect(holdUntilDecoded, []);
  return null;
}
