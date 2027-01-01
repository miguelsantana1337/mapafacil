import { isSupabaseConfigured } from "@/lib/supabase/env";
import Image from "next/image";
import Link from "next/link";
import {
  Rocket,
  Lightbulb,
  CalendarDays,
  Megaphone,
  CloudCheck,
} from "lucide-react";
import "./auth.css";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="auth-shell access">
      <section className="auth-brand">
        <div className="access-story">
          <div className="access-map" aria-hidden>
            <svg viewBox="0 0 500 250" preserveAspectRatio="none" fill="none">
              <path
                d="M184 125 H229 Q244 125 244 110 V45 Q244 30 259 30 H315 M184 125H315 M229 125 Q244 125 244 140 V205 Q244 220 259 220 H315"
                stroke="currentColor"
                strokeWidth="2.5"
              />
              <circle
                cx="207"
                cy="125"
                r="5"
                fill="white"
                stroke="currentColor"
                strokeWidth="2.5"
              />
            </svg>
            <div className="access-root">
              <Rocket />
              Meu lançamento
            </div>
            <div>
              <Lightbulb />
              Ideias
            </div>
            <div>
              <CalendarDays />
              Cronograma
            </div>
            <div>
              <Megaphone />
              Divulgação
            </div>
          </div>
          <h1>
            Comece no celular.
            <br />
            Continue no computador.
          </h1>
          <p>
            Seus mapas ficam na sua conta. Abra o mesmo projeto em outro
            aparelho e continue de onde parou.
          </p>
        </div>
      </section>
      <section className="auth-content">
        <div className="access-form">
          <Link
            href="/"
            className="access-logo"
            aria-label="Mapa Fácil, início"
          >
            <Image
              src="/assets/mapa-facil-horizontal.png"
              alt="Mapa Fácil"
              width={180}
              height={58}
              priority
            />
          </Link>
          {children}
          {isSupabaseConfigured() && (
            <div className="access-caption">
              <CloudCheck size={17} />
              Salvamento automático na sua conta
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
