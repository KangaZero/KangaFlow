// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Repo guard for the orb cursor: every cursor in the source goes through a
// --cursor-* token, every token used exists, and globals.css defines exactly
// the keywords lib/cursor draws. A bare `cursor: pointer` would silently show
// the system hand while the rest of the site shows the orb.
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import { CURSOR_KEYWORDS } from "@/lib/cursor"

const SOURCE_DIRS = ["app", "components", "lib", "providers"]
const KEYWORDS: ReadonlySet<string> = new Set(CURSOR_KEYWORDS)
// Values that are not a cursor to draw: they defer to another rule or hide it.
const PASS_THROUGH = new Set(["inherit", "initial", "none", "revert", "unset"])

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        /\.(css|ts|tsx)$/.test(entry.name) &&
        !entry.name.includes(".test.")
    )
    .map((entry) => join(entry.parentPath, entry.name))
}

const FILES = SOURCE_DIRS.flatMap(sourceFiles).map((path) => ({
  path,
  text: readFileSync(path, "utf8"),
}))

type SourceFile = (typeof FILES)[number]

/** `path:line  text` for every match, so a failure names the spot. */
function findings(
  files: readonly SourceFile[],
  pattern: RegExp,
  keep: (match: RegExpExecArray) => boolean
): string[] {
  return files.flatMap(({ path, text }) =>
    [...text.matchAll(pattern)]
      .filter(keep)
      .map(
        (match) =>
          `${path}:${text.slice(0, match.index).split("\n").length}  ${match[0].trim()}`
      )
  )
}

describe("cursor tokens", () => {
  it("leaves no bare keyword in a CSS cursor declaration", () => {
    // Comments blanked to spaces (line numbers kept): prose mentions cursors.
    const stylesheets = FILES.filter(({ path }) => path.endsWith(".css")).map(
      (file) => ({
        ...file,
        text: file.text.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
          comment.replace(/[^\n]/g, " ")
        ),
      })
    )
    const declaration = /(?<![\w-])cursor\s*:\s*([^;}{]+)/g
    const bad = findings(stylesheets, declaration, (match) => {
      const value = (match[1] ?? "").trim()
      return !(
        /^var\(--cursor-[a-z-]+\)$/.test(value) || PASS_THROUGH.has(value)
      )
    })
    expect(bad).toEqual([])
  })

  it("leaves no Tailwind keyword cursor utility or inline style", () => {
    const utility = /(?<![\w-])cursor-([a-z][a-z-]*)(?![\w(-])/g
    const inline = /(?<![\w-])cursor\s*:\s*["'`]([a-z-]+)["'`]/g
    const isKeyword = (match: RegExpExecArray) => KEYWORDS.has(match[1] ?? "")
    expect(findings(FILES, utility, isKeyword)).toEqual([])
    expect(findings(FILES, inline, isKeyword)).toEqual([])
  })

  it("only references tokens that exist", () => {
    const reference = /var\(--cursor-([a-z-]+)\)|cursor-\(--cursor-([a-z-]+)\)/g
    expect(
      findings(
        FILES,
        reference,
        (match) => !KEYWORDS.has(match[1] ?? match[2] ?? "")
      )
    ).toEqual([])
  })

  it("defines each keyword in globals.css as its own system cursor", () => {
    const globals = readFileSync("app/globals.css", "utf8")
    const defined = [
      ...globals.matchAll(/^\s*--cursor-([a-z-]+):\s*([a-z-]+);/gm),
    ]
    expect(defined.map((match) => match[1])).toEqual([...CURSOR_KEYWORDS])
    for (const match of defined) expect(match[2]).toBe(match[1])
  })
})
