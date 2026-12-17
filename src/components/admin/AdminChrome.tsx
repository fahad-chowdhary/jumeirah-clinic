"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ExternalLink, Inbox, LayoutTemplate, LogOut, Menu, Settings, Users, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/app/admin/actions";
import { Avatar } from "./ui";

const ICONS = { leads: Inbox, content: LayoutTemplate, team: Users, settings: Settings };
type NavLink = { href: string; label: string; icon: keyof typeof ICONS };
type ChromeUser = { name: string; email: string; role: string };

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" || pathname.startsWith("/admin/leads") : pathname.startsWith(href);
}

function Nav({ links, onNavigate }: { links: readonly NavLink[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Dashboard">
      <ul className="space-y-1">
        {links.map((link) => {
          const Icon = ICONS[link.icon];
          const active = isActive(pathname, link.href);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-[0.9375rem] font-medium transition-colors ${
                  active ? "bg-sand-deep text-white shadow-[0_8px_20px_-12px_rgb(122_92_69/0.8)]" : "text-black/70 hover:bg-cream hover:text-ink"
                }`}
              >
                <Icon aria-hidden="true" className="size-[1.125rem]" />
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function UserCard({ user }: { user: ChromeUser }) {
  return (
    <div className="rounded-2xl bg-cream p-3">
      <div className="flex items-center gap-3">
        <Avatar name={user.name} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-black/55">{user.role}</p>
        </div>
      </div>
      <form action={logoutAction} className="mt-3">
        <button type="submit" className="btn btn-outline btn-sm w-full">
          <LogOut aria-hidden="true" className="size-4" /> Sign out
        </button>
      </form>
    </div>
  );
}

function Panel({ user, links, onNavigate }: { user: ChromeUser; links: readonly NavLink[]; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-6 p-5">
      <Link href="/admin" onClick={onNavigate} className="px-2 pt-1">
        <Image src="/icons/logo-dark.svg" alt="Jumeirah American Clinic dashboard" width={170} height={36} className="h-auto w-[170px]" />
      </Link>
      <div className="flex-1">
        <p className="eyebrow px-4 pb-2">Workspace</p>
        <Nav links={links} onNavigate={onNavigate} />
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="mt-4 flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium text-black/60 transition-colors hover:bg-cream hover:text-ink"
        >
          <ExternalLink aria-hidden="true" className="size-4" /> View website
        </a>
      </div>
      <UserCard user={user} />
    </div>
  );
}

export function AdminChrome({ user, links }: { user: ChromeUser; links: readonly NavLink[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Phones and tablets: top bar with a drawer */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#ece6dc] bg-white/95 px-5 backdrop-blur lg:hidden">
        <Link href="/admin">
          <Image src="/icons/logo-dark.svg" alt="Jumeirah American Clinic dashboard" width={140} height={30} className="h-auto w-[140px]" />
        </Link>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger className="grid size-10 place-items-center rounded-full border border-[#e2d9ce] bg-white" aria-label="Open menu">
            <Menu aria-hidden="true" className="size-5" />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40 data-[state=open]:animate-[fade-in_200ms] data-[state=closed]:animate-[fade-out_150ms]" />
            <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-[min(20rem,85vw)] bg-white shadow-2xl focus:outline-none">
              <Dialog.Title className="sr-only">Dashboard menu</Dialog.Title>
              <Dialog.Close className="absolute right-4 top-5 grid size-9 place-items-center rounded-full hover:bg-cream" aria-label="Close menu">
                <X aria-hidden="true" className="size-5" />
              </Dialog.Close>
              <Panel user={user} links={links} onNavigate={() => setOpen(false)} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </header>

      {/* Desktop: the column is full height (white to the bottom of long pages); the panel stays in view */}
      <div className="hidden border-r border-[#ece6dc] bg-white lg:block">
        <aside className="sticky top-0 h-dvh">
          <Panel user={user} links={links} />
        </aside>
      </div>
    </>
  );
}
