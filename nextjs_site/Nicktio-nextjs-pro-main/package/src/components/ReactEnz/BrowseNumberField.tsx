import type { browseNumberRange } from "@/lib/browseNumericFilters";

type Props = {
  name: string;
  label: string;
  shortLabel: string;
  value: string;
  maximum: number;
  placeholder: string;
  error?: string;
};

function BrowseNumberField({ name, label, shortLabel, value, maximum, placeholder, error }: Props) {
  const errorId = `filter-${name}-error`;
  return (
    <div className="min-w-0">
      <label className="block">
        <span className="text-xs font-medium text-muted dark:text-white/60">{shortLabel}</span>
        <input
          name={name}
          defaultValue={value}
          type="number"
          min={0}
          max={maximum}
          step={1}
          placeholder={placeholder}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b"
        />
      </label>
      {error ? <p id={errorId} className="mt-1 text-xs font-semibold text-red-700 dark:text-red-300">{error}</p> : null}
    </div>
  );
}

export default function BrowseNumberRange({ label, min, max, maximum }: ReturnType<typeof browseNumberRange> & { label: string }) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="text-sm font-bold">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        <BrowseNumberField {...min} label={`Min ${label}`} shortLabel="Min" maximum={maximum} placeholder="0" />
        <BrowseNumberField {...max} label={`Max ${label}`} shortLabel="Max" maximum={maximum} placeholder={String(maximum)} />
      </div>
    </fieldset>
  );
}
