import { FaqRoot } from './FaqSection.styles';
import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

import type { FaqQuestion } from '../../types/faq';

const questions: FaqQuestion[] = [
  {
    question: 'Who is TrialTrust for?',
    answer: [
      'Research coordinators, clinical research teams, and trial navigators who need to compare patient records with study criteria and review the evidence behind each finding.',
    ],
  },
  {
    question: 'What can I do in the workspace?',
    answer: [
      'Save a patient summary or upload a record, search ClinicalTrials.gov or ISRCTN, and screen selected studies or a protocol you provide. Review the agent activity, cited evidence, and outstanding information in the resulting report.',
      'Saved runs remain available in Run history, where you can search, filter, and download completed reports individually or together.',
    ],
  },
  {
    question: 'Does TrialTrust use real study data?',
    answer: [
      'The workspace searches live study records from ClinicalTrials.gov and ISRCTN. Patient summaries and laboratory results come from the records you supply; a public study registry does not provide access to private patient charts.',
      'The public landing-page example uses a fictional case and illustrative criteria. In the workspace, a synthetic sample can be screened against live registry studies.',
    ],
    source: {
      label: 'About ClinicalTrials.gov study data',
      href: 'https://clinicaltrials.gov/data-api/how-download-study-records',
    },
  },
  {
    question: 'What is ClinicalTrials.gov?',
    answer: [
      'ClinicalTrials.gov is a public database of clinical research studies and information about their results, maintained by the US National Library of Medicine. TrialTrust uses study records and eligibility criteria from this registry when you choose it in Find trials.',
    ],
    source: {
      label: 'About ClinicalTrials.gov',
      href: 'https://clinicaltrials.gov/about-site/about-ctg',
    },
  },
  {
    question: 'What is ISRCTN?',
    answer: [
      'ISRCTN is a public clinical study registry covering interventional and observational studies. Each registered study has an ISRCTN identifier. TrialTrust offers it as another source of study records and eligibility criteria.',
    ],
    source: { label: 'About the ISRCTN registry', href: 'https://www.isrctn.com/page/about' },
  },
  {
    question: 'How do I search ClinicalTrials.gov or ISRCTN?',
    answer: [
      'Save a patient record, open Find trials, and choose the Study registry dropdown. Select ClinicalTrials.gov or ISRCTN, review the condition and optional location, then choose Search trials. For ISRCTN, the location field expects a recruitment country.',
      'From a saved report, Search ISRCTN studies opens that registry’s search form using the same patient context. Review the search condition before submitting it.',
    ],
  },
  {
    question: 'Why does my report only show studies from one registry?',
    answer: [
      'A saved report records the studies selected for that screening run. Adding another registry to TrialTrust does not add studies to an existing report. Use Explore more studies to search another registry and select studies for another screening run. Your earlier report stays in Run history.',
    ],
  },
  {
    question: 'Why might a study be missing from search results?',
    answer: [
      'The workspace looks for studies that are recruiting or not yet recruiting. A specific condition or location can narrow the results. ISRCTN search checks up to 20 recent matching records and has no Load more option, so try a broader condition or another recruitment country.',
      'Study records and recruitment status can change. Use the registry-record link to check the original entry. If you have a protocol that is not available in either search, use Provided protocol to supply its eligibility criteria.',
    ],
  },
  {
    question: 'Can I download several screening reports at once?',
    answer: [
      'Yes. Open Run history, select up to 20 completed runs, and choose Download ZIP. You can include PDFs, source JSON with activity, or both. Each archive includes a summary CSV.',
      'PDF study titles and numbered source references link to the relevant sections. Registry links open the original study records.',
    ],
  },
  {
    question: 'Why does this screen use a synthetic case?',
    answer: [
      'Case 014 is a test patient, and the trial criteria shown here are an illustrative snapshot. They let you explore the workflow and test situations such as missing laboratory results without using a real patient record.',
      'The workspace also supports synthetic records, live registry searches, and patient records you are authorized to review.',
    ],
  },
  {
    question: 'How is patient information handled?',
    answer: [
      'Patient records stay off chain. Wallet sign-in scopes saved cases and reports to your account. The configured screening service processes the supplied record; registry searches use the condition and optional location rather than the full patient summary.',
    ],
  },
  {
    question: 'How does Concordium fit in?',
    answer: [
      'Concordium Wallet currently identifies your workspace account through a signed sign-in message. Connecting and signing in do not submit a payment or publish patient records on chain.',
    ],
  },
  {
    question: 'Can developers integrate TrialTrust into their own applications?',
    answer: [
      'Yes. The TypeScript, Go, and Rust SDKs support trial search, paid Testnet screening, and signed report verification.',
    ],
    source: { label: 'Developer SDK quickstart', href: '#developers' },
  },
  {
    question: 'Who decides whether a patient is eligible?',
    answer: [
      'The study team makes the final eligibility and enrollment decision using the complete patient record and current trial protocol. TrialTrust organizes candidate studies, supporting evidence, and unresolved questions for that review.',
    ],
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const reduce = useReducedMotion();
  return (
    <FaqRoot className="faq-section container" id="faq" aria-labelledby="faq-title">
      <div>
        <motion.h2
          id="faq-title"
          initial={false}
          whileInView={reduce ? undefined : { y: [12, 0], opacity: [0.65, 1] }}
          viewport={{ once: true }}
          transition={{ duration: 0.35 }}
        >
          Questions
        </motion.h2>
      </div>
      <div className="questions">
        {questions.map(({ question, answer, source }, index) => {
          const open = openIndex === index;
          const questionId = `faq-question-${index}`;
          const answerId = `faq-answer-${index}`;
          return (
            <motion.article
              className={`faq-item${open ? ' is-open' : ''}`}
              key={question}
              initial={false}
              whileInView={reduce ? undefined : { y: [12, 0], opacity: [0.65, 1] }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.32, delay: Math.min(index * 0.035, 0.14) }}
            >
              <motion.span
                className="faq-active-marker"
                aria-hidden="true"
                initial={false}
                animate={{ scaleY: open ? 1 : 0, opacity: open ? 1 : 0 }}
                transition={{ duration: reduce ? 0 : 0.18 }}
              />
              <h3>
                <button
                  className="faq-question"
                  id={questionId}
                  aria-expanded={open}
                  aria-controls={answerId}
                  onClick={() => setOpenIndex((current) => (current === index ? null : index))}
                >
                  <span>{question}</span>
                  <span className="faq-toggle" aria-hidden="true">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 18 18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    >
                      <path d="M4 9H14" />
                      <motion.path
                        d="M9 4V14"
                        initial={false}
                        animate={{ rotate: open ? 90 : 0, opacity: open ? 0 : 1 }}
                        style={{ transformOrigin: '9px 9px' }}
                        transition={{ duration: reduce ? 0 : 0.16, ease: [0.2, 0.8, 0.2, 1] }}
                      />
                    </svg>
                  </span>
                </button>
              </h3>
              <motion.div
                className="faq-answer"
                id={answerId}
                role="region"
                aria-labelledby={questionId}
                aria-hidden={!open}
                inert={!open}
                initial={false}
                animate={{ height: open ? 'auto' : 0 }}
                transition={{ duration: reduce ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="faq-answer-content">
                  {answer.map((paragraph, paragraphIndex) => (
                    <motion.p
                      key={paragraph}
                      initial={false}
                      animate={{ opacity: open ? 1 : 0, y: open ? 0 : -5 }}
                      transition={{
                        duration: reduce ? 0 : open ? 0.2 : 0.1,
                        delay: reduce || !open ? 0 : paragraphIndex * 0.04,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {paragraph}
                    </motion.p>
                  ))}
                  {source && (
                    <a
                      className="faq-source"
                      href={source.href}
                      target={source.href.startsWith('#') ? undefined : '_blank'}
                      rel={source.href.startsWith('#') ? undefined : 'noreferrer'}
                    >
                      {source.label}
                    </a>
                  )}
                </div>
              </motion.div>
            </motion.article>
          );
        })}
      </div>
    </FaqRoot>
  );
}
