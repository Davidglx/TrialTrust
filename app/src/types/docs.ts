export type DocsLanguage = 'TypeScript' | 'Go' | 'Rust';

export interface DocsCard {
  title: string;
  text: string;
  href: string;
}

export interface DocsEndpoint {
  method: 'GET' | 'POST' | 'SSE';
  path: string;
  text: string;
  access: 'public' | 'session';
}

export type DocsIllustration =
  | 'backend'
  | 'checkout'
  | 'concordium'
  | 'local-stack'
  | 'prescreening'
  | 'ranking'
  | 'record-to-report'
  | 'registry'
  | 'sdk';

export type DocsBlock =
  | { type: 'heading'; text: string }
  | { type: 'text'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'steps'; items: string[] }
  | { type: 'code'; code: string; label?: string }
  | { type: 'tabs'; samples: Record<DocsLanguage, string> }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'note'; title: string; text: string }
  | { type: 'cards'; items: DocsCard[] }
  | { type: 'endpoints'; rows: DocsEndpoint[] }
  | { type: 'figure'; image: DocsIllustration; alt: string };

export interface DocsPage {
  slug: string;
  group: string;
  title: string;
  lead: string;
  blocks: DocsBlock[];
}

export type DocsInline =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'strong'; text: string }
  | { kind: 'link'; text: string; href: string };
