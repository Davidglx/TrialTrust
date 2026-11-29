import { ApproachRoot } from './ApproachSection.styles';
import { Reveal } from '../motion/Reveal/Reveal';

const principles = [
  {
    title: 'Know the agent',
    text: 'The coordinator will verify the specialist’s registered owner, signing key, and published agent card before sharing a case.',
    note: 'Identity before handoff',
  },
  {
    title: 'Keep the receipt',
    text: 'A signed screening report will link the result to the agent, source version, and payment that produced it.',
    note: 'Traceable work',
  },
  {
    title: 'Protect the record',
    text: 'The planned audit contract will store report commitments. Patient details stay off chain, and the study team makes the final decision.',
    note: 'Private patient records',
  },
];

export function ApproachSection() {
  return (
    <ApproachRoot
      className="approach-section container"
      id="approach"
      aria-labelledby="approach-title"
    >
      <div className="section-index">
        <span>Approach</span>
      </div>
      <Reveal className="approach-heading">
        <h2 id="approach-title">
          How agents
          <br />
          stay accountable
        </h2>
        <p>
          Two agents. Defined responsibilities.
          <br />A study team with the final say.
        </p>
      </Reveal>
      <div className="principles">
        {principles.map((item, index) => (
          <Reveal className="principle" key={item.title} delay={index * 0.1}>
            <span className="principle-number">0{index + 1}</span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <span className="principle-note">{item.note}</span>
          </Reveal>
        ))}
      </div>
      <Reveal className="build-note">
        <span className="build-label">In development</span>
        <p>
          We're building the full screening workflow: patient-record intake, real trial search,
          specialist agents, sponsored testnet payments, and signed reports.
        </p>
        <a href="https://github.com/Davidglx/TrialTrust" target="_blank" rel="noreferrer">
          Follow the build
        </a>
      </Reveal>
    </ApproachRoot>
  );
}
