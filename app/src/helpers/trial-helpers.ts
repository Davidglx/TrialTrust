import type { TrialSnapshot } from '../types/api-trial';

export abstract class TrialHelpers {
  static readonly sourceLabels: Record<TrialSnapshot['source'], string> = {
    'clinicaltrials.gov': 'ClinicalTrials.gov',
    isrctn: 'ISRCTN',
    provided: 'Provided protocol',
  };

  static searchMatches(trial: TrialSnapshot, condition: string) {
    const query = condition.trim();
    if (!query) return [];

    const phrase = query
      .split(/\s+/)
      .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('\\s+');
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${phrase}(?![\\p{L}\\p{N}])`, 'iu');
    const match = (text: string, label: string) => {
      const found = pattern.exec(text);
      if (!found) return null;

      const end = found.index + found[0].length;
      return {
        label,
        before:
          (found.index > 75 ? '…' : '') + text.slice(Math.max(0, found.index - 75), found.index),
        text: found[0],
        after: text.slice(end, end + 95) + (text.length > end + 95 ? '…' : ''),
      };
    };
    const inclusion = trial.criteria
      .filter((criterion) => criterion.kind === 'inclusion')
      .map((criterion) => match(criterion.text, 'Inclusion criterion'))
      .find(Boolean);
    const registryMatch =
      inclusion ??
      trial.conditions.map((value) => match(value, 'Registry condition')).find(Boolean) ??
      match(trial.title, 'Study title') ??
      trial.criteria
        .filter((criterion) => criterion.kind === 'unspecified')
        .map((criterion) => match(criterion.text, 'Eligibility text'))
        .find(Boolean);
    const exclusion = trial.criteria
      .filter((criterion) => criterion.kind === 'exclusion')
      .map((criterion) => match(criterion.text, 'Exclusion criterion'))
      .find(Boolean);
    return [registryMatch, exclusion].filter((value) => value !== undefined && value !== null);
  }
}
