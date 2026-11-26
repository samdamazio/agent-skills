// Conventional Commits (feat:, fix:, chore: …). A descrição é em pt-BR,
// então não forçamos caixa baixa/alta no assunto.
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "subject-case": [0],
  },
};

export default config;
