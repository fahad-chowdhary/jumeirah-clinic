"use client";

import { Search, X } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import type { SearchItem } from "@/data/content";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";

/**
 * Lower case, no accents, and for Arabic no short-vowel marks and one form of the letters people
 * type in different ways (أ إ آ → ا, ة → ه, ى → ي), so "صحة" also finds "صحه".
 */
const normalise = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[’']/g, "");

function searchSite(query: string, index: SearchItem[]): SearchItem[] {
  const words = normalise(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return index.map((item) => {
    const label = normalise(item.label);
    const haystack = `${label} ${normalise(item.group)} ${normalise(item.keywords ?? "")}`;
    if (!words.every((w) => haystack.includes(w))) return null;
    // Rank label matches above keyword-only matches.
    const score = words.reduce((s, w) => s + (label.startsWith(w) ? 3 : label.includes(w) ? 2 : 1), 0);
    return { item, score };
  })
    .filter((r): r is { item: SearchItem; score: number } => r !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((r) => r.item);
}

type SearchBoxProps = {
  /** Called after a result is chosen, e.g. to close the menu panel. */
  onNavigate?: () => void;
  className?: string;
  inputClassName?: string;
};

/** Accessible combobox that searches services, specialists, articles and locations on the page. */
export function SearchBox({ onNavigate, className = "", inputClassName = "" }: SearchBoxProps) {
  const { locale, t, searchIndex } = useI18n();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const optionId = (i: number) => `${listId}-opt-${i}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => searchSite(query, searchIndex), [query, searchIndex]);
  const showList = open && query.trim().length > 0;

  function go(item: SearchItem) {
    setOpen(false);
    setQuery("");
    setActive(-1);
    onNavigate?.();
    if (item.href.startsWith("#")) {
      const target = document.querySelector(item.href);
      target?.scrollIntoView({ block: "start" });
      history.replaceState(null, "", item.href);
    } else {
      window.open(item.href, "_blank", "noopener");
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (results.length ? (i + 1) % results.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (results.length ? (i <= 0 ? results.length - 1 : i - 1) : -1));
    } else if (e.key === "Enter") {
      const pick = results[active] ?? results[0];
      if (pick) {
        e.preventDefault();
        go(pick);
      }
    } else if (e.key === "Escape") {
      if (query) setQuery("");
      setOpen(false);
    }
  }

  return (
    <div className={`relative ${className}`}>
      <div role="search" className="flex h-full items-center">
        <Search aria-hidden="true" className="pointer-events-none absolute start-3 size-4 text-black/50" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label={t.search.label}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          placeholder={t.search.placeholder}
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          className={`h-full w-full min-w-0 bg-transparent ps-9 pe-9 font-body text-base text-black placeholder:text-black/60 focus:outline-none [&::-webkit-search-cancel-button]:hidden ${inputClassName}`}
        />
        {query && (
          <button
            type="button"
            aria-label={t.search.clear}
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="absolute end-1.5 grid size-8 place-items-center rounded-full text-black/60 hover:bg-black/5"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>

      <ul
        id={listId}
        role="listbox"
        aria-label={t.search.results}
        hidden={!showList}
        className="absolute left-0 right-0 top-[calc(100%+10px)] z-50 min-w-[18rem] overflow-hidden rounded-2xl border border-black/5 bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.35)]"
      >
        {results.length === 0 ? (
          <li role="presentation" className="px-3 py-3 text-sm text-black/60">
            {format(t.search.noResults, { query: query.trim() })}
          </li>
        ) : (
          results.map((item, i) => (
            <li
              key={`${item.group}-${item.label}`}
              id={optionId(i)}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(item)}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-baseline justify-between gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] ${
                i === active ? "bg-cream" : ""
              }`}
            >
              <span className="line-clamp-1 text-black">{item.label}</span>
              <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-sand-deep">{item.group}</span>
            </li>
          ))
        )}
      </ul>
      <p className="sr-only" aria-live="polite">
        {showList ? (results.length === 1 ? t.search.countOne : format(t.search.countMany, { count: results.length }, locale)) : ""}
      </p>
    </div>
  );
}
