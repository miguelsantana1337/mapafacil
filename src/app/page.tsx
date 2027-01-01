import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  Map,
  Megaphone,
  MousePointer2,
  Rocket,
  Users,
  Workflow,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import "./home.css";

const branches = [
  [Users, "Público", "Quem queremos alcançar", "#8355df"],
  [CalendarDays, "Cronograma", "Datas e entregas", "#db7714"],
  [Megaphone, "Divulgação", "Canais e campanhas", "#dc5280"],
  [ChartNoAxesCombined, "Resultados", "Metas e indicadores", "#008c77"],
] as const;

export default function MarketingPage() {
  const demo = !isSupabaseConfigured();
  return (
    <main className="landing">
      <nav aria-label="Principal">
        <Image
          src="/assets/mapa-facil-horizontal.png"
          alt="Mapa Fácil"
          width={166}
          height={54}
          priority
        />
        <Link href="/planos">Planos</Link>
        <Link href={demo ? "/app/templates" : "/login"}>
          {demo ? "Modelos" : "Entrar"}
        </Link>
        <Link className="solid" href={demo ? "/app/new" : "/cadastro"}>
          {demo ? "Novo mapa" : "Criar conta"} <ArrowRight size={16} />
        </Link>
      </nav>
      <section>
        <h1>
          Suas ideias, <em>conectadas.</em>
        </h1>
        <p>
          Organize ideias em mapas mentais e desenhe funis de venda em um espaço
          visual que você pode editar do seu jeito.
        </p>
        <div className="start">
          <Link
            className="solid"
            href={
              demo ? "/app/projects/demo?template=mindmap-blank" : "/cadastro"
            }
          >
            Criar meu mapa <ArrowRight size={18} />
          </Link>
          <Link href="/app/projects/demo?template=launch">
            <MousePointer2 size={17} />
            {demo ? "Testar exemplo" : "Testar sem cadastro"}
          </Link>
        </div>
      </section>
      <section className="sample" aria-label="Modelos interativos">
        <div className="examples">
          <label>
            <input
              className="sr-only"
              type="radio"
              name="example"
              defaultChecked
            />
            <span>
              <Map size={16} />
              Mapa mental
            </span>
          </label>
          <label>
            <input
              id="funnel"
              className="sr-only"
              type="radio"
              name="example"
            />
            <span>
              <Workflow size={16} />
              Funil de vendas
            </span>
          </label>
        </div>
        <Link
          className="diagram"
          href="/app/projects/demo?template=launch"
          aria-label="Abrir mapa de lançamento no editor"
        >
          <svg
            viewBox="0 0 1000 300"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {branches.map(([, title, , color], i) => (
              <path
                key={title}
                transform={`translate(${i > 1 ? 1000 : 0} ${i % 2 ? 300 : 0}) scale(${i > 1 ? -1 : 1} ${i % 2 ? -1 : 1})`}
                d="M170 75 C350 75 290 150 445 150"
                stroke={color}
                strokeWidth="2.5"
                fill="none"
              />
            ))}
          </svg>
          <strong>
            <Rocket />
            Lançamento
          </strong>
          {branches.map(([Icon, title, detail, color]) => (
            <div
              key={title}
              style={{ "--accent": color } as React.CSSProperties}
            >
              <i>
                <Icon />
              </i>
              <b>{title}</b>
              <small>{detail}</small>
            </div>
          ))}
        </Link>
        <Link
          className="sales"
          href="/app/projects/demo?template=meta-whatsapp"
        >
          <b>
            <Megaphone />
            Meta Ads
          </b>
          <ArrowRight />
          <b>
            <Users />
            Atendimento no WhatsApp
          </b>
          <ArrowRight />
          <b>
            <ChartNoAxesCombined />
            Venda
          </b>
        </Link>
        <small>Selecione o exemplo para editar no canvas</small>
      </section>
    </main>
  );
}
