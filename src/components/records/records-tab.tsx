"use client";

import UploadDialog from "@/components/records/upload-dialog";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import {
  RECORD_CATEGORIES,
  RECORD_FORMATS,
  RECORD_UPLOADERS,
  formatSize,
  recordDate,
  recordDateTime,
  type RecordDoc,
  type RecordList,
} from "@/lib/records";
import { RecordOpenError, openRecord, saveBlob } from "@/lib/records-client";
import type { ListParams } from "@/lib/list-state";
import { cn } from "@/lib/utils";
import RecordViewer from "@/components/records/record-viewer";
import {
  DeleteDialog,
  MoveDialog,
  RecordRowMenu,
  RemoveDialog,
  RenameDialog,
  type RecordAction,
} from "@/components/records/record-actions";
import Badge from "@/components/ui/badge";
import DateField from "@/components/ui/date-field";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";
import Select from "@/components/ui/select";

const FORMAT_TABS = [
  [null, "ADMIN_RECORDS_TAB_ALL"],
  ["Document", "ADMIN_RECORDS_TAB_DOCUMENTS"],
  ["Image", "ADMIN_RECORDS_TAB_IMAGES"],
] as const;
const pick = <T extends string>(value: string | null, allowed: readonly T[]) =>
  allowed.includes(value as T) ? (value as T) : null;

/**
 * Records tab of the patient details (ADM-111, ADM-112, ADM-113): the patient's documents
 * with tiles, search, tabs and filters (all in the URL), server paging, View and Download.
 * Upload and the row menu come with their own tasks.
 */
function ActionDialogFor({
  kind,
  ...props
}: {
  kind: RecordAction;
  row: RecordDoc;
  onClose: () => void;
  onDone: () => void;
}) {
  return kind === "rename" ? (
    <RenameDialog {...props} />
  ) : kind === "move" ? (
    <MoveDialog {...props} />
  ) : kind === "delete" ? (
    <DeleteDialog {...props} />
  ) : (
    <RemoveDialog {...props} />
  );
}

export default function RecordsTab({
  canManage = false,
  canUpload = false,
  patientId,
}: {
  patientId: string;
  /** `document.upload`: the + Upload document button. The ERP decides again on every call. */
  canUpload?: boolean;
  /** `document.manage`: the row menu (rename, move, delete or remove). The ERP decides again on every call. */
  canManage?: boolean;
}) {
  const { getUiLabel: t } = useUiLabels();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const category = pick(search.get("rtype"), RECORD_CATEGORIES);
  const format = pick(search.get("rformat"), RECORD_FORMATS);
  const by = pick(search.get("rby"), RECORD_UPLOADERS);
  const from = search.get("rfrom") ?? "";
  const to = search.get("rto") ?? "";
  const q = search.get("q") ?? "";
  const rangeBad = Boolean(from && to && from > to);
  const filtered = Boolean(category || format || by || from || to || q);

  const [data, setData] = useState<RecordList | null>(null);
  const [tiles, setTiles] = useState<RecordList["tiles"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [action, setAction] = useState<{
    kind: RecordAction;
    row: RecordDoc;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState<string | null>(null);
  const [text, setText] = useState(q);
  const latest = useRef(0);
  const last = useRef<ListParams | null>(null);

  const setParams = useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(search.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, search],
  );

  // Search waits 300 ms after the last key and goes in the URL as `q`.
  useEffect(() => {
    if (text.trim() === q) return;
    const go = setTimeout(() => setParams({ q: text.trim() || null }), 300);
    return () => clearTimeout(go);
  }, [text, q, setParams]);

  const load = useCallback(
    async (params: ListParams) => {
      last.current = params;
      if (rangeBad) {
        setData(null);
        setLoading(false);
        return;
      }
      const ticket = ++latest.current;
      setLoading(true);
      try {
        const { data: result } = await apiRequest<RecordList>(
          `/api/patients/${encodeURIComponent(patientId)}/records`,
          {
            params: {
              category: category ?? undefined,
              format: format ?? undefined,
              uploadedBy: by ?? undefined,
              search: q || undefined,
              dateFrom: from || undefined,
              dateTo: to || undefined,
              page: params.page,
              pageSize: params.size,
            },
          },
        );
        if (ticket !== latest.current) return;
        setData(result);
        setTiles(result.tiles);
        setError(null);
      } catch (failure) {
        if (ticket !== latest.current) return;
        setData(null);
        setError(failure);
      } finally {
        if (ticket === latest.current) setLoading(false);
      }
    },
    [patientId, category, format, by, q, from, to, rangeBad],
  );
  const onParamsChange = useCallback(
    (params: ListParams) => void load(params),
    [load],
  );
  const reload = () => last.current && void load(last.current);
  const afterAction = () => {
    setAction(null);
    reload();
  };

  const download = async (row: RecordDoc) => {
    setDownloadFailed(null);
    try {
      const file = await openRecord(row.id, "download");
      saveBlob(file.blob, file.fileName);
    } catch (failure) {
      setDownloadFailed(
        failure instanceof RecordOpenError && failure.kind === "gone"
          ? t("ADMIN_RECORDS_UNAVAILABLE_ERROR")
          : t("ADMIN_RECORDS_OPEN_ERROR"),
      );
    }
  };

  const uploader = (r: RecordDoc) =>
    r.source === "app"
      ? t("ADMIN_RECORDS_SOURCE_PATIENT_LABEL")
      : r.source === "system"
        ? t("ADMIN_RECORDS_SOURCE_SYSTEM_LABEL")
        : r.uploadedBy;

  const columns: ListColumn<RecordDoc>[] = [
    {
      id: "name",
      header: "ADMIN_RECORDS_NAME_COLUMN",
      cell: (r) => (
        <span className="flex items-center gap-2">
          <span className="font-medium">{r.name}</span>
          {r.removed ? (
            <Badge variant="warning">
              {t("ADMIN_RECORDS_DELETED_BY_PATIENT_BADGE")}
            </Badge>
          ) : null}
          <Badge variant="neutral">
            {t(
              r.format === "Image"
                ? "ADMIN_RECORDS_IMAGE_BADGE"
                : "ADMIN_RECORDS_PDF_BADGE",
            )}
          </Badge>
        </span>
      ),
    },
    {
      id: "category",
      header: "ADMIN_RECORDS_CATEGORY_COLUMN",
      cell: (r) => (
        <span className="grid">
          <span>{r.category}</span>
          {r.documentType ? (
            <span className="text-xs text-muted-foreground">
              {r.documentType}
            </span>
          ) : null}
        </span>
      ),
    },
    { id: "by", header: "ADMIN_RECORDS_UPLOADED_BY_COLUMN", cell: uploader },
    {
      id: "date",
      header: "ADMIN_RECORDS_DATE_COLUMN",
      cell: (r) => (
        <time dateTime={r.uploadedAt} title={recordDateTime(r.uploadedAt)}>
          {recordDate(r.uploadedAt)}
        </time>
      ),
    },
    {
      id: "note",
      header: "ADMIN_RECORDS_NOTE_COLUMN",
      cell: (r) =>
        r.note ? <span className="line-clamp-2">{r.note}</span> : "-",
    },
    {
      id: "size",
      header: "ADMIN_RECORDS_SIZE_COLUMN",
      cell: (r) => formatSize(r.size),
    },
    {
      id: "seen",
      header: "ADMIN_RECORDS_SEEN_COLUMN",
      cell: (r) =>
        r.source !== "app" ? null : r.seen ? (
          t("ADMIN_RECORDS_SEEN_BY_LABEL", {
            name: r.seenBy ?? t("ADMIN_LOGCALL_BY_STAFF"),
          })
        ) : (
          <Badge variant="info">{t("ADMIN_RECORDS_SEEN_NEW_BADGE")}</Badge>
        ),
    },
    {
      id: "actions",
      header: "ADMIN_RECORDS_ACTIONS_COLUMN",
      cell: (r) => (
        <span className="flex gap-2">
          <LabelButton
            aria-label={`${t("ADMIN_RECORDS_VIEW_BUTTON")} ${r.name}`}
            labelKey="ADMIN_RECORDS_VIEW_BUTTON"
            onClick={() => setViewing(r.id)}
            type="button"
            variant="outline"
          />
          <LabelButton
            aria-label={`${t("ADMIN_RECORDS_DOWNLOAD_BUTTON")} ${r.name}`}
            labelKey="ADMIN_RECORDS_DOWNLOAD_BUTTON"
            onClick={() => void download(r)}
            type="button"
            variant="outline"
          />
          {canManage ? (
            <RecordRowMenu
              onChoose={(a) => setAction({ kind: a, row: r })}
              row={r}
            />
          ) : null}
        </span>
      ),
    },
  ];

  const noDocuments =
    !loading && !error && !filtered && data !== null && data.total === 0;
  const tileList = [
    ["ADMIN_RECORDS_TILE_PRESCRIPTIONS", tiles?.prescriptions],
    ["ADMIN_RECORDS_TILE_REPORTS", tiles?.reports],
    ["ADMIN_RECORDS_TILE_BILLS", tiles?.bills],
    ["ADMIN_RECORDS_TILE_NEW_FROM_PATIENT", tiles?.newFromPatient],
  ] as const;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{t("PATIENT_RECORDS_TITLE")}</h2>
        {canUpload ? (
          <LabelButton
            labelKey="ADMIN_RECORDS_UPLOAD_BUTTON"
            onClick={() => setUploading(true)}
            type="button"
          />
        ) : null}
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        {tileList.map(([label, count]) => (
          <li className="rounded-lg border p-3" key={label}>
            <span className="text-2xl font-semibold">{count ?? "-"}</span>
            <span className="block text-sm text-muted-foreground">
              {t(label)}
            </span>
          </li>
        ))}
      </ul>
      <div
        aria-label={t("ADMIN_RECORDS_TABS_ARIA")}
        className="flex gap-1 border-b"
        role="tablist"
      >
        {FORMAT_TABS.map(([value, label]) => (
          <button
            aria-selected={format === value}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              format === value
                ? "border-primary font-medium"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
            key={label}
            onClick={() => setParams({ rformat: value })}
            role="tab"
            type="button"
          >
            {t(label)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Input
          aria-label={t("ADMIN_RECORDS_SEARCH_PLACEHOLDER")}
          className="w-56"
          maxLength={140}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("ADMIN_RECORDS_SEARCH_PLACEHOLDER")}
          type="search"
          value={text}
        />
        <label className="grid gap-1 text-sm">
          {t("ADMIN_RECORDS_FILTER_TYPE_LABEL")}
          <Select
            onChange={(e) => setParams({ rtype: e.target.value || null })}
            value={category ?? ""}
          >
            <option value="">{t("ADMIN_RECORDS_TAB_ALL")}</option>
            <option value="Prescriptions">
              {t("ADMIN_RECORDS_TILE_PRESCRIPTIONS")}
            </option>
            <option value="Reports">{t("ADMIN_RECORDS_TILE_REPORTS")}</option>
            <option value="Bills">{t("ADMIN_RECORDS_TILE_BILLS")}</option>
          </Select>
        </label>
        <label className="grid gap-1 text-sm">
          {t("ADMIN_RECORDS_FILTER_FORMAT_LABEL")}
          <Select
            onChange={(e) => setParams({ rformat: e.target.value || null })}
            value={format ?? ""}
          >
            <option value="">{t("ADMIN_RECORDS_TAB_ALL")}</option>
            <option value="Image">{t("ADMIN_RECORDS_IMAGE_BADGE")}</option>
            <option value="Document">{t("ADMIN_RECORDS_TAB_DOCUMENTS")}</option>
          </Select>
        </label>
        <label className="grid gap-1 text-sm">
          {t("ADMIN_RECORDS_FILTER_UPLOADED_BY_LABEL")}
          <Select
            onChange={(e) => setParams({ rby: e.target.value || null })}
            value={by ?? ""}
          >
            <option value="">{t("ADMIN_RECORDS_FILTER_ANYONE_OPTION")}</option>
            <option value="clinic">
              {t("ADMIN_RECORDS_FILTER_CLINIC_OPTION")}
            </option>
            <option value="patient">
              {t("ADMIN_RECORDS_FILTER_PATIENT_OPTION")}
            </option>
          </Select>
        </label>
        <DateField
          label={t("ADMIN_RECORDS_FILTER_FROM_LABEL")}
          onChange={(iso) => setParams({ rfrom: iso || null })}
          value={from}
        />
        <DateField
          label={t("ADMIN_RECORDS_FILTER_TO_LABEL")}
          onChange={(iso) => setParams({ rto: iso || null })}
          value={to}
        />
        {filtered ? (
          <LabelButton
            labelKey="ADMIN_RECORDS_CLEAR_BUTTON"
            onClick={() => {
              setText("");
              setParams({
                q: null,
                rtype: null,
                rformat: null,
                rby: null,
                rfrom: null,
                rto: null,
              });
            }}
            type="button"
            variant="outline"
          />
        ) : null}
      </div>
      {rangeBad ? (
        <p className="text-sm text-destructive" role="alert">
          {t("ADMIN_RECORDS_DATE_RANGE_ERROR")}
        </p>
      ) : null}
      {downloadFailed ? (
        <p className="text-sm text-destructive" role="alert">
          {downloadFailed}
        </p>
      ) : null}
      <ListScreen
        columns={columns}
        defaultSort={{ id: "date", dir: "desc" }}
        emptyKey={
          noDocuments ? "ADMIN_RECORDS_EMPTY" : "ADMIN_RECORDS_NO_MATCH_EMPTY"
        }
        error={error}
        getId={(r) => r.id}
        getName={(r) => r.name}
        getRowId={(r) => r.id}
        hideSearch
        loading={loading}
        onParamsChange={onParamsChange}
        onRetry={reload}
        rows={data?.rows ?? []}
        total={data?.total ?? 0}
      />
      {uploading ? (
        <UploadDialog
          onClose={() => setUploading(false)}
          onDone={() => {
            setUploading(false);
            reload();
          }}
          patientId={patientId}
        />
      ) : null}
      {action ? (
        <ActionDialogFor
          kind={action.kind}
          onClose={() => setAction(null)}
          onDone={afterAction}
          row={action.row}
        />
      ) : null}
      {viewing ? (
        <RecordViewer
          documentId={viewing}
          onClose={() => setViewing(null)}
          onOpened={reload}
        />
      ) : null}
    </div>
  );
}
