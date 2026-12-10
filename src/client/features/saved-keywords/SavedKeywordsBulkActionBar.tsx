import {
  ChartNoAxesCombined,
  Copy,
  FileDown,
  Sheet,
  Tags,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { TrackSavedKeywordsModal } from "./TrackSavedKeywordsModal";
import {
  TableBulkActionBar,
  TableBulkActionButton,
  TableBulkExportMenu,
} from "@/client/components/table/TableBulkActionBar";

export function SavedKeywordsBulkActionBar({
  projectId,
  trackingRows,
  selectedCount,
  onCopy,
  onOpenTags,
  onExportCsv,
  onExportSheets,
  onDelete,
  onClear,
  exportingSelection,
}: {
  projectId: string;
  trackingRows: { keyword: string }[];
  selectedCount: number;
  onCopy: () => void;
  onOpenTags: () => void;
  onExportCsv: () => void;
  onExportSheets: () => void;
  onDelete: () => void;
  onClear: () => void;
  exportingSelection: "csv" | "sheets" | null;
}) {
  const [trackingDraft, setTrackingDraft] = useState<string[] | null>(null);
  const exportBusy = exportingSelection != null;

  return (
    <>
      <TableBulkActionBar
        selectedCount={selectedCount}
        onClear={onClear}
        actions={
          <>
            <div className="flex flex-wrap items-center gap-0.5 px-1.5">
              <TableBulkActionButton
                icon={<ChartNoAxesCombined className="size-3.5" />}
                disabled={trackingRows.length === 0}
                onClick={() =>
                  setTrackingDraft(trackingRows.map((row) => row.keyword))
                }
              >
                Track
              </TableBulkActionButton>
              <TableBulkActionButton
                icon={<Tags className="size-3.5" />}
                onClick={onOpenTags}
              >
                Tag
              </TableBulkActionButton>

              <TableBulkExportMenu
                busy={exportBusy}
                actions={[
                  {
                    label: "Copy keywords",
                    icon: <Copy className="size-4" />,
                    onClick: onCopy,
                  },
                  {
                    label: "Export to Sheets",
                    icon: <Sheet className="size-4" />,
                    onClick: onExportSheets,
                  },
                  {
                    label: "Export CSV",
                    icon: <FileDown className="size-4" />,
                    onClick: onExportCsv,
                  },
                ]}
              />
            </div>

            <div className="flex items-center border-l border-base-content/10 px-1.5">
              <TableBulkActionButton
                icon={<Trash2 className="size-3.5" />}
                onClick={onDelete}
                variant="danger"
              >
                Delete
              </TableBulkActionButton>
            </div>
          </>
        }
      />
      {trackingDraft ? (
        <TrackSavedKeywordsModal
          projectId={projectId}
          keywords={trackingDraft}
          onClose={() => setTrackingDraft(null)}
        />
      ) : null}
    </>
  );
}
