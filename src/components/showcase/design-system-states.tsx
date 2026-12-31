"use client";

import { useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { useConfirm, type ConfirmResult } from "@/providers/confirm-provider";
import { useToast } from "@/providers/toast-provider";
import {
  BarChartWithTarget,
  Button,
  Checkbox,
  DatePicker,
  Drawer,
  EmptyState,
  FileUpload,
  InlineFeedback,
  LineChartWithTarget,
  Pager,
  PasswordField,
  Ring,
  SegmentedControl,
  SelectField,
  Separator,
  SkeletonCard,
  SkeletonChart,
  SkeletonTable,
  Sparkline,
  SortableTableHead,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  TextField,
  TextareaField,
  Timeline,
} from "@/components/ui";
import type { PageSize, SortDirection } from "@/components/ui";
import type { SelectedFile } from "@/components/ui/file-upload";

function Section({
  children,
  id,
  title,
}: {
  children: React.ReactNode;
  id: string;
  title: string;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="scroll-mt-8" id={id}>
      <div className="mb-4 flex items-center gap-3">
        <h2
          className="font-heading text-section-title font-semibold"
          id={`${id}-title`}
        >
          {title}
        </h2>
        <Separator className="flex-1" />
      </div>
      {children}
    </section>
  );
}

const chartData = [
  { label: "Mon", value: 1500 },
  { label: "Tue", value: 1700 },
  { label: "Wed", value: null },
  { label: "Thu", value: 1450 },
  { label: "Fri", value: 1651 },
  { label: "Sat", value: 1320 },
  { label: "Sun", value: 1580 },
];

/** Showcase sections for the FND-004 components and their states. */
export default function DesignSystemStates() {
  const { getUiLabel } = useUiLabels();
  const confirm = useConfirm();
  const { toast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [answer, setAnswer] = useState<ConfirmResult | null>(null);
  const [days, setDays] = useState(15);
  const [pageSize, setPageSize] = useState<PageSize>(20);
  const [direction, setDirection] = useState<SortDirection>("desc");
  const [file, setFile] = useState<SelectedFile | null>(null);

  return (
    <>
      <Section id="ds-forms" title={getUiLabel("SHOWCASE_DS_FORMS_TITLE")}>
        <div className="grid gap-5 md:grid-cols-2">
          <TextField
            errorMessage={getUiLabel("SHOWCASE_DS_NAME_ERROR")}
            labelKey="SHOWCASE_DS_NAME_LABEL"
            placeholderKey="SHOWCASE_DS_NAME_PLACEHOLDER"
            required
          />
          <PasswordField
            labelKey="COMMON_FIELD_PASSWORD_LABEL"
            placeholderKey="COMMON_FIELD_PASSWORD_PLACEHOLDER"
            required
          />
          <SelectField labelKey="SHOWCASE_DS_PLAN_LABEL" required>
            <option value="a">{getUiLabel("SHOWCASE_DS_PLAN_LABEL")}</option>
          </SelectField>
          <TextareaField
            labelKey="SHOWCASE_DS_NOTES_LABEL"
            placeholderKey="SHOWCASE_DS_NOTES_PLACEHOLDER"
          />
          <DatePicker
            label={getUiLabel("SHOWCASE_DS_DATE_LABEL")}
            max="2030-12-31"
            min="2020-01-01"
          />
          <Checkbox
            errorMessage={getUiLabel("SHOWCASE_DS_TERMS_ERROR")}
            label={getUiLabel("SHOWCASE_DS_TERMS_LABEL")}
          />
        </div>
      </Section>

      <Section
        id="ds-segmented"
        title={getUiLabel("SHOWCASE_DS_SEGMENT_TITLE")}
      >
        <SegmentedControl
          ariaLabel={getUiLabel("SHOWCASE_DS_SEGMENT_ARIA")}
          onChange={setDays}
          options={[7, 15, 30].map((value) => ({ value, label: value }))}
          value={days}
        />
      </Section>

      <Section id="ds-table" title={getUiLabel("SHOWCASE_DS_TABLE_TITLE")}>
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <SortableTableHead direction="none" onSort={() => undefined}>
                  {getUiLabel("SHOWCASE_DS_COL_NAME")}
                </SortableTableHead>
                <SortableTableHead
                  direction={direction}
                  onSort={() =>
                    setDirection((current) =>
                      current === "desc" ? "asc" : "desc",
                    )
                  }
                >
                  {getUiLabel("SHOWCASE_DS_COL_UPDATED")}
                </SortableTableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow onRowClick={() => undefined}>
                <TableCell>{getUiLabel("SHOWCASE_DS_ROW_ONE")}</TableCell>
                <TableCell>2026-01-05</TableCell>
              </TableRow>
              <TableRow onRowClick={() => undefined}>
                <TableCell>{getUiLabel("SHOWCASE_DS_ROW_TWO")}</TableCell>
                <TableCell>2026-01-04</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <Pager count={2} onChange={setPageSize} total={2} value={pageSize} />
        </div>
      </Section>

      <Section
        id="ds-overlays"
        title={getUiLabel("SHOWCASE_DS_OVERLAYS_TITLE")}
      >
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => setDrawerOpen(true)} variant="outline">
            {getUiLabel("SHOWCASE_DS_OPEN_DRAWER")}
          </Button>
          <Drawer
            onOpenChange={setDrawerOpen}
            open={drawerOpen}
            title={getUiLabel("SHOWCASE_DS_DRAWER_TITLE")}
          >
            <p className="text-sm text-muted-foreground">
              {getUiLabel("SHOWCASE_DS_DRAWER_BODY")}
            </p>
          </Drawer>
          <Button
            onClick={async () =>
              setAnswer(
                await confirm({
                  destructive: true,
                  messageKey: "SHOWCASE_DS_CONFIRM_BODY",
                  titleKey: "SHOWCASE_DS_CONFIRM_TITLE",
                }),
              )
            }
            variant="destructive"
          >
            {getUiLabel("SHOWCASE_DS_OPEN_CONFIRM")}
          </Button>
          {answer ? (
            <span className="text-sm text-muted-foreground">
              {getUiLabel("SHOWCASE_DS_CONFIRM_RESULT", { result: answer })}
            </span>
          ) : null}
          <Button
            onClick={() =>
              toast({ message: getUiLabel("SHOWCASE_DS_TOAST_INFO_TEXT") })
            }
            variant="secondary"
          >
            {getUiLabel("SHOWCASE_DS_TOAST_INFO")}
          </Button>
          <Button
            onClick={() =>
              toast({
                message: getUiLabel("SHOWCASE_DS_TOAST_ERROR_TEXT"),
                tone: "error",
              })
            }
            variant="secondary"
          >
            {getUiLabel("SHOWCASE_DS_TOAST_ERROR")}
          </Button>
        </div>
        <InlineFeedback className="mt-4" tone="error">
          {getUiLabel("SHOWCASE_DS_INLINE_TEXT")}
        </InlineFeedback>
      </Section>

      <Section id="ds-upload" title={getUiLabel("SHOWCASE_DS_UPLOAD_TITLE")}>
        <div className="grid gap-5 md:grid-cols-2">
          <FileUpload
            file={file}
            label={getUiLabel("SHOWCASE_DS_UPLOAD_LABEL")}
            onRemove={() => setFile(null)}
            onSelect={([first]) =>
              setFile({ name: first.name, size: first.size })
            }
          />
          <FileUpload
            error={getUiLabel("SHOWCASE_DS_UPLOAD_ERROR")}
            file={null}
            label={getUiLabel("SHOWCASE_DS_UPLOAD_LABEL")}
            onRemove={() => undefined}
            onSelect={() => undefined}
          />
        </div>
      </Section>

      <Section id="ds-charts" title={getUiLabel("SHOWCASE_DS_CHARTS_TITLE")}>
        <div className="grid gap-5 lg:grid-cols-2">
          <LineChartWithTarget
            data={chartData}
            target={1500}
            titleKey="SHOWCASE_DS_CHART_CALORIES"
            unit={getUiLabel("SHOWCASE_DS_UNIT_KCAL")}
          />
          <BarChartWithTarget
            data={chartData}
            target={1500}
            titleKey="SHOWCASE_DS_CHART_BARS"
            unit={getUiLabel("SHOWCASE_DS_UNIT_KCAL")}
          />
          <LineChartWithTarget data={[]} titleKey="SHOWCASE_DS_CHART_WEIGHT" />
          <LineChartWithTarget
            data={[]}
            loading
            titleKey="SHOWCASE_DS_CHART_WEIGHT"
          />
          <div className="flex flex-wrap items-center gap-6">
            <Ring done={0} total={4} />
            <Ring done={2} total={4} />
            <Ring done={4} total={4} />
            <Sparkline values={[3, 5, null, 4, 6]} />
            <Sparkline values={[]} />
          </div>
        </div>
      </Section>

      <Section id="ds-states" title={getUiLabel("SHOWCASE_DS_LOADING_TITLE")}>
        <div className="grid gap-5 md:grid-cols-2">
          <SkeletonTable />
          <SkeletonCard />
          <SkeletonChart />
          <EmptyState title={getUiLabel("COMMON_EMPTY_TITLE")} />
          <Timeline
            ariaLabel={getUiLabel("COMMON_TIMELINE_ARIA")}
            items={[
              {
                actor: getUiLabel("SHOWCASE_DS_ACTOR"),
                description: getUiLabel("SHOWCASE_DS_DETAIL"),
                timestamp: "2026-01-05 10:30",
                title: getUiLabel("SHOWCASE_DS_ACTION_ONE"),
              },
              {
                actor: getUiLabel("SHOWCASE_DS_ACTOR"),
                timestamp: "2026-01-04 09:12",
                title: getUiLabel("SHOWCASE_DS_ACTION_TWO"),
              },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
