import Image from "next/image";

export function PageProgress({ label }: { label: string }) {
  return (
    <main className="page-progress" role="status" aria-live="polite">
      <Image
        src="/assets/mapa-facil-symbol.png"
        alt=""
        width={56}
        height={56}
      />
      <span className="mf-progress">
        <i className="mf-spinner" aria-hidden />
        {label}
      </span>
    </main>
  );
}
