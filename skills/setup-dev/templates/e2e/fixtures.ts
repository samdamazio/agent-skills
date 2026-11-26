import AxeBuilder from "@axe-core/playwright";
import { expect, test as base } from "@playwright/test";

type Fixtures = {
  /** Erros de console esperados no teste (ex.: o 404 de uma rota inexistente). */
  allowedConsoleErrors: RegExp[];
  /** Roda o axe (WCAG 2.2 A/AA) na página atual e falha se houver violação. */
  checkA11y: () => Promise<void>;
};

/**
 * Fixture comum a todo E2E: falha o teste se a página logar erro no
 * console ou lançar exceção não tratada.
 */
export const test = base.extend<Fixtures>({
  allowedConsoleErrors: [[], { option: true }],
  page: async ({ page, allowedConsoleErrors }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const text = msg.text();
      if (!allowedConsoleErrors.some((re) => re.test(text))) errors.push(text);
    });
    await use(page);
    expect(errors, "erros no console da página").toEqual([]);
  },
  checkA11y: async ({ page }, use) => {
    await use(async () => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const summary = violations.map((v) => ({
        rule: v.id,
        impact: v.impact,
        help: v.help,
        targets: v.nodes.map((n) => n.target.join(" ")),
      }));
      expect(summary, "violações de acessibilidade (axe)").toEqual([]);
    });
  },
});

export { expect };
