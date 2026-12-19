import { z } from "zod";
import {
  DEFAULT_AUDIT_PAGES,
  MIN_AUDIT_PAGES,
  PAID_MAX_AUDIT_PAGES,
} from "@/shared/audit-limits";

// ─── Server function input schemas ──────────────────────────────────────────

export const startAuditSchema = z.object({
  projectId: z.string().min(1),
  startUrl: z.string().min(1, "URL is required").max(2048),
  maxPages: z
    .number()
    .int()
    .min(MIN_AUDIT_PAGES)
    .max(PAID_MAX_AUDIT_PAGES)
    .optional()
    .default(DEFAULT_AUDIT_PAGES),
  lighthouseStrategy: z.enum(["auto", "none"]).optional().default("auto"),
});

export const getAuditStatusSchema = z.object({
  projectId: z.string().min(1),
  auditId: z.string().min(1),
});

export const getAuditResultsSchema = z.object({
  projectId: z.string().min(1),
  auditId: z.string().min(1),
});

export const compareAuditIssuesSchema = z.object({
  projectId: z.string().min(1),
  baselineId: z.string().min(1),
  currentId: z.string().min(1),
});

export const getAuditHistorySchema = z.object({
  projectId: z.string().min(1),
});

export const deleteAuditSchema = z.object({
  projectId: z.string().min(1),
  auditId: z.string().min(1),
});

export const getCrawlProgressSchema = z.object({
  projectId: z.string().min(1),
  auditId: z.string().min(1),
});

// ─── URL search params schema for /p/$projectId/audit ────────────────────────

const auditTabs = ["issues", "pages", "performance"] as const;
const auditIssueSeverities = ["all", "critical", "warning", "info"] as const;

export const auditSearchSchema = z.object({
  auditId: z.string().optional().catch(undefined),
  compareCurrent: z.string().min(1).optional().catch(undefined),
  compareBaseline: z.string().min(1).optional().catch(undefined),
  url: z.string().max(2048).optional().catch(undefined),
  tab: z.enum(auditTabs).catch("issues").default("issues"),
  severity: z.enum(auditIssueSeverities).catch("all").default("all"),
  issueQuery: z.string().max(2048).optional().catch(undefined),
});
