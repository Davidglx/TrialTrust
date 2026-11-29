import { FaqRoot } from './FaqSection.styles';
import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

type Question = {
  question: string;
  answer: string[];
  source?: { label: string; href: string };
};

const questions: Question[] = [
  {
    question: 'Who is TrialTrust for?',
    answer: [
      'Research coordinators, clinical research teams, and trial navigators who need to compare patient records with study criteria and review the evidence behind each finding.',
    ],
  },
  {
    question: 'What will the full application do?',
    answer: [
      'We are building the complete workflow: patient-record intake, real trial search, evidence-based prescreening, specialist agents, sponsored testnet payments, and signed screening reports.',
      'Each finding will retain its source, and missing information will remain visible for the study team to resolve.',
    ],
  },
  {
    question: 'Will TrialTrust use real data?',
    answer: [
      'The full application will use real study records from public registries such as ClinicalTrials.gov. Patient summaries and lab results will come from records supplied by authorized users or connected clinical systems.',
      'Public trial records describe studies. They do not give the application access to private patient charts. The live data connections are part of the build.',
    ],
    source: {
      label: 'About ClinicalTrials.gov study data',
      href: 'https://clinicaltrials.gov/data-api/how-download-study-records',
    },
  },
  {
    question: 'Why does this screen use a synthetic case?',
    answer: [
      'Case 014 is a test patient, and the trial criteria shown here are an illustrative snapshot. They let you explore the workflow and test situations such as missing lab results before live data connections are available.',
      'Synthetic cases support development and testing. The full application is being built for real trial data and patient records supplied with authorization.',
    ],
  },
  {
    question: 'How will patient information be handled?',
    answer: [
      'The planned design keeps patient records off chain and limits access to the people and services authorized for a case. On-chain report commitments will support verification without publishing medical records.',
    ],
  },
  {
    question: 'How does Concordium fit in?',
    answer: [
      'We are integrating agent identity through the Agent Registry, sponsored testnet payments through x402, and report commitments through a Rust contract. Together, these connections will link a screening report to the agent and transaction that produced it.',
    ],
  },
  {
    question: 'Who decides whether a patient is eligible?',
    answer: [
      'The study team makes the final eligibility and enrollment decision using the complete patient record and current trial protocol. TrialTrust will organize candidate trials, supporting evidence, and unresolved questions for that review.',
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
                    <a className="faq-source" href={source.href} target="_blank" rel="noreferrer">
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
