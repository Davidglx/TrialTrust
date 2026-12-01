import { BrandLink } from './Brand.styles';
export function TrustMark({ className = '' }: { className?: string }) {
  return (
    <svg
      className={className}
      width="42"
      height="42"
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
    >
      <rect width="44" height="44" rx="10" fill="#ffda24" />
      <path d="M15 6h14v5h-3v8l9 14c2 3 .4 5-3 5H12c-3.4 0-5-2-3-5l9-14v-8h-3V6Z" fill="#202226" />
      <g fill="#ffda24">
        <circle cx="16" cy="28" r="2.2" />
        <circle cx="22" cy="25" r="2.2" />
        <circle cx="28" cy="28" r="2.2" />
        <path d="M12.5 35v-1a3.5 3.5 0 0 1 7 0v1h-7Zm6-3v-1a3.5 3.5 0 0 1 7 0v1h-7Zm6 3v-1a3.5 3.5 0 0 1 7 0v1h-7Z" />
      </g>
    </svg>
  );
}

export function Brand({ inverse = false, href = '#top' }: { inverse?: boolean; href?: string }) {
  return (
    <BrandLink
      className={`brand ${inverse ? 'brand-inverse' : ''}`}
      href={href}
      aria-label="TrialTrust home"
    >
      <TrustMark />
      <span>TrialTrust</span>
    </BrandLink>
  );
}
