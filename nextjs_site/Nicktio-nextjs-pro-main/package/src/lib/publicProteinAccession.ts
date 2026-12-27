/** A source biopart's local protein label is not a protein accession. */
export function publicProteinAccession(value: string | null | undefined): string | null {
  return value && !/^OENC\d+(?:\.p)?$/i.test(value) ? value : null;
}
