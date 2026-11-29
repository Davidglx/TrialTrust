import { Reveal } from '../Reveal/Reveal';
import type { ReactNode } from 'react';

export function ScrollSurface({ children, className }: { children: ReactNode; className: string }) {
  return <Reveal className={className}>{children}</Reveal>;
}
