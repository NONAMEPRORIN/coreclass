import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth";
import { getUnreadNotificationCount } from "@/lib/queries/notifications";
import { getPendingRegistrationCount } from "@/lib/queries/registrations";
import { isTreasuryOfficer } from "@/lib/queries/treasury";
import { isRankManager } from "@/lib/queries/ranks";
import { Skeleton } from "@/components/ui/skeleton";

export default function HubLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas p-6">
          <div className="mx-auto flex max-w-6xl gap-4">
            <Skeleton className="hidden h-[80vh] w-[268px] lg:block" />
            <div className="flex-1 space-y-4">
              <Skeleton className="h-16" />
              <Skeleton className="h-40" />
              <Skeleton className="h-64" />
            </div>
          </div>
        </div>
      }
    >
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}

async function AuthenticatedShell({ children }: { children: ReactNode }) {
  await connection();
  const user = await requireUser();
  const [unreadCount, officer, rankManager, pendingApprovals] = await Promise.all([
    getUnreadNotificationCount(user.id),
    isTreasuryOfficer(user),
    isRankManager(user),
    user.role === "student" ? Promise.resolve(0) : getPendingRegistrationCount(user),
  ]);
  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      pendingApprovals={pendingApprovals}
      isTreasurer={officer}
      canManageRanks={rankManager}
    >
      {children}
    </AppShell>
  );
}
