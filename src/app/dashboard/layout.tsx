import { Suspense } from "react";
import { getSessionUser, publicProfile } from "@/lib/auth";
import { Sidebar } from "@/components/dashboard/Sidebar";

// The shell (white page, left panel space) is static; the signed-in panel streams in.
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="min-h-dvh bg-white lg:pl-[248px]">
      <Suspense fallback={<aside className="hidden lg:block fixed inset-y-0 left-0 w-[248px] border-r border-line" />}>
        <SignedInSidebar />
      </Suspense>
      {children}
    </div>
  );
}

async function SignedInSidebar() {
  const user = await getSessionUser();
  return user ? <Sidebar profile={publicProfile(user)} /> : null;
}
