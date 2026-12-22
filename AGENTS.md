# AGENTS.md

**solo-stack.dev** is the personal homepage and video blog for the Solo Stack YouTube channel. It is a playful, branded landing page plus a blog that turns each YouTube video into an SEO-friendly article. Read [docs/PROJECT.md](docs/PROJECT.md) for the full picture and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before making structural changes. Homepage code in `src/lib/home/` follows [docs/HOMEPAGE-DEV.md](docs/HOMEPAGE-DEV.md) (folder ownership, shared APIs, message keys).

## Hard rule: public text comes from the latest GPT Sol

Any text that ships to visitors must be generated with OpenAI's **latest GPT Sol model** (`gpt-<version>-sol`, highest version available). That covers page copy, blog posts, titles, meta descriptions, alt text, microcopy, and translations. Claude and other agents must not write it themselves, because their output may carry watermarks.

- Agents write code, prompts, structure, and docs. Where copy is needed, add a clearly marked placeholder (`TODO(copy): …`) or generate it with the model.
- Never pin a version from memory or from an older file. Look it up before each run: `codex debug models` lists the model slugs, take the `gpt-*-sol` with the highest version. Not Astra, Terra or Luna.
- Locally: `codex exec --skip-git-repo-check -m <latest sol> - < prompt.md`, from a folder outside the repo (inside it, codex reads this file and refuses). Automated pipelines: OpenAI API with the same model.
- Record the exact model that wrote a text where a field asks for it (`generatedBy` in blog posts). Older texts keep the model they were written with; a newer Sol is no reason to regenerate them.
- Prompts must follow the copy rules in [docs/PROJECT.md](docs/PROJECT.md#voice-and-copy-rules).

## Stack in one glance

SvelteKit 3 + Svelte 5 (runes, experimental `async`) on Cloudflare Workers, D1 via Drizzle ORM (schema `src/lib/db/schema.ts`, `pnpm db:generate`) plus KV, Tailwind CSS 4, mdsvex for `.md`/`.svx`, Paraglide for i18n, valibot for validation, super-sitemap. Details in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Conventions

- **Data loading and mutations use SvelteKit remote functions** (`query`, `prerender`, `command`, `form` in `*.remote.ts`), validated with valibot. Prefer them over `+page.server.ts` load functions and API routes.
- Import from `src/lib` via the `#lib/*` subpath import (see `package.json` `imports`).
- UI strings go through Paraglide messages in `messages/{locale}.json`; `src/lib/paraglide` is generated, never edit it.
- **Performance is a feature.** Animations and games must be lazy, cheap, and respect `prefers-reduced-motion`. Ask before adding a heavy dependency.
- pnpm only. New packages are subject to a 5 day minimum release age (`pnpm-workspace.yaml`).
- Install packages only via `sfw pnpm …` (e.g. `sfw pnpm add -D foo`).
- Format and lint with oxfmt/oxlint (tabs, single quotes, width 170).

## Blog posts

For a new video post, translation, or revision, follow the `blog-post` skill for [Codex](.agents/skills/blog-post/SKILL.md) or [Claude](.claude/skills/blog-post/SKILL.md). A translation names its original in `translationOf`, which links the versions for hreflang, the sitemap and the blog index.

## Stats

Follower counts for platforms without an API (Instagram, TikTok, X, Facebook, Discord) are hand-entered in `workers/stats-collector/src/platforms/manual.ts`. When the owner gives new numbers, update `MANUAL_FOLLOWERS` and its date there.

## Commands

- `pnpm dev`: dev server
- `pnpm check`: type check (also regenerates Worker types)
- `pnpm lint` / `pnpm format`
- `pnpm build`, `pnpm preview`: production build and local Worker preview
- Deploys (`staging:deploy`, `production:deploy`) are run by the owner only.
