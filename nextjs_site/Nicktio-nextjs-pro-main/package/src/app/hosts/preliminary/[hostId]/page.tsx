import { permanentRedirect } from "next/navigation";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function PreliminaryHostModelPage({ params }: { params: Promise<{ hostId: string }> }) {
  const { hostId } = await params;
  permanentRedirect(`/hosts/${encodeURIComponent(hostId)}`);
}
