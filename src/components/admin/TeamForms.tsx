"use client";

import { ChevronDown, LoaderCircle, Send, UserPlus } from "lucide-react";
import { useActionState } from "react";
import { inviteAction, teamAction } from "@/app/admin/actions";
import { USERNAME_HINT } from "@/lib/username";
import type { TeamMember } from "@/server/services/team";
import { FormMessage } from "./ui";

const label = "mb-1.5 block text-sm font-medium";

export function InviteForm() {
  const [state, formAction, pending] = useActionState(inviteAction, null);
  return (
    <form action={formAction} className="space-y-4 p-6 pt-4" noValidate>
      <div>
        <label htmlFor="invite-name" className={label}>
          Name
        </label>
        <input id="invite-name" name="name" autoComplete="off" required defaultValue={state?.name} key={`n-${state?.name ?? ""}`} className="field field-sm" />
      </div>
      <div>
        <label htmlFor="invite-email" className={label}>
          Email
        </label>
        <input id="invite-email" name="email" type="email" autoComplete="off" required defaultValue={state?.email} key={`e-${state?.email ?? ""}`} className="field field-sm" />
      </div>
      <div>
        <label htmlFor="invite-username" className={label}>
          Username <span className="font-normal text-black/50">(optional)</span>
        </label>
        <input
          id="invite-username"
          name="username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby="invite-username-hint"
          defaultValue={state?.username}
          key={`u-${state?.username ?? ""}`}
          className="field field-sm"
        />
        <p id="invite-username-hint" className="mt-1 text-xs text-black/50">
          {USERNAME_HINT} They can sign in with it or with their email.
        </p>
      </div>
      <div>
        <label htmlFor="invite-role" className={label}>
          Role
        </label>
        <select id="invite-role" name="role" defaultValue={state?.role ?? "staff"} key={`r-${state?.role ?? ""}`} className="field field-sm">
          <option value="staff">Staff</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="btn btn-sand btn-sm w-full">
        {pending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <UserPlus aria-hidden="true" className="size-4" />}
        {pending ? "Sending invite…" : "Send invite"}
      </button>
    </form>
  );
}

/**
 * The "Manage" panel under each member. Your own row only offers the username: you can't change
 * your own role or deactivate yourself. Every change is checked again on the server.
 */
export function ManageMember({ member }: { member: TeamMember }) {
  const [state, formAction, pending] = useActionState(teamAction, null);
  const idPrefix = `m-${member.id}`;

  return (
    <details className="group mt-3 sm:ml-14">
      <summary className="inline-flex list-none items-center gap-1 rounded-full py-1 text-sm font-medium text-sand-deep hover:text-sand-deeper [&::-webkit-details-marker]:hidden">
        Manage
        <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180" />
      </summary>

      <div className="mt-3 space-y-4 rounded-2xl bg-ivory p-4">
        <form action={formAction} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={member.id} />
          <div className="min-w-48 flex-1">
            <label htmlFor={`${idPrefix}-username`} className={label}>
              Username
            </label>
            <input
              id={`${idPrefix}-username`}
              name="username"
              defaultValue={member.username ?? ""}
              key={member.username ?? ""}
              placeholder="No username"
              autoCapitalize="none"
              spellCheck={false}
              className="field field-sm bg-white"
            />
          </div>
          <button type="submit" name="intent" value="username" disabled={pending} className="btn btn-outline btn-sm">
            Save username
          </button>
        </form>

        {!member.isYou && (
          <>
            {member.status !== "deactivated" && (
              <form action={formAction} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={member.id} />
                <div className="min-w-48 flex-1">
                  <label htmlFor={`${idPrefix}-role`} className={label}>
                    Role
                  </label>
                  <select id={`${idPrefix}-role`} name="role" defaultValue={member.role} key={member.role} className="field field-sm bg-white">
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <button type="submit" name="intent" value="role" disabled={pending} className="btn btn-outline btn-sm">
                  Save role
                </button>
              </form>
            )}
            <form action={formAction} className="flex flex-wrap gap-2 border-t border-[#ece6dc] pt-4">
              <input type="hidden" name="id" value={member.id} />
              {member.status === "invited" && (
                <button type="submit" name="intent" value="resend" disabled={pending} className="btn btn-outline btn-sm">
                  <Send aria-hidden="true" className="size-4" /> Resend invite
                </button>
              )}
              {member.status === "deactivated" ? (
                <button type="submit" name="intent" value="reactivate" disabled={pending} className="btn btn-outline btn-sm">
                  Reactivate
                </button>
              ) : (
                <button type="submit" name="intent" value="deactivate" disabled={pending} className="btn btn-danger btn-sm">
                  Deactivate
                </button>
              )}
            </form>
          </>
        )}
        {pending && <LoaderCircle aria-label="Saving" className="size-4 animate-spin text-black/50" />}
        <FormMessage state={state} />
      </div>
    </details>
  );
}
