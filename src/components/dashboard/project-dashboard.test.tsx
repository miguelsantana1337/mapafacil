import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ProjectDashboard } from "./project-dashboard";

vi.mock("@/features/projects/actions", () => ({
  archiveProject: vi.fn(),
  deleteProject: vi.fn(),
  duplicateProject: vi.fn(),
}));

it("combina busca e tipo sem perder a ordenação ao limpar filtros", () => {
  render(
    <ProjectDashboard
      projects={[
        {
          id: "1",
          name: "Agenda",
          project_type: "mindmap",
          updated_at: "2026-01-01",
          node_count: 1,
        },
        {
          id: "2",
          name: "Vendas",
          project_type: "funnel",
          updated_at: "2026-02-01",
          node_count: 3,
        },
      ]}
    />,
  );
  expect(screen.getAllByRole("link")[0]).toHaveTextContent("Vendas");
  fireEvent.change(screen.getByLabelText("Ordenar por"), {
    target: { value: "name" },
  });
  expect(screen.getAllByRole("link")[0]).toHaveTextContent("Agenda");
  fireEvent.change(screen.getByLabelText("Tipo de projeto"), {
    target: { value: "funnel" },
  });
  expect(screen.getByRole("link")).toHaveTextContent("Vendas");
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "AGENDA" },
  });
  fireEvent.click(screen.getByText("Limpar filtros"));
  expect(screen.getAllByRole("link")[0]).toHaveTextContent("Agenda");
});
