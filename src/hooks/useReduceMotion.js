import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Telefonda "hareketi azalt" açıksa true döner. Ayar okunana kadar da true'dur;
// böylece hareket istemeyen kullanıcıya bir an bile animasyon gösterilmez.
export function useReduceMotion() {
  const [reduce, setReduce] = useState(true);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (!cancelled) setReduce(value);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  return reduce;
}
