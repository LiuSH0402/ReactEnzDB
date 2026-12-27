export default function BrowseFilterError({ message, resetHref }: { message: string; resetHref: string }) {
  return <main className="reactenz-container reactenz-page"><section className="reactenz-page-intro reactenz-page-compact-hero"><h1>Check numeric filters</h1><p role="alert" className="my-5 text-sm leading-6">{message}</p><a className="font-semibold text-primary underline" href={resetHref}>Reset filters</a></section></main>;
}
