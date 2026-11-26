#!/usr/bin/env bash
# Aplica (cria ou atualiza) a regra de proteção do main descrita em
# .github/rulesets/main.json. Precisa do gh autenticado como admin do repo.
# Em repositório privado, exige GitHub Pro (ou Team/Enterprise).
set -euo pipefail

file="$(dirname "$0")/../.github/rulesets/main.json"
repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"
name="$(jq -r .name "$file")"

id="$(gh api "repos/$repo/rulesets" --jq ".[] | select(.name == \"$name\") | .id")"
if [[ -n "$id" ]]; then
  gh api -X PUT "repos/$repo/rulesets/$id" --input "$file" --jq '"atualizado: \(.name) (#\(.id))"'
else
  gh api -X POST "repos/$repo/rulesets" --input "$file" --jq '"criado: \(.name) (#\(.id))"'
fi

# Auto-merge: o agente abre o PR e ele entra sozinho quando a CI fica verde.
gh api -X PATCH "repos/$repo" -F allow_auto_merge=true --jq '"auto-merge: \(.allow_auto_merge)"'
