"use client";

import { ArticleIcon, BriefcaseIcon, IdentificationCardIcon } from "@phosphor-icons/react";
import { useRef, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { DEFAULT_TAB, TAB_STORAGE_KEY, TABS, type TabId } from "@/lib/tabs";

const TAB_CHANGE_EVENT = "tabchange";
const tabIcons = {
  works: BriefcaseIcon,
  cv: IdentificationCardIcon,
  articles: ArticleIcon,
};

function isTabId(value: string | undefined): value is TabId {
  return TABS.some((tab) => tab.id === value);
}

// <html data-tab> が正。初期値は layout.tsx のスクリプトが描画前に設定する
function readTab(): TabId {
  const value = document.documentElement.dataset.tab;
  return isTabId(value) ? value : DEFAULT_TAB;
}

function subscribe(onChange: () => void) {
  window.addEventListener(TAB_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(TAB_CHANGE_EVENT, onChange);
}

function selectTab(id: TabId) {
  document.documentElement.dataset.tab = id;
  try {
    localStorage.setItem(TAB_STORAGE_KEY, id);
  } catch {}
  const url = new URL(window.location.href);
  url.searchParams.set("tab", id);
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(TAB_CHANGE_EVENT));
}

export default function ResumeTabs({ panels }: { panels: Record<TabId, ReactNode> }) {
  const current = useSyncExternalStore<TabId>(subscribe, readTab, () => DEFAULT_TAB);
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

  // WAI-ARIA Tabs パターン: フォーカス中のタブから ←/→ で隣、Home/End で端のタブへ移動して選択する
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = TABS.findIndex((tab) => tab.id === event.currentTarget.dataset.tabId);
    const next = {
      ArrowRight: (index + 1) % TABS.length,
      ArrowLeft: (index - 1 + TABS.length) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const id = TABS[next].id;
    selectTab(id);
    tabRefs.current[id]?.focus();
  };

  return (
    <>
      <div role="tablist" aria-label="プロフィールの内容" className="mt-6 mb-3 flex border-b border-divider">
        {TABS.map(({ id, label }) => {
          const selected = id === current;
          const Icon = tabIcons[id];
          return (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[id] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${id}`}
              data-tab-id={id}
              aria-selected={selected}
              aria-controls={`panel-${id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(id)}
              onKeyDown={handleKeyDown}
              className="resume-tab -mb-px inline-flex min-h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-t-lg border-b-2 px-2 text-sm leading-tight font-semibold motion-safe:transition-colors sm:min-w-28 sm:flex-none sm:px-4 sm:text-base"
            >
              <Icon size={18} aria-hidden className="shrink-0" />
              {label}
            </button>
          );
        })}
      </div>
      {TABS.map(({ id }) => (
        <div
          key={id}
          role="tabpanel"
          id={`panel-${id}`}
          data-tab-id={id}
          aria-labelledby={`tab-${id}`}
          tabIndex={0}
          className="resume-tabpanel"
        >
          {panels[id]}
        </div>
      ))}
    </>
  );
}
