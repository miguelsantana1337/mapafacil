// Teste com dois contextos isolados. Crie a conta somente no Supabase local.
import { chromium, webkit, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const title = (page, text) =>
  page.locator(".journey-node__copy strong").getByText(text, { exact: true });
const nodes = (page) => page.locator(".journey-node");
const waitSaved = (page) =>
  expect(page.locator(".studio-name small")).toHaveText("Salvo na nuvem", {
    timeout: 30000,
  });

async function login(page, origin, user) {
  await page.goto(origin + "/login");
  await page.locator("input[name=email]").fill(user.email);
  await page.locator("input[name=password]").fill(user.password);
  await button(page, "Mostrar senha").click();
  await expect(page.locator("input[name=password]")).toHaveAttribute(
    "type",
    "text",
  );
  await button(page, "Ocultar senha").click();
  await button(page, "Entrar").click();
  await expect(
    page.getByRole("heading", { name: "Meus projetos", exact: true }),
  ).toBeVisible({ timeout: 45000 });
}

export async function exerciseSync(
  origin,
  user,
  { local = false, capture = async () => {} } = {},
) {
  const desktop = await chromium.launch(
    process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {},
  );
  const touch = await webkit.launch(
    process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {},
  );
  const pc = await desktop.newPage({ viewport: { width: 1440, height: 900 } });
  const phone = await touch.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  try {
    for (const page of [pc, phone]) {
      page.setDefaultTimeout(16000);
      page.on("pageerror", (err) => {
        errors.push(err.name);
      });
    }
    if (local) {
      await phone.route("**/login", async (route) => {
        if (route.request().method() === "POST")
          await new Promise((resolve) => setTimeout(resolve, 800));
        await route.continue();
      });
    }
    const sessions = Promise.all([
      login(pc, origin, user),
      login(phone, origin, user),
    ]);
    if (local) {
      await expect(button(phone, "Entrando…")).toBeDisabled({ timeout: 30000 });
      console.log("Login pendente bloqueia o reenvio");
    }
    await sessions;
    console.log("Duas sessões autenticadas");
    await button(pc, "Criar projeto com o modelo Mapa em branco").click();
    await expect(nodes(pc)).toHaveCount(1, { timeout: 40000 });
    await expect(
      phone
        .locator(".project-card__link")
        .filter({ hasText: "Mapa em branco" }),
    ).toHaveCount(1, { timeout: 30000 });
    await phone
      .locator(".project-card__link")
      .filter({ hasText: "Mapa em branco" })
      .tap();
    await expect(nodes(phone)).toHaveCount(1, { timeout: 40000 });
    expect(new URL(pc.url()).pathname === new URL(phone.url()).pathname).toBe(
      true,
    );
    console.log("Novo projeto apareceu no outro aparelho sem recarregar");
    await nodes(phone).first().tap();
    await button(phone, "Ramo").tap();
    await phone
      .getByLabel("Título", { exact: true })
      .fill("Planejar no celular");
    await button(phone, "Fechar propriedades").tap();
    await waitSaved(phone);
    await expect(title(pc, "Planejar no celular")).toHaveCount(1, {
      timeout: 30000,
    });
    await expect(pc.locator(".react-flow__edge")).toHaveCount(1);
    console.log(
      "Celular para computador, título, ramo e conexão sincronizados",
    );
    await title(pc, "Planejar no celular").click();
    await pc
      .getByLabel("Título", { exact: true })
      .fill("Revisar no computador");
    await pc
      .getByLabel("Descrição", { exact: true })
      .fill("Organizar a próxima etapa");
    await pc.getByRole("combobox", { name: "Formato" }).selectOption("tint");
    await button(pc, "Fechar propriedades").click();
    await pc.getByLabel("Nome do projeto").fill("Planejamento do mês");
    await pc.getByLabel("Nome do projeto").blur();
    await waitSaved(pc);
    await expect(title(phone, "Revisar no computador")).toHaveCount(1, {
      timeout: 30000,
    });
    await expect(phone.locator(".journey-node[data-shape=tint] p")).toHaveText(
      "Organizar a próxima etapa",
    );
    await expect(phone.getByLabel("Nome do projeto")).toHaveValue(
      "Planejamento do mês",
    );
    console.log(
      "Computador para celular, nome, descrição e estilo sincronizados",
    );
    await button(phone, "Enquadrar mapa").tap();
    await phone.waitForTimeout(500);
    await capture(phone, "celular");
    await capture(pc, "computador");
    if (local) {
      const zoom = await pc
        .locator(".react-flow__viewport")
        .getAttribute("style");
      await button(phone, "Aproximar").tap();
      await phone.waitForTimeout(1000);
      await expect(phone.locator(".studio-name small")).toHaveText(
        "Sincronizado",
      );
      expect(
        await pc.locator(".react-flow__viewport").getAttribute("style"),
      ).toBe(zoom);
      await phone.context().setOffline(true);
      await expect(phone.locator(".sync-notice")).toContainText("Sem internet");
      await phone.getByLabel("Nome do projeto").fill("Meu rascunho local");
      await phone.getByLabel("Nome do projeto").blur();
      await pc.getByLabel("Nome do projeto").fill("Versão do computador");
      await pc.getByLabel("Nome do projeto").blur();
      await waitSaved(pc);
      await phone.context().setOffline(false);
      await expect(phone.getByText("Há duas versões do mapa")).toBeVisible({
        timeout: 18000,
      });
      await button(phone, "Guardar minha versão e atualizar").tap();
      await expect(phone.getByLabel("Nome do projeto")).toHaveValue(
        "Versão do computador",
        { timeout: 20000 },
      );
      await phone.locator(".export-menu summary").tap();
      await button(phone, "Histórico").tap();
      await expect(phone.getByText("Restaurar v1")).toBeVisible();
      await button(phone, "Fechar").tap();
      console.log("Zoom independente, conflito offline e versão preservada");
      await phone.context().setOffline(true);
      await phone.getByLabel("Nome do projeto").fill("Planejamento do mês");
      await phone.getByLabel("Nome do projeto").blur();
      await phone.context().setOffline(false);
      await waitSaved(phone);
      await expect(pc.getByLabel("Nome do projeto")).toHaveValue(
        "Planejamento do mês",
        { timeout: 25000 },
      );
      console.log("Gravação retomada após recuperar a conexão");
    }
    for (const page of [pc, phone]) {
      await page.reload();
      await expect(title(page, "Revisar no computador")).toHaveCount(1, {
        timeout: 24000,
      });
      await expect(page.getByLabel("Nome do projeto")).toHaveValue(
        "Planejamento do mês",
      );
      await expect(page.locator(".react-flow__edge")).toHaveCount(1);
    }
    expect(errors).toEqual([]);
    console.log("Persistência confirmada nas duas sessões após recarregar");
  } finally {
    await Promise.all([desktop.close(), touch.close()]);
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname))
    throw Error("Este teste de cadastro requer o Supabase local.");
  const client = createClient(
    url,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const user = {
    email: "sync-" + randomUUID() + "@example.com",
    password: randomUUID() + "aB!9",
  };
  const result = await client.auth.signUp(user);
  if (!result.data.session)
    throw Error(
      "Verifique se o Supabase local aceita o cadastro automático de teste.",
    );
  try {
    await exerciseSync("http://127.0.0.1:" + (process.env.PORT || 3000), user, {
      local: true,
    });
  } finally {
    await client
      .from("projects")
      .delete()
      .eq("created_by", result.data.user.id);
    await client.auth.signOut();
  }
}
