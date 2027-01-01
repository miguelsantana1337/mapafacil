import { isSupabaseConfigured } from "@/lib/supabase/env";
import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { account } from "@/features/billing/account";
import { money, prices } from "@/features/billing/plans";
import { configured, testMode } from "@/features/billing/provider";
import { pay, abandon } from "./actions";
import "./plans.css";

export const metadata = { title: "Planos" };
export const dynamic = "force-dynamic";
const messages = {
  limite:
    "Você atingiu o limite de projetos. Arquive um mapa para liberar espaço ou escolha o Pro.",
  blocos:
    "Este mapa ultrapassa os 50 blocos do plano gratuito. O original continua salvo.",
  retorno:
    "Aguardando confirmação do pagamento. Atualize esta página em alguns instantes.",
  erro: "Não foi possível concluir a operação. Atualize a página e confira o estado da assinatura antes de tentar novamente.",
};
function Features({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>
          <Check size={17} />
          {item}
        </li>
      ))}
    </ul>
  );
}
export default async function Plans({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  const user = await account();
  const { aviso } = await searchParams;
  const message =
    aviso && Object.hasOwn(messages, aviso)
      ? messages[aviso as keyof typeof messages]
      : null;
  const plan = user?.plan;
  const pending = plan?.status === "pending";
  const manage = user?.pro || plan?.status === "active";
  const ready = configured() && !user?.error;
  const demo = !isSupabaseConfigured();
  const back = user ? "/app" : "/";
  return (
    <main className="plans">
      <nav>
        <Link href={back}>
          <Image
            src="/assets/mapa-facil-horizontal.png"
            alt="Mapa Fácil"
            width={150}
            height={50}
          />
        </Link>
        <Link href={user ? "/app" : demo ? "/" : "/login"}>
          {user ? "Meus projetos" : demo ? "Início" : "Entrar"} →
        </Link>
      </nav>
      <h1>
        De quanto espaço suas <em>ideias</em> precisam?
      </h1>
      {message && !(user?.pro && aviso === "retorno") && (
        <p role="status">{message}</p>
      )}
      {user?.error && (
        <p role="alert">
          Não foi possível consultar seu plano. Tente novamente em alguns
          minutos.
        </p>
      )}
      <section>
        <article>
          <h2>Gratuito</h2>
          <strong>R$ 0</strong> <small>para sempre</small>
          <Features
            items={[
              "3 projetos ativos",
              "50 blocos por mapa",
              "Mapas mentais e funis de vendas",
              "PNG com marca do Mapa Fácil",
              "Importação e exportação em JSON",
            ]}
          />
          <Link
            className="plan-action"
            href={user ? "/app" : demo ? "/app/new" : "/cadastro"}
          >
            {user
              ? "Voltar aos projetos"
              : demo
                ? "Testar o editor"
                : "Criar conta grátis"}
          </Link>
        </article>
        <article>
          <h2>Pro {user?.pro && <small>Seu plano</small>}</h2>
          <Features
            items={[
              "Projetos ativos ilimitados",
              "Até 2.000 blocos por mapa",
              "PNG em alta resolução e impressão em PDF sem marca",
            ]}
          />
          {manage && plan ? (
            <>
              <p>
                {user?.pro
                  ? "Pro " +
                    (plan.cycle === "MONTHLY" ? "mensal" : "anual") +
                    " até " +
                    new Date(plan.paid_until).toLocaleDateString("pt-BR")
                  : "Confira o pagamento no portal."}{" "}
                {plan.status === "cancelled" ? "Renovação cancelada." : ""}
              </p>
              <form action={pay}>
                <button
                  className="plan-action"
                  name="cycle"
                  value={plan.cycle}
                  disabled={!ready}
                >
                  Gerenciar assinatura
                </button>
              </form>
            </>
          ) : (
            <>
              <form action={pay}>
                <fieldset disabled={pending}>
                  <legend className="sr-only">Periodicidade do Pro</legend>
                  {(["MONTHLY", "ANNUALLY"] as const).map((c) => (
                    <label key={c}>
                      <input
                        type="radio"
                        name="cycle"
                        value={c}
                        defaultChecked={
                          pending ? plan.cycle === c : c === "ANNUALLY"
                        }
                      />
                      <span>
                        {c === "MONTHLY" ? "Mensal" : "Anual"}
                        {c === "ANNUALLY" && (
                          <small>
                            Economize{" "}
                            {money(prices.MONTHLY * 12 - prices.ANNUALLY)} por
                            ano
                          </small>
                        )}
                      </span>
                      <b>{money(prices[c])}</b>
                    </label>
                  ))}
                </fieldset>
                {pending && (
                  <input type="hidden" name="cycle" value={plan.cycle} />
                )}
                {!ready ? (
                  <p>Assinaturas temporariamente indisponíveis.</p>
                ) : !user ? (
                  <Link href="/login" className="plan-action">
                    Entrar para assinar
                  </Link>
                ) : (
                  <button className="plan-action">
                    {pending ? "Retomar pagamento" : "Assinar Pro"}
                    {testMode() ? " · Teste" : ""}
                  </button>
                )}
              </form>
              {pending && ready && (
                <form action={abandon}>
                  <button>Descartar checkout e trocar período</button>
                </form>
              )}
              <small>
                Renovação automática no cartão pelo valor escolhido. Cancele
                pelo portal da AbacatePay.
              </small>
            </>
          )}
        </article>
      </section>
    </main>
  );
}
