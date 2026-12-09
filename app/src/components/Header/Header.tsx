import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react';
import { Brand } from '../Brand/Brand';
import { HeaderRoot, mobileNavigation } from './Header.styles';

const links = [
  { label: 'Workflow', href: '#workflow' },
  { label: 'Evidence', href: '#evidence' },
  { label: 'Developers', href: '#developers' },
  { label: 'Docs', href: '/docs' },
  { label: 'Open workspace', href: '/workspace' },
  { label: 'GitHub', href: 'https://github.com/Davidglx/TrialTrust', external: true },
];

const ease = [0.22, 1, 0.36, 1] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus({ preventScroll: true });
    const desktop = window.matchMedia(`(${mobileNavigation})`);

    function handleResize() {
      if (desktop.matches) return;
      dialog.current?.close();
      setOpen(false);
    }

    desktop.addEventListener('change', handleResize);
    return () => desktop.removeEventListener('change', handleResize);
  }, [open]);

  function openMenu() {
    dialog.current?.showModal();
    setOpen(true);
  }

  function followLink() {
    dialog.current?.close();
    setOpen(false);
  }

  return (
    <HeaderRoot className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className="navigation" aria-label="Main navigation">
          {links.map(({ label, href, external }) => (
            <a
              key={href}
              href={href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noreferrer' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        <button
          className="menu-toggle"
          type="button"
          aria-label="Open navigation"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={openMenu}
        >
          <Menu size={23} aria-hidden="true" />
        </button>
      </div>
      <dialog
        ref={dialog}
        id="mobile-navigation"
        className="mobile-dialog"
        aria-label="Mobile navigation"
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        <AnimatePresence onExitComplete={() => dialog.current?.close()}>
          {open && (
            <motion.div
              className="mobile-panel"
              initial={reduce ? false : { opacity: 0, y: -16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: reduce ? 0 : 0.4, ease }}
            >
              <div className="panel-header">
                <span>Explore TrialTrust</span>
                <button
                  type="button"
                  ref={closeButton}
                  aria-label="Close navigation"
                  onClick={() => setOpen(false)}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <nav aria-label="Main navigation">
                {links.map(({ label, href, external }, index) => (
                  <motion.a
                    key={href}
                    href={href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noreferrer' : undefined}
                    onClick={followLink}
                    initial={reduce ? false : { opacity: 0, y: 13 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: reduce ? 0 : 0.35,
                      delay: reduce ? 0 : 0.07 + index * 0.043,
                      ease,
                    }}
                  >
                    {label}
                    {external ? (
                      <ArrowUpRight size={18} aria-hidden="true" />
                    ) : (
                      <ArrowRight size={18} aria-hidden="true" />
                    )}
                  </motion.a>
                ))}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </dialog>
    </HeaderRoot>
  );
}
