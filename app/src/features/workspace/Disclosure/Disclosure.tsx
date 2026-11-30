import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DisclosureRoot } from './Disclosure.styles';
export function Disclosure({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <DisclosureRoot>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id}>
        {label}
        <ChevronDown size={15} className={open ? 'expanded' : ''} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="disclosure-content">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </DisclosureRoot>
  );
}
