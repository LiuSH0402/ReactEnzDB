import { permanentRedirect } from "next/navigation";

export default function MaintenancePage() {
  permanentRedirect("/about#maintenance");
}
