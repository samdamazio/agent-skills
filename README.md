# agent-skills

Skills para agentes de código (Claude Code e outros compatíveis com o formato `SKILL.md`).

## Instalar

```bash
npx skills add samdamazio/agent-skills -s setup-dev -a claude-code
```

## Skills

| Skill | O que faz |
|---|---|
| [`setup-dev`](skills/setup-dev/SKILL.md) | Base para projetos Next.js + TypeScript + pnpm em que agentes de IA entregam código com o mínimo de revisão humana: AGENTS.md, TypeScript estrito, ESLint + Prettier, Husky + lint-staged + commitlint, Vitest com piso de cobertura, Playwright + axe, knip, size-limit, CI endurecida (gitleaks, OSV, Semgrep, actionlint, zizmor), Dependabot com auto-merge, ruleset do `main`, política de supply chain do pnpm e skills da Vercel do skills.sh. Termina provando o quality gate com `scripts/verify-gate.sh`. |
