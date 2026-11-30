import { useState, useCallback } from 'react';
import { readStorage, writeStorage } from '../services/storage.js';

export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => readStorage(key, initialValue));

  const setValue = useCallback(
    (valueOrUpdater) => {
      setStoredValue((prev) => {
        const nextValue = valueOrUpdater instanceof Function ? valueOrUpdater(prev) : valueOrUpdater;
        writeStorage(key, nextValue);
        return nextValue;
      });
    },
    [key]
  );

  return [storedValue, setValue];
}
