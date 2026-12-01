/** Decorative menu-card illustration for the sign-in page. */
export default function MenuCard({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 340 440" className={className} aria-hidden="true">
      <rect x="6" y="6" width="328" height="428" rx="14" fill="#fbf6ea" />
      <rect x="20" y="20" width="300" height="400" rx="8" fill="none" stroke="#b08d57" strokeWidth="1" />
      <rect x="26" y="26" width="288" height="388" rx="6" fill="none" stroke="#b08d57" strokeWidth="0.5" opacity="0.6" />
      <text x="170" y="74" textAnchor="middle" fontFamily="Georgia, serif" fontSize="11" letterSpacing="4" fill="#7a5c2e">ANNUAL GALA</text>
      <text x="170" y="112" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="30" fill="#1f4d3e">Guest list</text>
      <line x1="120" y1="128" x2="220" y2="128" stroke="#b08d57" strokeWidth="0.8" />
      {[
        ['Priya Menon', '2', '#1f4d3e'],
        ['Rahul Shah', '1', '#1f4d3e'],
        ['Ananya Patil ★', '3', '#1f4d3e'],
        ['Vikram Rao', '–', '#a23b2a'],
        ['Meera Kulkarni', '2', '#1f4d3e'],
        ['Arjun Nair', '?', '#8a5a00'],
      ].map(([name, n, c], i) => (
        <g key={name} transform={`translate(0 ${160 + i * 34})`}>
          <text x="56" y="0" fontFamily="Georgia, serif" fontSize="15" fill="#1a1f1c">{name}</text>
          <line x1="180" y1="-4" x2="262" y2="-4" stroke="#cbbd9f" strokeDasharray="1 4" />
          <text x="284" y="0" textAnchor="end" fontFamily="Georgia, serif" fontSize="15" fill={c}>{n}</text>
        </g>
      ))}
      <line x1="56" y1="372" x2="284" y2="372" stroke="#b08d57" strokeWidth="0.8" />
      <text x="56" y="396" fontFamily="Georgia, serif" fontSize="13" fill="#6b746f" fontStyle="italic">Headcount</text>
      <text x="284" y="398" textAnchor="end" fontFamily="Georgia, serif" fontSize="22" fill="#1f4d3e">142</text>
    </svg>
  );
}
