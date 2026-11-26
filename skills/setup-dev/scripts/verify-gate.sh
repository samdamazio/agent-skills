#!/usr/bin/env bash
# Prova que o quality gate local funciona, sem tocar no branch atual.
# Cria um worktree descartável, instala as dependências (o `prepare` instala
# os hooks do Husky) e tenta quatro commits:
#   1. código com erro de lint          → precisa ser barrado (pre-commit)
#   2. código válido mal formatado      → precisa passar e sair formatado
#   3. mensagem fora do padrão          → precisa ser barrada (commit-msg)
#   4. markdown mal formatado           → precisa passar e sair formatado
# Uso: bash verify-gate.sh   (na raiz do repositório)
set -uo pipefail

root="$(git rev-parse --show-toplevel)"
wt="$(mktemp -d)/gate"
fail=0
cleanup() { git -C "$root" worktree remove --force "$wt" >/dev/null 2>&1; git -C "$root" worktree prune; }
trap cleanup EXIT

git -C "$root" worktree add -q --detach "$wt" HEAD
cd "$wt"
# Instalação de verdade: symlink do node_modules quebra o pnpm e os hooks não instalam.
pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 || { echo "falha no pnpm install"; exit 1; }
[ -d .husky/_ ] || { echo "❌ hooks do Husky não foram instalados (prepare)"; exit 1; }

dir=src/__gate__
mkdir -p "$dir"
expect() { # descrição, código esperado (0 passa | 1 barra), comando...
  local desc="$1" want="$2"; shift 2
  "$@" >/tmp/gate.log 2>&1; local got=$?
  if { [ "$want" = 0 ] && [ "$got" = 0 ]; } || { [ "$want" = 1 ] && [ "$got" != 0 ]; }; then
    echo "✅ $desc"
  else
    echo "❌ $desc (saída: $got)"; tail -20 /tmp/gate.log; fail=1
  fi
}

printf 'export function bad(x: any) {\n  const unused = 1;\n  return x;\n}\n' > "$dir/bad.ts"
git add "$dir/bad.ts"
expect "lint com erro é barrado" 1 git commit -q -m "test: gate deve barrar"
git reset -q HEAD "$dir/bad.ts"; rm -f "$dir/bad.ts"

printf 'export   function soma( a:number,b:number ){return a+b}\n' > "$dir/ok.ts"
git add "$dir/ok.ts"
expect "código mal formatado passa" 0 git commit -q -m "test: gate formata"
if git show HEAD:"$dir/ok.ts" | grep -q "export function soma(a: number, b: number) {"; then
  echo "✅ arquivo commitado já formatado"
else
  echo "❌ arquivo não foi formatado"; fail=1
fi

printf 'export const x = 1;\n' > "$dir/msg.ts"; git add "$dir/msg.ts"
expect "mensagem fora do Conventional Commits é barrada" 1 git commit -q -m "arrumei umas coisas"

printf '#  Título\n\n*  item\n' > "$dir/nota.md"; git add "$dir/nota.md"
expect "markdown passa" 0 git commit -q -m "docs: teste de formatação"
if git show HEAD:"$dir/nota.md" | grep -q "^- item"; then
  echo "✅ markdown commitado já formatado"
else
  echo "❌ markdown não foi formatado"; fail=1
fi

exit $fail
