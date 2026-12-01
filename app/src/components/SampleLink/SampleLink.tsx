import { SampleAnchor } from './SampleLink.styles';
export function SampleLink({
  className = '',
  href = '#workflow',
  children = 'Explore the sample',
}: {
  className?: string;
  href?: string;
  children?: string;
}) {
  return (
    <SampleAnchor className={'sample-link ' + className} href={href}>
      {children}
    </SampleAnchor>
  );
}
