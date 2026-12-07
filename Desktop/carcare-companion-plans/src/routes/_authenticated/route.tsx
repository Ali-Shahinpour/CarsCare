import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { createOrder, getCurrentUser } from "@/lib/api";
import { readPlanIntent, savePlanIntent } from "@/lib/plan-intent";
import { rememberAfterLogin } from "@/lib/after-login";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const user = await getCurrentUser();
    if (!user) {
      rememberAfterLogin(location.href);
      throw redirect({ to: "/login" });
    }
    // A visitor who chose a paid plan before signing in is sent to its payment page once.
    const intent = readPlanIntent();
    if (intent && location.pathname !== "/checkout") {
      savePlanIntent(null);
      let orderId: string | null = null;
      try {
        orderId = (await createOrder(intent.plan_id, intent.months)).order.id;
      } catch {
        /* invalid plan: continue on the free plan */
      }
      if (orderId) throw redirect({ to: "/checkout", search: { order: orderId } });
    }
    return { user };
  },
  component: () => <Outlet />,
});
