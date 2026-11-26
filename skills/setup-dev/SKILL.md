---
name: setup-dev
description: 'Use when starting or hardening a Next.js + TypeScript + pnpm project so AI agents can ship code with minimal human review — "setup inicial", "configura o projeto", "quality gates", "pre-commit com husky", "CI completa", "guardrails para código de IA". Installs, from the official docs of the installed versions, the reusable baseline: AGENTS.md, strict TypeScript, ESLint flat + Prettier, Husky + lint-staged + commitlint, Vitest with a coverage floor, Playwright + axe, knip, size-limit, a hardened GitHub Actions CI (gitleaks, OSV, Semgrep, actionlint, zizmor), Dependabot with cooldown and auto-merge, a branch ruleset, pnpm supply-chain policy and the Vercel agent skills from skills.sh. Creates only what is missing and proves the gate works at the end.'
---

# setup-dev

## Overview

The baseline that lets agents write code without line-by-line human review. It works because every rule is enforced by a machine:

- the pre-commit hook, the CI and the branch protection enforce the rules;
- `AGENTS.md` tells the agent what those rules are and why.

Origin: extracted from a real Next.js 16 project, where every piece below was added, broken and fixed at least once. The `templates/` folder holds the working files; the gotchas section holds what the docs don't say.

**Core principles**
- **Follow the docs of the installed version.** Read `node_modules/<pkg>/README.md` and the bundled docs (Next.js: `node_modules/next/dist/docs/`) before configuring anything. Don't trust memory: Husky, lint-staged, ESLint flat config and Next change between majors.
- **Idempotent.** Detect what exists first. Extend files, never clobber them. Ask only when a choice changes what gets built (e.g. public vs private repo, which hosting).
- **A gate only counts if it's proven.** Finish by running `scripts/verify-gate.sh` and the full `check`/`build`/`size`/`test:e2e`.
- **Never weaken a gate to make something pass.** No `--no-verify`, no lowering the coverage floor or the budget, no disabling a lint rule without a reason written on the line.

## When to use

- New Next.js/TypeScript repo, or an existing one without these gates.
- The user wants an "AI can merge alone" workflow: branch → PR → auto-merge when CI is green.
- Not for non-JS stacks; adapt the ideas instead.

## Workflow

Make each step its own commit. Every step ends with its verification.

1. **Detect.** Read `package.json`, the lockfile, `.nvmrc`, the framework config and existing lint/format/test/CI files. Note the versions: they decide which docs to read.
2. **Package manager and Node.**
   - `pnpm` with `packageManager` pinned; `.nvmrc` with an exact version.
   - `pnpm-workspace.yaml` from the template, including:
     - `minimumReleaseAge: 4320` (3 days);
     - `allowBuilds` listed package by package;
     - `peerDependencyRules` only when the docs justify it.
   - Rebuild the lockfile if the policy rejects entries: `pnpm clean --lockfile && pnpm install`.
3. **AGENTS.md + CLAUDE.md.**
   - Copy `templates/AGENTS.md` and fill in the placeholders with the user.
   - `CLAUDE.md` contains only `@AGENTS.md`.
   - Keep only durable rules: versions and scripts live in their own files.
4. **TypeScript strict.** Add `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch` and `noImplicitReturns`. Fix what breaks; don't loosen the flags.
5. **ESLint + Prettier.**
   - `eslint.config.mjs` (flat config) in this order: framework configs, then `typescript-eslint` `strictTypeChecked` with `projectService`, then `eslint-config-prettier/flat` last.
   - Prettier pinned to an exact version, plus `prettier-plugin-tailwindcss` if Tailwind is used.
   - Add `.prettierignore`, `.editorconfig` and `.vscode/{extensions,settings}.json`.
   - `lint` script: `next typegen && eslint --max-warnings 0`.
6. **Husky + lint-staged + commitlint.** Follow the installed READMEs.
   - `"prepare": "husky"`.
   - `.husky/pre-commit` runs `pnpm exec lint-staged`.
   - `.husky/commit-msg` runs `pnpm exec commitlint --edit "$1"`.
   - lint-staged keys don't overlap (README "task concurrency"):
     - `"*.{js,jsx,mjs,cjs,ts,tsx}": ["eslint --fix --max-warnings 0 --no-warn-ignored", "prettier --write"]`
     - `"!(*.{js,jsx,mjs,cjs,ts,tsx})": "prettier --write --ignore-unknown"`
   - `commitlint.config.mjs` extends `@commitlint/config-conventional`, with a named export (see gotchas).
7. **Tests.**
   - Vitest + Testing Library + jsdom, following the framework's testing guide. Use `resolve.tsconfigPaths` on Vite 8+.
   - Coverage floor in `vitest.config.mts`: a floor, not a target.
   - Playwright against the production build, desktop + mobile, with `e2e/fixtures.ts`: fail on console errors, plus `checkA11y()` with axe WCAG 2.2 AA.
   - Add one smoke test per route.
8. **Dead code and bundle.** `knip` (it ignores agent skill folders); `size-limit` with a budget at the current size plus a small margin.
9. **Scripts.** `check` = `lint && typecheck && format:check && knip && test:run`. Also `test:coverage`, `test:e2e`, `size`, `format`, `lint:fix`.
10. **CI** (`templates/.github/workflows/ci.yml` + `pr-title.yml`).
    - Jobs:
      - quality
      - unit (with coverage)
      - build + size + E2E (with Next and Playwright caches)
      - gitleaks (`pull-requests: read`)
      - OSV-Scanner on the lockfile
      - Semgrep (Next/React/TS/secrets/Actions rulesets)
      - actionlint + zizmor
      - an aggregate `ci` job (`if: always()`) that requires every result to be `success`
    - Every action pinned by full SHA with the version in a comment; `permissions: contents: read`; `timeout-minutes` on every job; `persist-credentials: false`.
    - Resolve SHAs with `gh api repos/<owner>/<action>/git/ref/tags/<tag>`. Never invent them.
11. **Dependabot.**
    - npm + github-actions, weekly, `cooldown.default-days: 7`, groups by affinity (never `"*"`).
    - Add `dependabot-auto-merge.yml`: patch/minor merge automatically when green; majors wait for a human.
12. **Branch protection.**
    - Use `templates/.github/rulesets/main.json` + `scripts/apply-ruleset.sh`. The ruleset requires:
      - a PR for every change, squash only;
      - linear history, no deletion or force-push;
      - the checks `ci` + `Conventional Commits`.
    - Also enable `allow_auto_merge`.
    - Private repos need GitHub Pro/Team for rulesets and auto-merge. Ask the user before suggesting any purchase.
13. **Agent skills (skills.sh).**
    - Install project-scoped skills for Claude Code: `npx -y skills@latest add <repo> -s <skill> -a claude-code -y`. Useful Vercel ones:
      - `vercel-labs/agent-skills`: `vercel-react-best-practices`, `web-design-guidelines`, `vercel-composition-patterns`, `vercel-react-view-transitions`.
      - `vercel/ai`: `ai-sdk`.
      - `vercel/workflow`: `workflow`.
      - `vercel/vercel-plugin`: `create-a-backend`, `auth`, `vercel-storage`, `vercel-functions`, `vercel-schedules`, `queues`, `ai-gateway`, `botid`, `env-vars`, `runtime-cache`.
      - `vercel/next.js`: `next-cache-components-adoption`, `next-dev-loop`.
      - `shadcn-ui/ui`: `shadcn`.
    - Install only what the project will use. Commit `skills-lock.json` + `.claude/skills/`.
    - Scan them for scripts first (`find .claude/skills -type f ! -name '*.md'`).
    - Exclude their sample files from tsconfig, ESLint, Prettier and knip.
14. **MCP for visual checks.** `.mcp.json` with `chrome-devtools-mcp`. Never approve the MCP on the user's behalf.
15. **Prove it.**
    - Run `bash scripts/verify-gate.sh` (it copies itself from this skill).
    - Then `pnpm check && pnpm build && pnpm size && pnpm test:e2e`.
    - Open a PR. CI must be green, and auto-merge must work.

## Gotchas found in practice

- **Lint before typegen.** In CI, `eslint` with type info ran before `next typegen` and saw `PageProps`/`RouteContext` as error types (no-unsafe-*). Fix: make `lint` run `next typegen && eslint …`.
- **gitleaks on PRs needs `pull-requests: read`.** Without it: 403 "Resource not accessible by integration".
- **gitleaks false positives** on fictitious test values (`password = "…"`, `SECRET = "…"`): add their fingerprints to `.gitleaksignore`. Don't disable the rule.
- **OSV flags transitive deps** (esbuild via drizzle-kit, minimatch via shadcn, zod via @vercel/blob). Fix with `overrides` in `pnpm-workspace.yaml`, with the GHSA id in a comment.
- **zizmor**: Dependabot needs `cooldown`, and `semver-patch-days` lower than the default triggers a warning. Use `advanced-security: false` on private repos without GHAS.
- **CodeQL and dependency-review** don't run on private personal repos without GHAS. OSV + Semgrep cover the gap.
- **lint-staged + ESLint ignores.** Staged files that ESLint ignores emit warnings, and `--max-warnings 0` then fails the hook. Add `--no-warn-ignored`.
- **commitlint config** with an anonymous default export trips `import/no-anonymous-default-export`. Assign it to a `const` first.
- **Agent skills ship sample `.tsx`/`.mjs` files.** Exclude `.claude/skills`/`.agents` in tsconfig `exclude`, ESLint `globalIgnores`, `.prettierignore` and `knip.json` `ignore`.
- **`minimumReleaseAge` rejects fresh versions.** Pin an older one; never lower the policy.
- **Hooks don't exist in a worktree until `pnpm install` runs there.** `prepare` installs them. A symlinked `node_modules` breaks pnpm's deps check, so the hooks silently don't install. Agents working in worktrees must install first.
- **PGlite/WASM DB tests** can hit Vitest's 5 s default under parallel load. Raise `testTimeout` or cap workers, with a comment explaining why.
- **Next 16 layouts don't protect data.** Every page, action and route handler checks auth itself. Put this in AGENTS.md before the first protected page exists.
- **Vercel caps request bodies at 4.5 MB.** Size upload limits and `serverActions.bodySizeLimit` accordingly.

## Files

| Template | Goes to |
|---|---|
| `templates/AGENTS.md` | `AGENTS.md` (+ `CLAUDE.md` with `@AGENTS.md`) |
| `templates/eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `.editorconfig`, `commitlint.config.mjs` | repository root |
| `templates/.husky/pre-commit`, `.husky/commit-msg` | `.husky/` |
| `templates/vitest.config.mts`, `vitest.setup.ts`, `playwright.config.ts`, `e2e/fixtures.ts` | root / `e2e/` |
| `templates/knip.json`, `.size-limit.json`, `pnpm-workspace.yaml`, `tsconfig.json` | root (merge into existing) |
| `templates/.github/**` | `.github/` |
| `templates/scripts/apply-ruleset.sh` | `scripts/` (chmod +x) |
| `templates/.vscode/*`, `.mcp.json`, `.nvmrc`, `.gitignore` | root (merge) |
| `scripts/verify-gate.sh` | run from the repo root at the end |

The `lint-staged` block and the scripts go into `package.json`. See step 6 and step 9.
