import { Suspense } from "react";
import { AdminSidebar, AdminSidebarSkeleton } from "@/components/admin/AdminHeader";

export default function DashboardLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <Suspense fallback={<AdminSidebarSkeleton />}>
        <AdminSidebar />
      </Suspense>
      <main id="main" className="min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </main>
    </div>
  );
}
