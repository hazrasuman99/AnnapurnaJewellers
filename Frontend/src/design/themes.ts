/**
 * Every site theme, in the order the admin switcher lists them.
 *
 * Adding a theme:
 *   1. add an entry here,
 *   2. add a [data-experience="<value>"] block in design/themes.css,
 *   3. add the value to the allow-list in Backend/UserService/Program.cs.
 * `npm run check` fails if 2 or 3 is missing.
 *
 * `themeColor` colours the phone's browser bar / installed-app status bar.
 */
export const EXPERIENCE_MODES = [
  { value: "default",  label: "Default (Everyday)",            themeColor: "#ffffff" },
  { value: "festive",  label: "Festive (Diwali / Dhanteras)",  themeColor: "#fffaf0" },
  { value: "dhanteras", label: "Dhanteras (Gold & Coins)",     themeColor: "#7a4a00" },
  { value: "diwali",   label: "Diwali / Kali Pujo (Diyas)",    themeColor: "#5b1a6e" },
  { value: "pujo",     label: "Durga Puja (Red & White)",      themeColor: "#b91c1c" },
  { value: "dussehra", label: "Bijoya Dashami",     themeColor: "#9f1239" },
  { value: "akshaya",  label: "Akshaya Tritiya (Royal Gold)",  themeColor: "#b8860b" },
  { value: "baisakh",  label: "Poila Baisakh (New Year)",      themeColor: "#4d7c0f" },
  { value: "occasion", label: "Occasion (Weddings)",           themeColor: "#e11d48" },
  { value: "newyear",  label: "New Year (1 January)",          themeColor: "#111827" },
] as const;

export type ExperienceMode = (typeof EXPERIENCE_MODES)[number]["value"];

export const DEFAULT_EXPERIENCE: ExperienceMode = "default";

export function isExperienceMode(value: unknown): value is ExperienceMode {
  return EXPERIENCE_MODES.some((m) => m.value === value);
}

export function experienceLabel(mode: string): string {
  return EXPERIENCE_MODES.find((m) => m.value === mode)?.label ?? mode;
}
