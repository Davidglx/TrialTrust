import type { DocsBlock, DocsInline, DocsPage } from '../types/docs';

export abstract class DocsHelpers {
  private static readonly inlinePattern = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/;

  // returns the page slug for a docs path, an empty slug for the docs index, or null elsewhere.
  public static slugFromPath(pathname: string): string | null {
    const match = /^\/docs(?:\/([a-z0-9-]+))?\/?$/.exec(pathname);
    return match ? (match[1] ?? '') : null;
  }

  public static pagePath(pages: readonly DocsPage[], slug: string): string {
    return slug === pages[0].slug ? '/docs' : `/docs/${slug}`;
  }

  public static headingId(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  // splits the small inline syntax used by docs content: `code`, **strong** and [label](href).
  public static inline(text: string): DocsInline[] {
    return text
      .split(DocsHelpers.inlinePattern)
      .filter(Boolean)
      .map((part): DocsInline => {
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2)
          return { kind: 'code', text: part.slice(1, -1) };
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
          return { kind: 'strong', text: part.slice(2, -2) };
        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
        if (link) return { kind: 'link', text: link[1], href: link[2] };
        return { kind: 'text', text: part };
      });
  }

  public static plain(text: string): string {
    return DocsHelpers.inline(text)
      .map((part) => part.text)
      .join('');
  }

  public static searchText(page: DocsPage): string {
    return [page.group, page.title, page.lead, ...page.blocks.map(DocsHelpers.blockText)]
      .join(' ')
      .toLowerCase();
  }

  public static matches(page: DocsPage, query: string): boolean {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return true;
    const text = DocsHelpers.searchText(page);
    return terms.every((term) => text.includes(term));
  }

  private static blockText(block: DocsBlock): string {
    switch (block.type) {
      case 'heading':
      case 'text':
        return DocsHelpers.plain(block.text);
      case 'list':
      case 'steps':
        return block.items.map(DocsHelpers.plain).join(' ');
      case 'code':
        return block.code;
      case 'tabs':
        return Object.values(block.samples).join(' ');
      case 'table':
        return [...block.head, ...block.rows.flat()].map(DocsHelpers.plain).join(' ');
      case 'note':
        return `${block.title} ${DocsHelpers.plain(block.text)}`;
      case 'cards':
        return block.items.map(({ title, text }) => `${title} ${text}`).join(' ');
      case 'figure':
        return block.alt;
      case 'endpoints':
        return block.rows.map(({ method, path, text }) => `${method} ${path} ${text}`).join(' ');
    }
  }
}
