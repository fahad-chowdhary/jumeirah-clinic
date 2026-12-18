"use client";

import { createContext, use } from "react";
import type { SearchItem } from "@/data/content";
import type { Locale } from "./config";
import type { ClientMessages } from "./messages";

type I18n = { locale: Locale; t: ClientMessages; searchIndex: SearchItem[] };

const I18nContext = createContext<I18n | null>(null);

/** Gives client components the current language and their part of the dictionary. */
export function I18nProvider({ value, children }: { value: I18n; children: React.ReactNode }) {
  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n(): I18n {
  const value = use(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}
