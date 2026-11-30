/** The arch logo as an inline mark (gold on emerald tile). */
export function Mark({ size = 36 }: { size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-[11px] bg-velvet-900 shadow-[0_6px_14px_-8px_rgba(11,90,69,0.7)]" style={{ width: size, height: size }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="140 120 232 300" aria-hidden>
        <path d="M156 404 V236 a100 100 0 0 1 200 0 V404" fill="none" stroke="#C4A469" strokeWidth="26" strokeLinejoin="round" />
        <rect x="196" y="320" width="30" height="64" rx="8" fill="#C4A469" />
        <rect x="241" y="282" width="30" height="102" rx="8" fill="#C4A469" />
        <rect x="286" y="238" width="30" height="146" rx="8" fill="#E2CC9A" />
      </svg>
    </span>
  );
}
