import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useQueryMock } = vi.hoisted(() => ({ useQueryMock: vi.fn() }));

vi.mock("@tanstack/react-query", () => ({
  useMutation: vi.fn(),
  useQuery: useQueryMock,
  useQueryClient: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => children,
  useNavigate: vi.fn(),
}));

vi.mock("@/client/features/gsc/SearchConsoleConnectionCard", () => ({
  SearchConsoleConnectionCard: () => null,
}));

vi.mock("@/serverFunctions/projects", () => ({
  archiveProject: vi.fn(),
  getProjects: vi.fn(),
  updateProject: vi.fn(),
}));

import { ProjectSettings } from "./ProjectSettings";

function renderSettings(query: Record<string, unknown>) {
  useQueryMock.mockReturnValue(query);
  return renderToStaticMarkup(
    createElement(ProjectSettings, { projectId: "project-1" }),
  );
}

describe("ProjectSettings loading states", () => {
  beforeEach(() => useQueryMock.mockReset());

  it("shows a loading indicator while projects are being fetched", () => {
    const markup = renderSettings({
      data: undefined,
      error: null,
      isError: false,
      isFetching: true,
      isPending: true,
      refetch: vi.fn(),
    });

    expect(markup).toContain('aria-label="Loading project settings"');
  });

  it("shows the request error and a retry action when loading fails", () => {
    const markup = renderSettings({
      data: undefined,
      error: new Error("Project request failed"),
      isError: true,
      isFetching: false,
      isPending: false,
      refetch: vi.fn(),
    });

    expect(markup).toContain("Project settings unavailable");
    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Project request failed");
    expect(markup).toContain("Try again");
  });

  it("explains when the requested project is not in the loaded list", () => {
    const markup = renderSettings({
      data: [],
      error: null,
      isError: false,
      isFetching: false,
      isPending: false,
      refetch: vi.fn(),
    });

    expect(markup).toContain("Project not found");
    expect(markup).toContain("Back to projects");
  });
});
