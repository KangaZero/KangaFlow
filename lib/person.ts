// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { getLocalTimeZone } from "@/lib/timezone"

// Single source of truth for personal / about structure: which jobs, studies,
// links and tech exist, plus proper nouns. Translatable prose (intro, pitches,
// achievements, study details) lives in lib/i18n under `about.profile`, keyed by
// each entry's `id` — a missing key fails typecheck at the call site.
export const person = {
  avatar: "/images/avatar.png",
  email: "samuelyongw@gmail.com",
  firstName: "Samuel Wai Weng",
  githubUsername: "KangaZero",
  lastName: "Yong",

  // IANA time zone (falls back to Asia/Tokyo); used for the weather forecast.
  location: getLocalTimeZone(),
  // [latitude, longitude] for Tokyo.
  locationCoordinates: [35.660504, 139.724981],
  name: "Samuel Wai Weng Yong",

  // Portfolio projects. `description` is English on purpose: only the WebMCP
  // profile tool (agent-facing) reads it; the visible cards use
  // about.projects.cards.*. `kind` maps to an icon + i18n link label; project
  // names are proper nouns and stay literal.
  projects: [
    {
      description:
        "Vim motions for your mouse on macOS — a menu-bar daemon that drives the cursor, clicks, scrolls, and gestures straight from hjkl. Modal, count-aware, mark- and register-backed.",
      links: [
        { href: "https://kangazero.github.io/neomouse/", kind: "website" },
        { href: "https://github.com/KangaZero/neomouse", kind: "repo" },
      ],
      name: "neomouse",
    },
    {
      description:
        "A satirical jab at per-token AI billing: flaunt how much AI you burn through and “donate” ever more to the top 0.01%.",
      links: [
        {
          href: "https://kangazero.github.io/tokenmaxxingman/",
          kind: "website",
        },
        { href: "https://github.com/KangaZero/tokenmaxxingman", kind: "repo" },
      ],
      name: "tokenmaxxing",
    },
  ],

  role: "Frontend Lead",
  // Hero easter egg: hovering/clicking the first word of `role` decrypts it
  // into this, upside down.
  roleFlip: "Backend",

  // Romaji + furigana (+ optional kanji) per name part. The About header fades
  // the furigana in on the Japanese locale and out on English.
  rubyName: [
    { furigana: "サムエル", kanji: "", romaji: "Samuel" },
    { furigana: "ワイ", kanji: "偉", romaji: "Wai" },
    { furigana: "ウエング", kanji: "栄", romaji: "Weng" },
    { furigana: "ヨング", kanji: "楊", romaji: "Yong" },
  ],

  // External links surfaced as buttons in the About header + footer. `icon` is a
  // slug the components map to a react-icons component.
  socials: [
    { href: "https://github.com/KangaZero", icon: "github", name: "GitHub" },
    {
      href: "https://www.linkedin.com/in/samuel-wai-weng-yong-4a6874194/",
      icon: "linkedin",
      name: "LinkedIn",
    },
    { href: "mailto:samuelyongw@gmail.com", icon: "email", name: "Email" },
  ],

  // Education; copy in about.profile.studies.<id>.
  studies: [{ id: "usyd" }],

  // Tech surfaced as brand logos. `icon` is a Simple Icons slug (react-icons/si);
  // `category` drives the styling accent.
  technologies: [
    { category: "professional", icon: "typescript", name: "TypeScript" },
    { category: "professional", icon: "javascript", name: "JavaScript" },
    { category: "professional", icon: "react", name: "React" },
    { category: "professional", icon: "git", name: "Git" },
    { category: "professional", icon: "bash", name: "Bash" },
    { category: "hobby", icon: "vue", name: "Vue" },
    { category: "hobby", icon: "swift", name: "Swift" },
    { category: "hobby", icon: "lua", name: "Lua" },
    { category: "hobby", icon: "nix", name: "Nix" },
    { category: "hobby", icon: "rust", name: "Rust" },
    { category: "hobby", icon: "python", name: "Python" },
    // { category: "professional", icon: "vim", name: "Vim" },
  ],

  // Work section (rendered as a quest log in components/about/quest-log.tsx).
  // `id` keys both the employer mark and the copy (about.profile.work.<id>:
  // pitch + achievements). `kind` picks the MAIN / SIDE QUEST tag, `current`
  // the blinking IN PROGRESS (vs a CLEAR! stamp). Titles stay English: see
  // components/decrypt-role.tsx, which splits `role` on spaces.
  work: {
    experiences: [
      {
        company: "Accenture",
        current: true,
        id: "accenture",
        kind: "main",
        role: "Frontend Lead",
        timeframe: "2023 - Present",
      },
      {
        company: "Timewitch",
        current: false,
        id: "timewitch",
        kind: "side",
        role: "Fullstack intern",
        timeframe: "2023",
      },
    ],
  },
  workplace: "Accenture",
} as const
