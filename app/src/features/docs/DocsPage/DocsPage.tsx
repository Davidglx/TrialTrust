import { useEffect, useId, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Menu, Search, X } from 'lucide-react';
import { Brand } from '../../../components/Brand/Brand';
import { DocsHelpers } from '../../../helpers/docs-helpers';
import { NavigationHelpers } from '../../../helpers/navigation-helpers';
import type { DocsBlock, DocsLanguage, DocsPage as DocsPageContent } from '../../../types/docs';
import { docsPages } from '../content';
import { docsIllustrations } from '../content/illustrations';
import { DocsRoot } from './DocsPage.styles';

const languages: readonly DocsLanguage[] = ['TypeScript', 'Go', 'Rust'];
const ease = [0.22, 1, 0.36, 1] as const;
const spring = { type: 'spring', stiffness: 380, damping: 32 } as const;

function Inline({ text }: { text: string }) {
  return (
    <>
      {DocsHelpers.inline(text).map((part, index) => {
        if (part.kind === 'code') return <code key={index}>{part.text}</code>;
        if (part.kind === 'strong') return <strong key={index}>{part.text}</strong>;
        if (part.kind === 'link') {
          const external = /^https?:/.test(part.href);
          return (
            <a
              key={index}
              href={part.href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noreferrer' : undefined}
            >
              {part.text}
            </a>
          );
        }
        return part.text;
      })}
    </>
  );
}

function CopyButton({ value }: { value: string }) {
  const [status, setStatus] = useState<'ready' | 'copied' | 'failed'>('ready');

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <span className="docs-copy">
      <button type="button" onClick={() => void copy()} aria-label="Copy code">
        {status === 'copied' ? <Check size={14} /> : <Copy size={14} />}
        {status === 'copied' ? 'Copied' : 'Copy'}
      </button>
      <span className="docs-copy-status" role="status">
        {status === 'copied' ? 'Code copied' : status === 'failed' ? 'Clipboard unavailable.' : ''}
      </span>
    </span>
  );
}

function CodeTabs({
  samples,
  language,
  onLanguage,
}: {
  samples: Record<DocsLanguage, string>;
  language: DocsLanguage;
  onLanguage: (language: DocsLanguage) => void;
}) {
  const id = useId();
  const reduce = useReducedMotion();
  return (
    <div className="docs-code">
      <div className="docs-code-bar">
        <div
          className="docs-tabs"
          role="tablist"
          aria-label="SDK language"
          onKeyDown={NavigationHelpers.handleTabNavigation}
        >
          {languages.map((name) => (
            <button
              type="button"
              key={name}
              role="tab"
              aria-selected={name === language}
              tabIndex={name === language ? 0 : -1}
              onClick={() => onLanguage(name)}
            >
              {name === language && (
                <motion.span
                  className="docs-tab-highlight"
                  layoutId={reduce ? undefined : `docs-tab-${id}`}
                  transition={spring}
                  aria-hidden="true"
                />
              )}
              <span>{name}</span>
            </button>
          ))}
        </div>
        <CopyButton key={language} value={samples[language]} />
      </div>
      <motion.pre
        key={language}
        tabIndex={0}
        role="tabpanel"
        aria-label={`${language} example`}
        initial={reduce ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease }}
      >
        <code>{samples[language]}</code>
      </motion.pre>
    </div>
  );
}

function Figure({ src, height, alt }: { src: string; height: number; alt: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.figure
      className="docs-figure"
      initial={false}
      whileInView={reduce ? undefined : { opacity: [0.4, 1], y: [22, 0], scale: [0.985, 1] }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.7, ease }}
    >
      <img src={src} width={840} height={height} alt={alt} loading="lazy" />
    </motion.figure>
  );
}

function Block({
  block,
  language,
  onLanguage,
}: {
  block: DocsBlock;
  language: DocsLanguage;
  onLanguage: (language: DocsLanguage) => void;
}) {
  switch (block.type) {
    case 'heading':
      return <h2 id={DocsHelpers.headingId(block.text)}>{block.text}</h2>;
    case 'text':
      return (
        <p>
          <Inline text={block.text} />
        </p>
      );
    case 'list':
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>
              <Inline text={item} />
            </li>
          ))}
        </ul>
      );
    case 'steps':
      return (
        <ol className="docs-steps">
          {block.items.map((item) => (
            <li key={item}>
              <Inline text={item} />
            </li>
          ))}
        </ol>
      );
    case 'code':
      return (
        <div className="docs-code">
          <div className="docs-code-bar">
            <span className="docs-code-label">{block.label ?? ''}</span>
            <CopyButton key={block.code} value={block.code} />
          </div>
          <pre tabIndex={0}>
            <code>{block.code}</code>
          </pre>
        </div>
      );
    case 'tabs':
      return <CodeTabs samples={block.samples} language={language} onLanguage={onLanguage} />;
    case 'figure': {
      const { src, height } = docsIllustrations[block.image];
      return <Figure src={src} height={height} alt={block.alt} />;
    }
    case 'table':
      return (
        <div className="docs-table">
          <table>
            <thead>
              <tr>
                {block.head.map((cell, index) => (
                  <th key={index} scope="col">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, column) => (
                    <td key={column}>
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'note':
      return (
        <aside className="docs-note">
          <strong>{block.title}</strong>
          <p>
            <Inline text={block.text} />
          </p>
        </aside>
      );
    case 'cards':
      return (
        <div className="docs-cards">
          {block.items.map(({ title, text, href }) => (
            <a key={href} href={href}>
              <strong>
                {title} <ArrowRight size={15} aria-hidden="true" />
              </strong>
              <span>{text}</span>
            </a>
          ))}
        </div>
      );
    case 'endpoints':
      return (
        <div className="docs-table">
          <table className="docs-endpoints">
            <thead>
              <tr>
                <th scope="col">Endpoint</th>
                <th scope="col">Description</th>
                <th scope="col">Access</th>
              </tr>
            </thead>
            <tbody>
              {block.rows.map(({ method, path, text, access }) => (
                <tr key={`${method} ${path}`}>
                  <td>
                    <span className="docs-method" data-method={method}>
                      {method}
                    </span>
                    <code>{path}</code>
                  </td>
                  <td>
                    <Inline text={text} />
                  </td>
                  <td>
                    <span className="docs-access">{access}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

function pageHref(page: DocsPageContent) {
  return DocsHelpers.pagePath(docsPages, page.slug);
}

export function DocsPage({ slug }: { slug: string }) {
  const [language, setLanguage] = useState<DocsLanguage>('TypeScript');
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(false);
  const [section, setSection] = useState('');
  const reduce = useReducedMotion();
  const page = docsPages.find((candidate) => candidate.slug === (slug || docsPages[0].slug));
  const index = page ? docsPages.indexOf(page) : -1;
  const previous = index > 0 ? docsPages[index - 1] : undefined;
  const next = index >= 0 ? docsPages[index + 1] : undefined;
  const title = page?.title ?? 'Page not found';

  const groups = useMemo(() => {
    const result: { name: string; pages: DocsPageContent[] }[] = [];
    for (const candidate of docsPages) {
      if (!DocsHelpers.matches(candidate, query)) continue;
      const group = result.find(({ name }) => name === candidate.group);
      if (group) group.pages.push(candidate);
      else result.push({ name: candidate.group, pages: [candidate] });
    }
    return result;
  }, [query]);

  useEffect(() => {
    const original = document.title;
    document.title = `${title} · TrialTrust Docs`;
    return () => {
      document.title = original;
    };
  }, [title]);

  useEffect(() => {
    setMenu(false);
    const target = window.location.hash.slice(1);
    if (target) document.getElementById(target)?.scrollIntoView();
  }, [slug]);

  const headings = useMemo(
    () =>
      page ? page.blocks.flatMap((block) => (block.type === 'heading' ? [block.text] : [])) : [],
    [page],
  );

  // highlights the section being read in the page outline.
  useEffect(() => {
    const ids = headings.map(DocsHelpers.headingId);
    let frame = 0;
    function update() {
      frame = 0;
      let current = ids[0] ?? '';
      for (const id of ids) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= 140) current = id;
      }
      setSection(current);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [headings]);

  return (
    <DocsRoot>
      <a className="skip-link" href="#docs-main">
        Skip to content
      </a>
      <header className="docs-header">
        <div className="docs-header-inner">
          <div className="docs-brand">
            <Brand href="/" />
            <a className="docs-badge" href="/docs">
              Docs
            </a>
          </div>
          <nav className="docs-links" aria-label="Main navigation">
            <a href="/docs/api-reference">API reference</a>
            <a href="/workspace">Open workspace</a>
            <a href="https://github.com/Davidglx/TrialTrust" target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </nav>
          <button
            className="docs-menu-toggle"
            type="button"
            aria-expanded={menu}
            aria-controls="docs-sidebar"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            {menu ? 'Close' : 'Menu'}
          </button>
        </div>
      </header>

      <div className="docs-shell">
        <aside id="docs-sidebar" className="docs-sidebar" data-open={menu}>
          <label className="docs-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search docs"
              aria-label="Search docs"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <nav aria-label="Documentation">
            {groups.map(({ name, pages }) => (
              <div className="docs-group" key={name}>
                <h2>{name}</h2>
                {pages.map((candidate) => (
                  <a
                    key={candidate.slug}
                    href={pageHref(candidate)}
                    aria-current={candidate === page ? 'page' : undefined}
                  >
                    {candidate === page && (
                      <motion.span
                        className="docs-current"
                        layoutId={reduce ? undefined : 'docs-current'}
                        transition={spring}
                        aria-hidden="true"
                      />
                    )}
                    <span>{candidate.title}</span>
                  </a>
                ))}
              </div>
            ))}
            {!groups.length && <p className="docs-empty">No pages match “{query}”.</p>}
          </nav>
        </aside>

        <main id="docs-main" className="docs-main">
          {page ? (
            <motion.article
              key={page.slug}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease }}
            >
              <p className="docs-eyebrow">{page.group}</p>
              <h1>{page.slug === docsPages[0].slug ? 'TrialTrust documentation' : page.title}</h1>
              <p className="docs-lead">{page.lead}</p>
              {page.blocks.map((block, position) => (
                <Block key={position} block={block} language={language} onLanguage={setLanguage} />
              ))}
              <nav className="docs-pager" aria-label="Previous and next page">
                {previous ? (
                  <a href={pageHref(previous)}>
                    <small>
                      <ArrowLeft size={13} aria-hidden="true" /> Previous
                    </small>
                    {previous.title}
                  </a>
                ) : (
                  <span />
                )}
                {next ? (
                  <a className="docs-pager-next" href={pageHref(next)}>
                    <small>
                      Next <ArrowRight size={13} aria-hidden="true" />
                    </small>
                    {next.title}
                  </a>
                ) : (
                  <span />
                )}
              </nav>
            </motion.article>
          ) : (
            <article>
              <p className="docs-eyebrow">Docs</p>
              <h1>Page not found</h1>
              <p className="docs-lead">
                This documentation page does not exist. Start from the{' '}
                <a href="/docs">introduction</a>.
              </p>
            </article>
          )}
        </main>

        <aside className="docs-toc" aria-label="On this page">
          {headings.length > 0 && (
            <>
              <h2>On this page</h2>
              {headings.map((heading) => {
                const id = DocsHelpers.headingId(heading);
                return (
                  <a key={heading} href={`#${id}`} data-active={id === section}>
                    {id === section && (
                      <motion.span
                        className="docs-toc-marker"
                        layoutId={reduce ? undefined : 'docs-toc-marker'}
                        transition={spring}
                        aria-hidden="true"
                      />
                    )}
                    {heading}
                  </a>
                );
              })}
            </>
          )}
        </aside>
      </div>
    </DocsRoot>
  );
}
