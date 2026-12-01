import { ApproachRoot } from './ApproachSection.styles';
import { Reveal } from '../motion/Reveal/Reveal';

const principles = [
  {
    title: 'Know the agent',
    text: 'The coordinator verifies a signed handoff before the screening specialist reviews a case.',
    note: 'Identity before handoff',
  },
  {
    title: 'Keep the receipt',
    text: 'Each signed source report keeps the findings and trial snapshots together for verification and study-team review.',
    note: 'Traceable work',
  },
  {
    title: 'Protect the record',
    text: 'Wallet sign-in controls access to saved cases and reports. Patient details stay off chain, and the study team makes the final decision.',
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
    </ApproachRoot>
  );
}
