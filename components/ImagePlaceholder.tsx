export function ImagePlaceholder({
  label,
  className = "",
}: {
  label: string;
  className?: string;
}) {
  return (
    <div
      className={`absolute inset-0 flex items-center justify-center bg-placeholder text-center text-[11px] font-semibold uppercase tracking-[.1em] text-muted-2 px-2 ${className}`}
    >
      {label}
    </div>
  );
}
