export interface FaqQuestion {
  question: string;
  answer: string[];
  source?: { label: string; href: string };
}
