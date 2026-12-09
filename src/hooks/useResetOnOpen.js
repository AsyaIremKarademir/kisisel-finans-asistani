import { useState } from 'react';

// Pencere (sheet) her açıldığında reset'i bir kez çağırır. Effect yerine çizim sırasında
// çalışır; böylece form, eski değerlerle bir kare bile görünmeden sıfırlanır.
export function useResetOnOpen(visible, reset) {
  const [wasVisible, setWasVisible] = useState(false);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) reset();
  }
}
