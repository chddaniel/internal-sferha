export type ProjectsPageState = "loading" | "error" | "empty" | "ready";

export function getProjectsPageState(args: {
  hasData: boolean;
  isError: boolean;
  projectCount: number;
}): ProjectsPageState {
  if (!args.hasData) return args.isError ? "error" : "loading";
  return args.projectCount > 0 ? "ready" : "empty";
}
