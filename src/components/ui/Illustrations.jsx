/** Original inline SVG illustration: city street, collection truck and sorting bins. */
export function HeroIllustration({ className = '' }) {
  return (
    <svg viewBox="0 0 640 460" className={className} role="img" aria-label="Illustration of a waste collection truck on a clean city street with recycling bins">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#CCFBF1" /><stop offset="1" stopColor="#F0FDF4" /></linearGradient>
      </defs>
      <rect width="640" height="460" rx="28" fill="url(#sky)" />
      <circle cx="530" cy="85" r="38" fill="#FDE68A" />
      <g fill="#99F6E4"><rect x="40" y="170" width="70" height="170" rx="4" /><rect x="120" y="120" width="90" height="220" rx="4" /><rect x="220" y="190" width="70" height="150" rx="4" /><rect x="470" y="150" width="80" height="190" rx="4" /><rect x="560" y="200" width="60" height="140" rx="4" /></g>
      <g fill="#F0FDFA"><rect x="135" y="140" width="14" height="14" /><rect x="165" y="140" width="14" height="14" /><rect x="135" y="170" width="14" height="14" /><rect x="165" y="170" width="14" height="14" /><rect x="485" y="170" width="14" height="14" /><rect x="515" y="170" width="14" height="14" /><rect x="485" y="200" width="14" height="14" /><rect x="515" y="200" width="14" height="14" /></g>
      <g fill="#16A34A"><circle cx="305" cy="285" r="26" /><rect x="301" y="300" width="8" height="42" fill="#166534" /><circle cx="440" cy="295" r="20" /><rect x="436" y="305" width="8" height="35" fill="#166534" /></g>
      <rect x="0" y="340" width="640" height="120" fill="#334155" />
      <rect x="0" y="336" width="640" height="10" fill="#CBD5E1" />
      <g fill="#F8FAFC"><rect x="30" y="405" width="60" height="6" rx="3" /><rect x="150" y="405" width="60" height="6" rx="3" /><rect x="270" y="405" width="60" height="6" rx="3" /><rect x="390" y="405" width="60" height="6" rx="3" /><rect x="510" y="405" width="60" height="6" rx="3" /></g>
      <g>
        <rect x="170" y="262" width="200" height="100" rx="10" fill="#15803D" />
        <rect x="370" y="290" width="80" height="72" rx="10" fill="#166534" />
        <path d="M388 296h46a6 6 0 016 6v22h-52z" fill="#CCFBF1" />
        <rect x="190" y="282" width="120" height="14" rx="7" fill="#DCFCE7" opacity=".7" />
        <circle cx="216" cy="372" r="22" fill="#0F172A" /><circle cx="216" cy="372" r="10" fill="#94A3B8" />
        <circle cx="410" cy="372" r="22" fill="#0F172A" /><circle cx="410" cy="372" r="10" fill="#94A3B8" />
        <path d="M205 320a22 22 0 0144-6M254 316l-6 12-12-6" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g>
        <rect x="480" y="300" width="36" height="52" rx="5" fill="#15803D" /><rect x="476" y="294" width="44" height="9" rx="3" fill="#166534" />
        <rect x="530" y="300" width="36" height="52" rx="5" fill="#0F766E" /><rect x="526" y="294" width="44" height="9" rx="3" fill="#115E59" />
        <rect x="580" y="300" width="36" height="52" rx="5" fill="#2563EB" /><rect x="576" y="294" width="44" height="9" rx="3" fill="#1D4ED8" />
      </g>
      <g transform="translate(84 242)"><path d="M0 0c-14 0-26 11-26 25 0 18 26 44 26 44s26-26 26-44C26 11 14 0 0 0z" fill="#fff" stroke="#15803D" strokeWidth="4" /><circle cx="0" cy="25" r="9" fill="#15803D" /></g>
    </svg>
  );
}
