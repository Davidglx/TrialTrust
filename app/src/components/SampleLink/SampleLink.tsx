import { SampleAnchor } from './SampleLink.styles';
export function SampleLink({ className = '' }: { className?: string }) {
  return (
    <SampleAnchor className={'sample-link ' + className} href="#workflow">
      Explore the sample
    </SampleAnchor>
  );
}
