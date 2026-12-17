"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import "@/components/widgets/widgets.css"

import {
  ArrowLeft,
  ArrowRight,
  Globe,
  Plus,
  RotateCw,
  Star,
  X,
} from "lucide-react"
import { useEffect, useId, useMemo, useRef, useState } from "react"
import { WidgetTooltip } from "@/components/widgets/widget-tooltip"
import { useVimInput } from "@/lib/hooks/use-vim-input"
import { getWindowContent, setWindowContent } from "@/lib/niri-window-cache"
import { isString, safeLocalStorage } from "@/lib/safe-storage"
import { playSfx } from "@/lib/sfx/play"
import { cn } from "@/lib/utils"
import { useGlobalStates } from "@/providers/global-state-provider"
import { useLocale } from "@/providers/locale-provider"

// Bookmarks persist across sessions (localStorage).
const STORAGE_KEY = "kangaflow:niri-bookmarks"

function loadBookmarks(): string[] {
  return safeLocalStorage.getJson(STORAGE_KEY, [], (parsed) =>
    Array.isArray(parsed) ? parsed.filter(isString) : null
  )
}

// Short label for a bookmark/tab chip.
function hostOf(raw: string): string {
  try {
    return new URL(raw).hostname
  } catch {
    return raw
  }
}

// A real (sandboxed) browser tab. Loads pages in an <iframe sandbox> — the
// portfolio's live site frames fine; note many external sites send
// X-Frame-Options and refuse to load. Cross-origin frames hide their own
// history, so back/forward track OUR navigations here (per tab) and reload
// remounts the frame (nonce bump). In-page link clicks inside the frame
// aren't tracked.

const FALLBACK_URL = "https://kangazero.github.io/KangaFlow/"

// Same-origin home of the CURRENT instance (dev localhost or the live Pages
// deploy), derived from the environment page's own URL minus the trailing
// /environment. Same-origin frames cleanly (no X-Frame-Options gamble).
function currentHome(): string {
  if (typeof window === "undefined") return FALLBACK_URL
  const { origin, pathname } = window.location
  return `${origin}${pathname.replace(/\/environment\/?$/, "")}`
}

// Bare input → a loadable URL: keep http(s) as-is, otherwise assume https.
function normalizeUrl(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed === "") return currentHome()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

// One browser tab: its own history stack + cursor (so back/forward are
// per-tab), plus a nonce that remounts just this tab's iframe on reload.
type Tab = {
  id: string
  history: string[]
  index: number
  nonce: number
}

function makeTab(url: string): Tab {
  return { history: [url], id: crypto.randomUUID(), index: 0, nonce: 0 }
}

// One address-combobox row. `kind` picks the icon: only bookmarks get the star.
type AddressOption = {
  key: string
  kind: "go" | "suggestion" | "bookmark"
  label: string
  sublabel: string
  url: string
}

const TOOLBAR_BUTTON =
  "rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-40"

export function BrowserWindow({
  windowId,
}: {
  // When rendered as a niri window, tabs/address persist per window id and
  // restore on mount. Absent → no persistence.
  windowId?: string
}): React.JSX.Element {
  const { translate } = useLocale()
  const { vimMode } = useGlobalStates()
  // Restore this window's last tabs + address from the per-window content cache.
  const savedContent = windowId ? getWindowContent(windowId) : null
  const saved = savedContent?.app === "browser" ? savedContent.state : null
  const initialTab = useMemo(() => makeTab(currentHome()), [])
  const [tabs, setTabs] = useState<Tab[]>(() =>
    saved && saved.tabs.length > 0 ? saved.tabs : [initialTab]
  )
  const [activeId, setActiveId] = useState<string>(() => {
    if (!saved) return initialTab.id
    return saved.tabs.some((t) => t.id === saved.activeId)
      ? saved.activeId
      : (saved.tabs[0]?.id ?? initialTab.id)
  })
  const [address, setAddress] = useState(() => saved?.address ?? currentHome())
  const [bookmarks, setBookmarks] = useState<string[]>(loadBookmarks)

  // Combobox (address suggestions) state.
  const [comboOpen, setComboOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  useVimInput(inputRef, { enabled: vimMode })
  const listboxId = useId()

  const activeTab = tabs.find((t) => t.id === activeId) ?? tabs[0]
  const url = activeTab
    ? (activeTab.history[activeTab.index] ?? FALLBACK_URL)
    : FALLBACK_URL
  const canBack = activeTab ? activeTab.index > 0 : false
  const canForward = activeTab
    ? activeTab.index < activeTab.history.length - 1
    : false
  const isBookmarked = bookmarks.includes(url)

  // Frame-friendly starting points (sites that don't send X-Frame-Options).
  const suggestions = useMemo(
    () => [
      { label: translate("environment.apps.about.name"), url: currentHome() },
      { label: "Wikipedia", url: "https://en.wikipedia.org" },
      { label: "example.com", url: "https://example.com" },
      {
        label: translate("environment.browser.firstWebsite"),
        url: "https://info.cern.ch/hypertext/WWW/TheProject.html",
      },
    ],
    [translate]
  )

  // Persist favourites whenever they change.
  useEffect(() => {
    safeLocalStorage.setJson(STORAGE_KEY, bookmarks)
  }, [bookmarks])

  // Mirror this window's tabs/address into the per-window content cache so they
  // survive workspace switches / unmounts. Cheap Map write, no re-renders.
  useEffect(() => {
    if (!windowId) return
    setWindowContent(windowId, {
      app: "browser",
      state: { activeId, address, tabs },
    })
  }, [tabs, activeId, address, windowId])

  const updateActive = (fn: (t: Tab) => Tab): void =>
    setTabs((ts) => ts.map((t) => (t.id === activeId ? fn(t) : t)))

  const navigate = (to: string): void => {
    const next = normalizeUrl(to)
    playSfx("page-turn", { step: 1 })
    updateActive((t) => ({
      ...t,
      history: [...t.history.slice(0, t.index + 1), next],
      index: t.index + 1,
    }))
    setAddress(next)
    setComboOpen(false)
  }

  const step = (delta: number): void => {
    if (!activeTab) return
    const target = activeTab.index + delta
    const entry = activeTab.history[target]
    if (entry === undefined) return
    playSfx("page-turn", { step: delta })
    updateActive((t) => ({ ...t, index: target }))
    setAddress(entry)
  }

  const reload = (): void => {
    playSfx("page-turn", { step: 1 })
    updateActive((t) => ({ ...t, nonce: t.nonce + 1 }))
  }

  const newTab = (): void => {
    const tab = makeTab(currentHome())
    playSfx("tab-open")
    setTabs((ts) => [...ts, tab])
    setActiveId(tab.id)
    setAddress(currentHome())
  }

  const switchTab = (id: string): void => {
    setActiveId(id)
    const tab = tabs.find((t) => t.id === id)
    if (tab) setAddress(tab.history[tab.index] ?? currentHome())
    setComboOpen(false)
  }

  const closeTab = (id: string): void => {
    if (tabs.length <= 1) return
    playSfx("tab-close")
    const idx = tabs.findIndex((t) => t.id === id)
    const next = tabs.filter((t) => t.id !== id)
    setTabs(next)
    if (id === activeId) {
      const neighbour = next[Math.min(idx, next.length - 1)]
      if (neighbour) {
        setActiveId(neighbour.id)
        setAddress(neighbour.history[neighbour.index] ?? currentHome())
      }
    }
  }

  const toggleBookmark = (): void => {
    playSfx(bookmarks.includes(url) ? "toggle-off" : "bookmark")
    setBookmarks((bm) =>
      bm.includes(url) ? bm.filter((u) => u !== url) : [...bm, url]
    )
  }

  // Combobox options: a "go to typed" row (when the address was edited), then
  // suggestions + bookmarks, filtered by the typed text.
  const typing = address.trim() !== url
  const needle = address.trim().toLowerCase()
  const match = (label: string, target: string): boolean =>
    !typing ||
    needle === "" ||
    label.toLowerCase().includes(needle) ||
    target.toLowerCase().includes(needle)

  const options: AddressOption[] = [
    ...(typing && address.trim() !== ""
      ? [
          {
            key: "go",
            kind: "go",
            label: address.trim(),
            sublabel: translate("environment.browser.address"),
            url: address,
          } satisfies AddressOption,
        ]
      : []),
    ...suggestions
      .filter((s) => match(s.label, s.url))
      .map(
        (s) =>
          ({
            key: `s:${s.url}`,
            kind: "suggestion",
            label: s.label,
            sublabel: translate("environment.browser.suggestions"),
            url: s.url,
          }) satisfies AddressOption
      ),
    ...bookmarks
      .filter((b) => match(hostOf(b), b))
      .map(
        (b) =>
          ({
            key: `b:${b}`,
            kind: "bookmark",
            label: hostOf(b),
            sublabel: translate("environment.browser.bookmarks"),
            url: b,
          }) satisfies AddressOption
      ),
  ]
  const boundedHighlight = Math.min(highlight, Math.max(0, options.length - 1))

  const openCombo = (): void => {
    setComboOpen(true)
    setHighlight(0)
  }

  return (
    <div className="env-app bg-background text-foreground @container flex h-full w-full flex-col">
      {/* Tab strip */}
      <div
        className="border-border bg-card flex items-center gap-1 overflow-x-auto border-b px-2 py-1"
        data-env-part="strip"
      >
        {tabs.map((t) => {
          const tabUrl = t.history[t.index] ?? FALLBACK_URL
          const active = t.id === activeId
          return (
            <div
              className={cn(
                "group flex shrink-0 items-center gap-1 rounded-md py-1 pr-1 pl-2 text-xs transition-colors",
                active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50"
              )}
              data-active={active}
              data-env-part="tab"
              key={t.id}
            >
              <button
                aria-current={active}
                className="flex items-center gap-1.5"
                data-env-part="tab-label"
                onClick={() => switchTab(t.id)}
                type="button"
              >
                <Globe aria-hidden className="size-3" />
                <span className="max-w-28 truncate">{hostOf(tabUrl)}</span>
              </button>
              {tabs.length > 1 ? (
                <button
                  aria-label={translate("environment.browser.closeTab")}
                  className={cn(
                    "hover:bg-background/60 rounded p-0.5 transition-opacity",
                    active
                      ? "opacity-100"
                      : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                  )}
                  data-env-part="tab-label"
                  onClick={() => closeTab(t.id)}
                  type="button"
                >
                  <X aria-hidden className="size-3" />
                </button>
              ) : null}
            </div>
          )
        })}
        <button
          aria-label={translate("environment.browser.newTab")}
          className={cn(TOOLBAR_BUTTON, "shrink-0")}
          data-env-part="key"
          onClick={newTab}
          type="button"
        >
          <Plus aria-hidden className="size-4" />
        </button>
      </div>

      {/* Toolbar */}
      <div className="border-border bg-card text-card-foreground flex items-center gap-2 border-b px-3 py-2">
        <div className="flex items-center gap-1">
          <button
            aria-label={translate("environment.browser.back")}
            className={TOOLBAR_BUTTON}
            data-env-part="key"
            disabled={!canBack}
            onClick={() => step(-1)}
            type="button"
          >
            <ArrowLeft aria-hidden className="size-4" />
          </button>
          <button
            aria-label={translate("environment.browser.forward")}
            className={TOOLBAR_BUTTON}
            data-env-part="key"
            disabled={!canForward}
            onClick={() => step(1)}
            type="button"
          >
            <ArrowRight aria-hidden className="size-4" />
          </button>
          <button
            aria-label={translate("environment.browser.reload")}
            className={TOOLBAR_BUTTON}
            data-env-part="key"
            onClick={reload}
            type="button"
          >
            <RotateCw aria-hidden className="size-4" />
          </button>
        </div>

        {/* Address combobox */}
        <div className="relative min-w-0 flex-1">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const chosen = options[boundedHighlight]
              navigate(comboOpen && chosen ? chosen.url : address)
            }}
          >
            <input
              aria-activedescendant={
                comboOpen && options[boundedHighlight]
                  ? `${listboxId}-${boundedHighlight}`
                  : undefined
              }
              aria-autocomplete="list"
              aria-controls={listboxId}
              aria-expanded={comboOpen}
              aria-label={translate("environment.browser.address")}
              className="border-border bg-muted text-foreground focus-visible:ring-ring w-full truncate rounded-full border px-3 py-1.5 text-sm outline-none focus-visible:ring-2"
              data-env-part="field"
              onBlur={() => setComboOpen(false)}
              onChange={(event) => {
                setAddress(event.target.value)
                openCombo()
              }}
              onFocus={(event) => {
                event.target.select()
                openCombo()
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault()
                  setComboOpen(true)
                  setHighlight((h) => Math.min(h + 1, options.length - 1))
                } else if (event.key === "ArrowUp") {
                  event.preventDefault()
                  setHighlight((h) => Math.max(h - 1, 0))
                } else if (event.key === "Escape") {
                  setComboOpen(false)
                }
              }}
              ref={inputRef}
              role="combobox"
              spellCheck={false}
              value={address}
            />
          </form>

          {comboOpen && options.length > 0 ? (
            <div
              className="border-border bg-popover text-popover-foreground absolute top-full right-0 left-0 z-10 mt-1 max-h-72 overflow-y-auto rounded-xl border p-1 shadow-lg"
              data-env-surface="popover"
              id={listboxId}
              role="listbox"
            >
              {options.map((option, i) => (
                <div
                  aria-selected={i === boundedHighlight}
                  className={cn(
                    "flex cursor-(--cursor-pointer) items-center gap-2 rounded-lg px-2 py-1.5 text-sm",
                    i === boundedHighlight && "bg-accent text-accent-foreground"
                  )}
                  data-env-part="result"
                  data-selected={i === boundedHighlight}
                  id={`${listboxId}-${i}`}
                  key={option.key}
                  onMouseDown={(event) => {
                    // Navigate before the input blurs (which would close this).
                    event.preventDefault()
                    navigate(option.url)
                  }}
                  onMouseEnter={() => setHighlight(i)}
                  role="option"
                  tabIndex={-1}
                >
                  {option.kind === "bookmark" ? (
                    <Star
                      aria-hidden
                      className="size-3.5 shrink-0 text-(--qa-gold-ink)"
                    />
                  ) : (
                    <Globe aria-hidden className="size-3.5 shrink-0" />
                  )}
                  <span className="truncate">{option.label}</span>
                  {/* Visually hidden in narrow windows (the icon tells the
                      rows apart), still part of the option's accessible name. */}
                  <span
                    className="text-muted-foreground ml-auto shrink-0 text-xs @max-[600px]:sr-only"
                    data-env-part="group"
                  >
                    {option.sublabel}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <button
          aria-label={translate("environment.browser.bookmark")}
          aria-pressed={isBookmarked}
          className={cn(
            TOOLBAR_BUTTON,
            isBookmarked ? "text-(--qa-gold-ink)" : "hover:text-(--qa-gold-ink)"
          )}
          data-env-part="key"
          onClick={toggleBookmark}
          type="button"
        >
          <Star
            aria-hidden
            className={cn("size-4", isBookmarked && "fill-current")}
          />
        </button>
      </div>

      {bookmarks.length > 0 ? (
        <div className="border-border bg-card flex items-center gap-1 overflow-x-auto border-b px-3 py-1.5">
          {bookmarks.map((bm) => (
            // The chip shows only the host; the tooltip carries the full URL.
            <WidgetTooltip key={bm} label={bm} side="bottom">
              <button
                className="text-muted-foreground hover:bg-accent hover:text-accent-foreground flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors"
                data-env-part="chip"
                onClick={() => navigate(bm)}
                type="button"
              >
                <Star
                  aria-hidden
                  className="size-3 fill-current text-(--qa-gold-ink)"
                />
                <span className="max-w-32 truncate">{hostOf(bm)}</span>
              </button>
            </WidgetTooltip>
          ))}
        </div>
      ) : null}

      {/* One iframe per tab; inactive tabs stay mounted (hidden) so their page
          state survives a tab switch. */}
      <div className="bg-background relative min-h-0 w-full flex-1">
        {tabs.map((t) => (
          <iframe
            className={cn(
              "bg-background absolute inset-0 h-full w-full border-0",
              t.id !== activeId && "hidden"
            )}
            key={`${t.id}-${t.nonce}`}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            src={t.history[t.index] ?? FALLBACK_URL}
            title={translate("environment.apps.browser.name")}
          />
        ))}
      </div>
    </div>
  )
}
