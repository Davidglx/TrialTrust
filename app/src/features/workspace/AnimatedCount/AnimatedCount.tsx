import { useEffect, useRef } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';

export function AnimatedCount({ value }: { value: number }) {
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const count = useMotionValue(reduced ? value : 0);
  const rounded = useTransform(count, (latest) => Math.round(latest).toLocaleString());
  useEffect(() => {
    if (reduced) {
      count.set(value);
      return;
    }
    count.set(0);
    if (!visible) return;
    const controls = animate(count, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [value, visible, reduced, count]);
  if (reduced) return <strong ref={ref}>{value.toLocaleString()}</strong>;
  return (
    <motion.strong ref={ref} aria-label={value.toLocaleString()}>
      {rounded}
    </motion.strong>
  );
}
