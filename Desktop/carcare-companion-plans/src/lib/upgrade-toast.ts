import { toast } from "sonner";
import { isUpgradeRequired } from "@/lib/api";

/** Shows a server error; plan-limit errors get an "upgrade" action that opens the billing page. */
export function showApiError(error: Error) {
  if (isUpgradeRequired(error)) {
    toast.error(error.message, {
      action: { label: "ارتقای پلن", onClick: () => window.location.assign("/billing") },
      duration: 8000,
    });
  } else toast.error(error.message);
}
