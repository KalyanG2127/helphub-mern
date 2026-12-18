export default function StatusPill({ value }) { return <span className={`pill pill-${value?.toLowerCase().replaceAll(' ', '-')}`}>{value}</span>; }
