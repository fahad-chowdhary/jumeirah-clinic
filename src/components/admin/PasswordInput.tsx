"use client";

import { Eye, EyeOff } from "lucide-react";
import { type InputHTMLAttributes, useState } from "react";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { id: string };

/**
 * Password field with a show/hide button (the eye), so people can check what they typed.
 * The button says what it will do ("Show password" / "Hide password") and aria-pressed tells
 * screen readers whether the password is visible. It is a plain button, so it never submits the form.
 */
export function PasswordInput({ id, className = "", ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        // Stop browsers offering to autocorrect or capitalise a password shown as text.
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`field pe-12 ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-controls={id}
        aria-pressed={visible}
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 end-0 grid w-12 cursor-pointer place-items-center rounded-full text-black/55 transition-colors hover:text-black focus-visible:text-black"
      >
        {visible ? <EyeOff aria-hidden="true" className="size-[18px]" /> : <Eye aria-hidden="true" className="size-[18px]" />}
      </button>
    </div>
  );
}
