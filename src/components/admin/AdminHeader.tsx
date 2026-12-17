import { requireUser } from "@/server/auth/session";
import { ROLES } from "@/server/models/User";
import { AdminChrome } from "./AdminChrome";

/**
 * Reads the signed-in user and renders the sidebar (desktop) or top bar and drawer (phones).
 * Links a role can't use are not shown; every page and action also checks the role on the server.
 */
export async function AdminSidebar() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  return (
    <AdminChrome
      user={{ name: user.name, email: user.email, role: ROLES[user.role].label }}
      links={[
        { href: "/admin", label: "Leads", icon: "leads" },
        ...(isAdmin
          ? ([
              { href: "/admin/content", label: "Website content", icon: "content" },
              { href: "/admin/team", label: "Team", icon: "team" },
              { href: "/admin/settings", label: "Settings", icon: "settings" },
            ] as const)
          : []),
      ]}
    />
  );
}

/** Placeholder with the same size, shown while the session is read. */
export function AdminSidebarSkeleton() {
  return (
    <>
      <div aria-hidden="true" className="h-16 border-b border-[#ece6dc] bg-white lg:hidden" />
      <div aria-hidden="true" className="hidden border-r border-[#ece6dc] bg-white lg:block" />
    </>
  );
}
