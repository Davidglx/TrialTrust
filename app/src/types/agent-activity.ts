export type ActivityKind = 'search' | 'source' | 'identity' | 'report';
export interface ActivityStage {
  actor: 'Coordinator' | 'Specialist';
  title: string;
  summary: string;
  working: string;
  handoff: string;
  events: { kind: ActivityKind; label: string; detail: string }[];
}
