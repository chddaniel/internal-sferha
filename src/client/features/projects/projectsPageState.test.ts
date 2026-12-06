import { describe, expect, it } from "vitest";
import { getProjectsPageState } from "./projectsPageState";

describe("getProjectsPageState", () => {
  it("keeps the initial state loading until data or an error arrives", () => {
    expect(
      getProjectsPageState({ hasData: false, isError: false, projectCount: 0 }),
    ).toBe("loading");
  });

  it("surfaces a failed request instead of presenting it as an empty list", () => {
    expect(
      getProjectsPageState({ hasData: false, isError: true, projectCount: 0 }),
    ).toBe("error");
  });

  it("shows an empty state after a successful request with no active projects", () => {
    expect(
      getProjectsPageState({ hasData: true, isError: false, projectCount: 0 }),
    ).toBe("empty");
  });

  it("keeps cached project data visible if a background refresh fails", () => {
    expect(
      getProjectsPageState({ hasData: true, isError: true, projectCount: 2 }),
    ).toBe("ready");
  });
});
