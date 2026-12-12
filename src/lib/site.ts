export const SITE = {
  name: "SIDEREAL",
  tagline: "宇宙と観測の雑誌",
  description: "昼の月や火星の夕焼け、星がまたたく理由を、観測写真や映像、動かせる図で紹介する宇宙と天文の雑誌。",
  editor: "SIDEREAL編集部",
  lang: "ja",
  locale: "ja_JP",
} as const;

/** Astro.site があるときだけ絶対URLを返す。未設定なら undefined。 */
export function sitePath(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return path.startsWith(base + '/') ? path : base + path;
}

export function absoluteUrl(path: string, site: URL | undefined): string | undefined {
  return site ? new URL(sitePath(path), site).href : undefined;
}

const dateFmt = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "long",
  day: "numeric",
});

export function formatDate(d: Date): string {
  return dateFmt.format(d);
}

/** <time datetime> 用。日本時間の YYYY-MM-DD */
export function isoDay(d: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(d);
}
