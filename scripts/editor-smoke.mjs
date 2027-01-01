// Execute com a aplicação local aberta. Usa apenas a demonstração sem conta.
import { chromium, expect } from "@playwright/test";

const host = process.env.EDITOR_HOST || "localhost";
const port = Number(process.env.PORT || 3000);
const browser = await chromium.launch(
  process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {},
);
try {
  for (const width of [1440, 768, 390, 320]) {
    const mobile = width <= 800;
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      hasTouch: mobile,
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    const activate = async (name) =>
      mobile ? button(name).tap() : button(name).click();
    const nodes = page.locator(".journey-node");
    await page.goto(
      `http://${host}:${port}/app/projects/demo?template=launch`,
      { timeout: 90000 },
    );
    await expect(nodes).toHaveCount(5, { timeout: 20000 });
    await expect(page.locator(".editor-topbar")).toBeVisible();
    if (await page.evaluate(() => document.body.scrollWidth > innerWidth))
      throw Error("Rolagem horizontal no editor");
    if (mobile) await nodes.first().tap();
    else await nodes.first().click();
    await activate("Ramo");
    await expect(nodes).toHaveCount(6);
    await page.locator(".properties-scroll input").first().fill("Exemplo");
    await page.locator(".style-pair select").first().selectOption("tint");
    await activate("Fechar propriedades");
    await activate("Organizar");
    await activate("Criar com texto");
    await page
      .getByLabel("Roteiro")
      .fill("Campanha. Preparar anúncios. Publicar anúncios.");
    await activate("Organizar parágrafos em tópicos");
    await activate("Adicionar ao mapa");
    await expect(nodes).toHaveCount(10);
    await activate("Apresentar");
    await activate("Próximo");
    await activate("Sair da apresentação");
    await page.locator(".export-menu summary").click();
    await activate("Histórico");
    await activate("Guardar versão");
    await activate("Fechar");
    await activate("Desfazer");
    await expect(nodes).toHaveCount(6);
    await page.locator(".export-menu summary").click();
    await activate("Histórico");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByText("Restaurar v1").click();
    await expect(nodes).toHaveCount(10);
    if (mobile) await activate("Blocos");
    await page.locator(".library-items button").first().click();
    await expect(nodes).toHaveCount(11);
    console.log(`Editor aprovado em ${width}px`);
    await page.close();
  }
} finally {
  await browser.close();
}
