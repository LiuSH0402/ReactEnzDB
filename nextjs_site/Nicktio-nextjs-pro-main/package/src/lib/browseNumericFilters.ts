export function browseIntegerError(value: string, maximum: number): string | undefined {
  if (!value.trim()) return;
  const number = Number(value);
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())
    || !Number.isSafeInteger(number) || number < 0 || number > maximum) {
    return `Enter a whole number from 0 to ${maximum.toLocaleString("en-US")}.`;
  }
}

type NumericParams = Record<string, unknown>;
const rangeNames = ["Length", "Reactions", "Enzymes", "Participants", "Pairs", "Kinetics", "Pdb", "AlphaFold", "Chassis", "Relations", "Records", "Organisms", "EvidenceScore", "StructureConfidenceScore"];

export function browseNumericFilterError(params: NumericParams, maxima: Record<string, number> = {}): string | undefined {
  for (const name of rangeNames) {
    const maximum = maxima[name] ?? (name.endsWith("Score") ? 100 : Number.MAX_SAFE_INTEGER);
    const values = ["min", "max"].map(prefix => {
      const raw = params[prefix + name];
      return { key: prefix + name, value: String((Array.isArray(raw) ? raw[0] : raw) ?? "").trim() };
    });
    for (const { key, value } of values) {
      const error = browseIntegerError(value, maximum);
      if (error) return `${key}: ${error}`;
    }
    if (values.every(item => item.value !== "") && Number(values[0].value) > Number(values[1].value)) {
      return `${values[1].key}: Max must be at least Min.`;
    }
  }
}

export function assertBrowseNumericFilters(params: NumericParams, maxima: Record<string, number> = {}): void {
  const error = browseNumericFilterError(params, maxima);
  if (error) throw new Error(error);
}

export function browseNumberRange(params: Record<string, string | string[] | undefined>, name: string, maximum: number) {
  function limit(key: string) {
    const raw = params[key];
    const value = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
    return { name: key, value, error: browseIntegerError(value, maximum) };
  }

  const min = limit(`min${name}`);
  const max = limit(`max${name}`);
  if (!min.error && !max.error && min.value && max.value && Number(min.value) > Number(max.value)) {
    max.error = "Max must be at least Min.";
  }
  return { min, max, maximum };
}
