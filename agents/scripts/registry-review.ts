import { createHash } from 'node:crypto';
import type { TrialSnapshot } from '../types/trial.js';

type Capture = {
  capturedAt: string;
  searches: {
    query: {
      condition: string;
      registry: 'clinicaltrials.gov' | 'isrctn';
      pageSize: 5;
    };
    trials: TrialSnapshot[];
  }[];
};

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderRegistryReview(capture: Capture, captureSha256: string) {
  const pages = capture.searches.map(({ query, trials }, searchIndex) => {
    // Stable per capture, with no rank position in the digest or rendered record.
    const candidates = trials
      .map((trial) => ({
        trial,
        order: createHash('sha256')
          .update(JSON.stringify([captureSha256, searchIndex, trial.id]))
          .digest('hex'),
      }))
      .sort((a, b) => a.order.localeCompare(b.order));

    const registry =
      query.registry === 'isrctn' ? 'ISRCTN' : 'ClinicalTrials.gov';
    const cards = candidates.map(({ trial }) => {
      const sourceUrl = trial.sourceUrl ?? '';
      const source = /^https:\/\//i.test(sourceUrl)
        ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noreferrer">${escapeHtml(trial.id)}</a>`
        : escapeHtml(trial.id);
      return `
        <article data-trial="${escapeHtml(trial.id)}">
          <small>${source} · ${escapeHtml(trial.conditions.join(' · '))}</small>
          <h3>${escapeHtml(trial.title)}</h3>
          <details><summary>Captured eligibility text</summary><p class="eligibility">${escapeHtml(trial.eligibilityText)}</p></details>
          <div class="judgment">
            <label>Grade
              <select name="grade" required>
                <option value="">Choose a grade</option>
                <option value="2">2 · Direct match</option>
                <option value="1">1 · Partial match</option>
                <option value="0">0 · Incidental or unrelated</option>
              </select>
            </label>
            <label>Reason<input name="reason" required pattern=".*\\S.*" maxlength="500" placeholder="Quote or describe the evidence"></label>
          </div>
        </article>`;
    });
    return `
      <section>
        <h2>${escapeHtml(query.condition)} <small>${registry}</small></h2>
        ${cards.length ? cards.join('') : '<p>This search returned no candidates.</p>'}
      </section>`;
  });

  const metadata = {
    captureSha256,
    searches: capture.searches.map(({ query }) => ({ query })),
  };
  const json = JSON.stringify(metadata).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TrialTrust registry ranking review</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0 auto; max-width: 55rem; padding: 1.5rem; font: 1rem/1.55 system-ui, sans-serif; color: #24333d; background: #f7f9fa; }
  header, section { padding: 1.25rem; border: 1px solid #d7e0e6; border-radius: .6rem; background: white; margin-bottom: 1rem; }
  h1, h2, h3, p { margin: 0 0 .6rem; }
  h2 { font-size: 1.2rem; }
  h2 small { display: inline-block; margin-left: .5em; font-weight: 500; }
  h3 { font-size: 1rem; }
  small, a { color: #435f72; }
  article { padding: 1rem 0; border-top: 1px solid #e1e7eb; }
  summary { cursor: pointer; }
  .eligibility { white-space: pre-wrap; overflow-wrap: anywhere; margin: .75rem 0; }
  .judgment { display: grid; gap: .75rem; grid-template-columns: 13rem 1fr; margin-top: .75rem; }
  label { display: grid; gap: .25rem; font-size: .9rem; }
  select, input, button { padding: .55rem; font: inherit; border: 1px solid #8f9fa9; border-radius: .3rem; min-width: 0; }
  footer { position: sticky; bottom: 0; display: flex; align-items: center; justify-content: space-between; gap: .5rem; padding: .75rem; background: #f7f9fa; border-top: 1px solid #d7e0e6; }
  button { cursor: pointer; background: #24333d; color: white; }
  @media (max-width: 560px) { .judgment { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<header>
  <h1>TrialTrust registry ranking review</h1>
  <p>Captured ${escapeHtml(capture.capturedAt.slice(0, 10))}. Candidates appear in shuffled order.</p>
  <p>Grade how closely each study matches the search condition using the captured title, conditions, and eligibility text. Include any qualifiers in the search. Judge topical relevance only.</p>
  <ul>
    <li><strong>2 · Direct match.</strong> The condition defines the study aim or population and the record supports the search qualifiers.</li>
    <li><strong>1 · Partial match.</strong> The condition defines one cohort or qualifying condition, or the record supports the broader condition and leaves a search qualifier unclear.</li>
    <li><strong>0 · Incidental or unrelated.</strong> The condition is mentioned in passing, appears only as an exclusion, or conflicts with a search qualifier.</li>
  </ul>
  <p>Give a brief reason for each grade. The registry links open the current record for reference. Base grades on the captured material. This form saves progress in this browser when storage is available.</p>
</header>
<form id="review">
  ${pages.join('')}
  <footer>
    <output id="progress" aria-live="polite"></output>
    <button type="submit">Download completed review</button>
  </footer>
</form>
<script type="application/json" id="capture">${json}</script>
<script>
  const capture = JSON.parse(document.getElementById('capture').textContent);
  const form = document.getElementById('review');
  const cards = Array.from(form.querySelectorAll('article'));
  const progress = document.getElementById('progress');
  const draftKey = 'trialtrust-registry-review:' + capture.captureSha256;
  const fields = Array.from(form.querySelectorAll('select, input'));
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey));
    if (Array.isArray(saved) && saved.length === fields.length) {
      fields.forEach((field, index) => { field.value = saved[index]; });
    }
  } catch {}
  function updateProgress() {
    const count = cards.filter((card) =>
      card.querySelector('select').value !== '' &&
      card.querySelector('input').value.trim() !== ''
    ).length;
    progress.textContent = count + ' of ' + cards.length + ' graded';
  }
  updateProgress();
  form.addEventListener('input', () => {
    updateProgress();
    try {
      localStorage.setItem(draftKey, JSON.stringify(fields.map((field) => field.value)));
    } catch {}
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const searches = Array.from(form.querySelectorAll('section'), (page, index) => ({
      query: capture.searches[index].query,
      judgments: Object.fromEntries(Array.from(page.querySelectorAll('article'), (card) => [
        card.dataset.trial,
        {
          grade: Number(card.querySelector('select').value),
          reason: card.querySelector('input').value.trim(),
        },
      ])),
    }));
    const data = JSON.stringify({ captureSha256: capture.captureSha256, searches }, null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'trialtrust-registry-review.json';
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
</script>
</body>
</html>`;
}
