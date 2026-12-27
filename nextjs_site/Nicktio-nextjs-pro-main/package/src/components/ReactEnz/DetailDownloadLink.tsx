import ExportDownloadButton from "./ExportDownloadButton";
export default function DetailDownloadLink({ type, id }: {
  type: "reaction-detail" | "enzyme-detail" | "organism-detail" | "chassis-detail"; id: string;
}) {
  return <ExportDownloadButton href={`/api/reactenzdb/export?${new URLSearchParams({type,id,format:"xml"})}`} label="Export record (Excel XML)" className="rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-white disabled:opacity-50" />;
}
