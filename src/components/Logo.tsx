interface LogoProps {
  compact?: boolean;
}

export default function Logo({ compact = false }: LogoProps) {
  return (
    <div className={`brand ${compact ? 'compact' : ''}`} aria-label="Ovro home">
      <span className="brand-mark" aria-hidden="true">
        <span>অ</span>
        <i />
      </span>
      {!compact && <span className="brand-word">ovro<span>.</span></span>}
    </div>
  );
}
