import { signal, Signal } from '@angular/core';

export interface Preference<T extends string> {
  value: Signal<T>;
  save: (value: T) => void;
}

/** A choice that stays in this device. The first option is the one of who never chose. */
export const createPreference = <T extends string>(
  key: string,
  options: readonly [T, ...T[]],
): Preference<T> => {
  const read = (): T => {
    try {
      const saved = localStorage.getItem(key);
      return options.find((option) => option === saved) ?? options[0];
    } catch {
      return options[0];
    }
  };
  const value = signal(read());
  return {
    value: value.asReadonly(),
    save: (next) => {
      value.set(next);
      try {
        localStorage.setItem(key, next);
      } catch {
        // Without storage, it lasts until the page closes
      }
    },
  };
};
