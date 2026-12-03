export default function Spinner({ size = "md", label }: { size?: "sm" | "md"; label?: string }) {
  const dimension = size === "sm" ? "h-4 w-4 border-2" : "h-6 w-6 border-2";
  return (
    <span role={label ? "status" : undefined} className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className={`${dimension} inline-block animate-spin rounded-full border-current border-t-transparent motion-reduce:animate-none`}
      />
      {label && <span className="text-sm text-zinc-600 dark:text-zinc-400">{label}</span>}
    </span>
  );
}
