import { useEffect, useMemo, useState } from "react";
import type { OnChangeFn, RowSelectionState } from "@tanstack/react-table";
import type { SavedKeywordRow, SavedKeywordTag } from "@/types/keywords";
import { updateSelectedSavedKeywords } from "./savedKeywordsUtils";

export function useSavedKeywordSelection(
  projectRows: SavedKeywordRow[],
  scope: string,
) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [selectedRowsById, setSelectedRowsById] = useState(
    () => new Map<string, SavedKeywordRow>(),
  );
  const selectedRows = [...selectedRowsById.values()].filter(
    (row) => rowSelection[row.id],
  );
  const selectedIds = selectedRows.map((row) => row.id);
  const selectedRowTags = useMemo<SavedKeywordTag[]>(() => {
    const tags = new Map<string, SavedKeywordTag>();
    for (const row of selectedRows) {
      for (const tag of row.tags) {
        if (!tags.has(tag.id)) tags.set(tag.id, tag);
      }
    }
    return [...tags.values()].toSorted((a, b) =>
      a.normalizedName.localeCompare(b.normalizedName),
    );
  }, [selectedRows]);
  const clearSelection = () => {
    setRowSelection({});
    setSelectedRowsById(new Map());
  };

  useEffect(() => clearSelection(), [scope]);

  const onRowSelectionChange: OnChangeFn<RowSelectionState> = (updater) => {
    const next =
      typeof updater === "function" ? updater(rowSelection) : updater;
    setRowSelection(next);
    setSelectedRowsById((current) =>
      updateSelectedSavedKeywords(current, projectRows, next),
    );
  };

  return {
    rowSelection,
    selectedRows,
    selectedIds,
    selectedRowTags,
    onRowSelectionChange,
    clearSelection,
  };
}
