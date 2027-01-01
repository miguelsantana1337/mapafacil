import type { ProjectType } from "@/types/project";

const ignored = new Set(
  "para pela pelo essa esse como mais cada onde uma são não dos das com nos nas foi ser sua seu seus suas ter está tem entre isso também".split(
    " ",
  ),
);

// Resumo extrativo. Agrupa frases pela frequência de palavras em comum,
// preservando a primeira frase e a ordem das etapas de um funil.
export function outline(text: string, kind: ProjectType) {
  const segmenter = new Intl.Segmenter("pt-BR", { granularity: "sentence" });
  const sentences = text
    .split(/[\n;]+/)
    .flatMap((line) =>
      Array.from(segmenter.segment(line), (part) => part.segment.trim()),
    )
    .filter(Boolean);
  if (sentences.length < 2) return text;
  const short = (value: string) =>
    value.length <= 240
      ? value
      : value.slice(0, 239).replace(/\s+\S*$/, "") + "…";
  if (kind === "funnel") return sentences.slice(0, 60).map(short).join("\n");
  const root = sentences.shift()!;
  const docs = sentences.slice(0, 120).map((sentence) => ({
    sentence,
    terms: new Set(
      (
        sentence.toLocaleLowerCase("pt-BR").match(/[\p{L}\d]{3,}/gu) ?? []
      ).filter((word) => !ignored.has(word)),
    ),
  }));
  const frequency = new Map<string, number>();
  for (const { terms } of docs)
    for (const term of terms)
      frequency.set(term, (frequency.get(term) ?? 0) + 1);
  const groups = new Map<string, string[]>();
  docs.forEach(({ sentence, terms }, index) => {
    const [term] = Array.from(terms).sort(
      (a, b) => frequency.get(b)! - frequency.get(a)!,
    );
    const key = term && frequency.get(term)! > 1 ? term : String(-index - 1);
    const group = groups.get(key) ?? [];
    group.push(short(sentence));
    groups.set(key, group);
  });
  const output = [short(root)];
  for (const [term, group] of groups) {
    if (group.length > 1)
      output.push(term[0].toLocaleUpperCase("pt-BR") + term.slice(1));
    output.push(
      ...group.map((line) => (group.length > 1 ? "  " + line : line)),
    );
  }
  return output.slice(0, 60).join("\n");
}
