import { HeaderRoot } from './Header.styles';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Brand } from '../Brand/Brand';

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <HeaderRoot className="site-header">
      <div className="header-inner">
        <Brand />
        <button
          className="menu-toggle"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav
          id="main-navigation"
          className={`navigation ${open ? 'is-open' : ''}`}
          aria-label="Main navigation"
        >
          <a href="#workflow" onClick={() => setOpen(false)}>
            Workflow
          </a>
          <a href="#evidence" onClick={() => setOpen(false)}>
            Evidence
          </a>
          <a href="#developers" onClick={() => setOpen(false)}>
            Developers
          </a>
          <a href="/workspace" onClick={() => setOpen(false)}>
            Open workspace
          </a>
          <a
            className="nav-source"
            href="https://github.com/Davidglx/TrialTrust"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
        </nav>
      </div>
    </HeaderRoot>
  );
}
