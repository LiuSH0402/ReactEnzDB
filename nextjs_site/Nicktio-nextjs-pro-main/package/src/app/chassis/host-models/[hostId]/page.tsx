import { permanentRedirect } from "next/navigation";

export default async function LegacyHostModelRedirect({ params }: { params: Promise<{ hostId: string }> }) {
  const { hostId } = await params;
  permanentRedirect(`/hosts/${encodeURIComponent(hostId)}`);
}
