import { useEffect, useRef } from 'react';

// Always holds the newest value, for timers and animation callbacks that must call the latest
// version of a function without being restarted every time it changes.
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}
