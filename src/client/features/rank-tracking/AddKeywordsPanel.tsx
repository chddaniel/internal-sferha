import { useRef, useState } from "react";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { addTrackingKeywords } from "@/serverFunctions/rank-tracking";
import { MAX_TRACKED_KEYWORD_LENGTH } from "@/shared/rank-tracking";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { Loader2, Upload } from "lucide-react";
import { parseRankTrackingKeywordCsv } from "./rankTrackingKeywordImport";

export function AddKeywordsPanel({
  configId,
  projectId,
  onSuccess,
  onCancel,
}: {
  configId: string;
  projectId: string;
  onSuccess: (result: {
    added: number;
    requested: number;
    checkTriggered: boolean;
  }) => void;
  onCancel: () => void;
}) {
  const [keywordInput, setKeywordInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mutation = useMutation({
    mutationFn: (kws: string[]) =>
      addTrackingKeywords({ data: { projectId, configId, keywords: kws } }),
    onSuccess: (result, submittedKeywords) => {
      setKeywordInput("");
      onSuccess({ ...result, requested: submittedKeywords.length });
    },
    onError: (error) => {
      toast.error(getStandardErrorMessage(error, "Failed to add keywords"));
    },
  });
  const isPending = mutation.isPending;
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-base-content/70">
            Keywords
          </span>
          <button
            className="btn btn-ghost btn-xs gap-1"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isPending}
          >
            <Upload className="size-3" />
            Import CSV
          </button>
        </div>
        <textarea
          className="textarea textarea-bordered textarea-sm w-full"
          rows={3}
          placeholder="Enter keywords, one per line"
          value={keywordInput}
          onChange={(e) => setKeywordInput(e.target.value)}
        />
        <p className="text-xs text-base-content/50">
          CSV imports use a Keyword or Query column when present; otherwise the
          first column is used. Review the list before adding.
        </p>
        <input
          ref={fileInputRef}
          className="hidden"
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            input.value = "";
            if (!file) return;

            void file
              .text()
              .then((contents) => {
                const imported = parseRankTrackingKeywordCsv(contents);
                if (imported.length === 0) {
                  toast.error("No keywords were found in that CSV.");
                  return;
                }

                setKeywordInput((current) =>
                  current.trim()
                    ? `${current.trim()}\n${imported.join("\n")}`
                    : imported.join("\n"),
                );
                toast.success(
                  `${imported.length} keywords loaded. Review the list, then click Add.`,
                );
              })
              .catch((error: unknown) => {
                toast.error(
                  error instanceof Error
                    ? error.message
                    : "Could not read that CSV.",
                );
              });
          }}
        />
      </div>
      <div className="flex flex-col gap-1">
        <button
          className="btn btn-primary btn-sm"
          onClick={() => {
            const lines = keywordInput
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean);
            if (lines.some((l) => l.length > MAX_TRACKED_KEYWORD_LENGTH)) {
              toast.error(
                `Keywords must be ${MAX_TRACKED_KEYWORD_LENGTH} characters or fewer.`,
              );
              return;
            }
            if (lines.length > 0) mutation.mutate(lines);
          }}
          disabled={isPending || !keywordInput.trim()}
        >
          {isPending && <Loader2 className="size-3 animate-spin" />}
          Add
        </button>
        <button className="btn btn-ghost btn-sm" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
