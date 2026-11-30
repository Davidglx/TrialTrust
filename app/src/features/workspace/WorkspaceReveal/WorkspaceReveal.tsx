import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
export function WorkspaceReveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={false}
      whileInView={reduced ? undefined : { opacity: [0.5, 1], y: [22, 0] }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.48, delay: Math.min(delay, 0.15), ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
