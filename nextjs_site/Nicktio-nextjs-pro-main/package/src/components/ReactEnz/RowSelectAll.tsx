export default function RowSelectAll({ tableId }: { tableId: string }) {
  return <input type="checkbox" data-select-page={tableId} aria-label="Select all visible rows" className="h-4 w-4 accent-primary" />;
}
