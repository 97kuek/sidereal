import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

/** 例 "2026-12-12T09:00:00+09:00"。YAMLで日付型にならないよう引用符で囲む */
const isoWithOffset = z.iso.datetime({ offset: true })
  .transform((s) => new Date(s));

const articles = defineCollection({
  loader: glob({ pattern: "*.{md,mdx}", base: "./src/content/articles" }),
  schema: z.object({
    title: z.string().min(1),
    subtitle: z.string().optional(),
    description: z.string().min(1), // meta・OGP・一覧の要約
    lead: z.string().optional(), // 記事冒頭のリード（省略時は description）
    teaser: z.string().optional(), // 表紙の特集枠の文（省略時は description）
    publishedAt: isoWithOffset,
    updatedAt: isoWithOffset.optional(),
    category: z.string().min(1), // 例「恒星と星形成」「観測」
    kicker: z.string().optional(), // 見出し上の表示（省略時は category）
    author: z.string().optional(), // 省略時は SIDEREAL編集部
    draft: z.boolean().default(true), // 公開する記事は draft: false を明記する
    featured: z.boolean().default(false),
    related: z.array(z.string()).default([]), // 記事ID＝ファイル名
    tags: z.array(z.string().min(1)).default([]), // 先頭2個を記事冒頭・次に読むで /?tag= へリンク
    cover: z
      .object({
        src: z.string().startsWith("/"), // public/ からのパス
        alt: z.string(),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
        caption: z.string().optional(),
        source: z.url().optional(),
        sourceLabel: z.string().optional(), // 出典リンクをつける文言。後ろに caption が続く
      })
      .optional(),
    figureLink: z
      .object({
        id: z.string().min(1), // 記事内の図の id（# なし）
        label: z.string().min(1),
      })
      .optional(),
    thumbnail: z.string().regex(/^[a-z0-9-]+$/).optional(),
    leadPhotoAlt: z.string().min(1).optional(), // 指定時のみ、リード直後に thumbnail の写真を表示する
  }).refine((d) => !d.leadPhotoAlt || d.thumbnail, {
    message: "leadPhotoAlt には thumbnail が必要です",
    path: ["leadPhotoAlt"],
  }),
});

export const collections = { articles };
