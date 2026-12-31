"use client";

import Link from "@/components/ui/app-link";
import { useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import DesignSystemStates from "@/components/showcase/design-system-states";
import {
  Alert,
  Avatar,
  AvatarFallback,
  BarChart,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Chip,
  DateField,
  Dropdown,
  Radio,
  DatePicker,
  DateRangePicker,
  Dialog,
  DonutChart,
  EmptyState,
  Field,
  FieldLabel,
  Input,
  LineChart,
  Loader,
  Progress,
  RangePicker,
  Select,
  Separator,
  Skeleton,
  Switch,
  Tabs,
  Tag,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Timeline,
  Textarea,
} from "@/components/ui";

function ShowcaseSection({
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

export default function ComponentShowcase() {
  const { getUiLabel } = useUiLabels();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [archived, setArchived] = useState(false);
  const [reminders, setReminders] = useState(true);
  const [appointmentDate, setAppointmentDate] = useState("");
  const [clinic, setClinic] = useState("");
  const [slot, setSlot] = useState("morning");
  const [birthDate, setBirthDate] = useState("");
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");
  const [duration, setDuration] = useState(30);
  const [showPriorityTag, setShowPriorityTag] = useState(true);

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-10 text-foreground sm:px-8 lg:py-14">
      <header className="grid gap-4">
        <Link
          className="w-fit text-sm font-medium text-primary hover:underline"
          href="/"
        >
          {getUiLabel("AUTH_BACK_TO_SIGN_IN")}
        </Link>
        <div className="max-w-3xl">
          <p className="mb-3 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
            {getUiLabel("SHOWCASE_EYEBROW")}
          </p>
          <h1 className="font-heading text-display font-semibold">
            {getUiLabel("SHOWCASE_TITLE")}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
            {getUiLabel("SHOWCASE_DESCRIPTION")}
          </p>
        </div>
      </header>

      <ShowcaseSection
        id="typography"
        title={getUiLabel("SHOWCASE_SECTION_TYPOGRAPHY")}
      >
        <Card>
          <CardContent className="grid gap-7 p-6 sm:p-8">
            <div>
              <p className="mb-2 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                {getUiLabel("SHOWCASE_TYPE_DISPLAY")}
              </p>
              <p className="max-w-4xl font-heading text-display font-semibold">
                {getUiLabel("SHOWCASE_TYPO_DISPLAY")}
              </p>
            </div>
            <div className="grid gap-5 border-t pt-6 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  {getUiLabel("SHOWCASE_TYPE_PAGE_TITLE")}
                </p>
                <p className="font-heading text-page-title font-semibold">
                  {getUiLabel("SHOWCASE_TYPO_HEADING")}
                </p>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  {getUiLabel("SHOWCASE_TYPE_SECTION_TITLE")}
                </p>
                <p className="font-heading text-section-title font-semibold">
                  {getUiLabel("SHOWCASE_TYPO_SUBHEADING")}
                </p>
              </div>
            </div>
            <Separator />
            <div className="grid gap-4 sm:grid-cols-3">
              <p className="text-base leading-7 text-foreground">
                {getUiLabel("SHOWCASE_TYPO_BODY")}
              </p>
              <p className="text-sm leading-6 text-muted-foreground">
                {getUiLabel("SHOWCASE_TYPO_META")}
              </p>
              <p className="font-mono text-sm text-accent-foreground">
                {getUiLabel("SHOWCASE_TYPO_MONO")}
              </p>
            </div>
          </CardContent>
        </Card>
      </ShowcaseSection>

      <ShowcaseSection
        id="buttons"
        title={getUiLabel("SHOWCASE_SECTION_BUTTONS")}
      >
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 p-6">
            <Button>{getUiLabel("SHOWCASE_BUTTON_PRIMARY")}</Button>
            <Button variant="secondary">
              {getUiLabel("SHOWCASE_BUTTON_SECONDARY")}
            </Button>
            <Button variant="outline">
              {getUiLabel("SHOWCASE_BUTTON_OUTLINE")}
            </Button>
            <Button variant="ghost">
              {getUiLabel("SHOWCASE_BUTTON_GHOST")}
            </Button>
            <Button variant="destructive">
              {getUiLabel("SHOWCASE_BUTTON_DANGER")}
            </Button>
            <Button variant="link">{getUiLabel("SHOWCASE_BUTTON_LINK")}</Button>
            <Button size="sm" variant="outline">
              {getUiLabel("SHOWCASE_BUTTON_SMALL")}
            </Button>
            <Button size="lg">{getUiLabel("SHOWCASE_BUTTON_LARGE")}</Button>
            <Button size="xl">{getUiLabel("SHOWCASE_BUTTON_XL")}</Button>
            <Button isLoading>{getUiLabel("SHOWCASE_BUTTON_LOADING")}</Button>
            <Button disabled>{getUiLabel("SHOWCASE_BUTTON_PRIMARY")}</Button>
          </CardContent>
        </Card>
      </ShowcaseSection>

      <ShowcaseSection
        id="fields"
        title={getUiLabel("SHOWCASE_SECTION_FIELDS")}
      >
        <Card>
          <CardContent className="grid gap-6 p-6 md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="showcase-patient">
                {getUiLabel("SHOWCASE_FIELD_LABEL")}
              </FieldLabel>
              <Input
                id="showcase-patient"
                placeholder={getUiLabel("SHOWCASE_FIELD_PLACEHOLDER")}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="showcase-status">
                {getUiLabel("SHOWCASE_SELECT_LABEL")}
              </FieldLabel>
              <Select defaultValue="" id="showcase-status">
                <option disabled value="">
                  {getUiLabel("SHOWCASE_SELECT_PLACEHOLDER")}
                </option>
                <option value="scheduled">
                  {getUiLabel("SHOWCASE_SELECT_SCHEDULED")}
                </option>
                <option value="completed">
                  {getUiLabel("SHOWCASE_SELECT_COMPLETED")}
                </option>
              </Select>
            </Field>
            <Field className="md:col-span-2">
              <FieldLabel htmlFor="showcase-note">
                {getUiLabel("SHOWCASE_TEXTAREA_LABEL")}
              </FieldLabel>
              <Textarea
                id="showcase-note"
                placeholder={getUiLabel("SHOWCASE_TEXTAREA_PLACEHOLDER")}
              />
            </Field>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center md:col-span-2">
              <Checkbox
                checked={archived}
                label={getUiLabel("SHOWCASE_CHECKBOX_LABEL")}
                onChange={(event) => setArchived(event.target.checked)}
              />
              <Radio
                checked={slot === "morning"}
                label={getUiLabel("SHOWCASE_RADIO_A")}
                name="showcase-slot"
                onChange={() => setSlot("morning")}
              />
              <Radio
                checked={slot === "evening"}
                label={getUiLabel("SHOWCASE_RADIO_B")}
                name="showcase-slot"
                onChange={() => setSlot("evening")}
              />
              <Switch
                checked={reminders}
                label={getUiLabel("SHOWCASE_SWITCH_LABEL")}
                onChange={(event) => setReminders(event.target.checked)}
              />
            </div>
          </CardContent>
        </Card>
      </ShowcaseSection>

      <ShowcaseSection
        id="pickers"
        title={getUiLabel("SHOWCASE_SECTION_PICKERS")}
      >
        <Card>
          <CardContent className="grid gap-6 p-6 lg:grid-cols-2">
            <DatePicker
              label={getUiLabel("SHOWCASE_DATE_LABEL")}
              onChange={(event) => setAppointmentDate(event.target.value)}
              value={appointmentDate}
            />
            <DateField
              label={getUiLabel("SHOWCASE_DATE_LABEL")}
              onChange={setBirthDate}
              value={birthDate}
            />
            <div className="grid gap-2">
              <span className="text-sm font-medium">
                {getUiLabel("SHOWCASE_DROPDOWN_LABEL")}
              </span>
              <Dropdown
                aria-label={getUiLabel("SHOWCASE_DROPDOWN_LABEL")}
                onChange={(value) => setClinic(value as string)}
                options={[
                  { value: "a", label: getUiLabel("SHOWCASE_DROPDOWN_A") },
                  { value: "b", label: getUiLabel("SHOWCASE_DROPDOWN_B") },
                ]}
                value={clinic}
              />
            </div>
            <RangePicker
              label={getUiLabel("SHOWCASE_RANGE_LABEL")}
              max={90}
              min={15}
              onChange={(event) => setDuration(Number(event.target.value))}
              step={15}
              value={duration}
              valueLabel={getUiLabel("SHOWCASE_RANGE_VALUE", {
                value: duration,
              })}
            />
            <DateRangePicker
              endLabel={getUiLabel("SHOWCASE_DATE_END_LABEL")}
              endValue={rangeEnd}
              onEndChange={setRangeEnd}
              onStartChange={setRangeStart}
              startLabel={getUiLabel("SHOWCASE_DATE_START_LABEL")}
              startValue={rangeStart}
            />
          </CardContent>
        </Card>
      </ShowcaseSection>

      <ShowcaseSection
        id="navigation"
        title={getUiLabel("SHOWCASE_SECTION_NAVIGATION")}
      >
        <Card>
          <CardContent className="grid gap-7 p-6">
            <Breadcrumb
              items={[
                {
                  href: "/",
                  label: getUiLabel("SHOWCASE_BREADCRUMB_DASHBOARD"),
                },
                {
                  href: "/components#table",
                  label: getUiLabel("SHOWCASE_BREADCRUMB_PATIENTS"),
                },
                { label: getUiLabel("SHOWCASE_BREADCRUMB_CURRENT") },
              ]}
              label={getUiLabel("SHOWCASE_BREADCRUMB_LABEL")}
            />
            <Tabs
              ariaLabel={getUiLabel("SHOWCASE_TABS_LABEL")}
              tabs={[
                {
                  value: "overview",
                  label: getUiLabel("SHOWCASE_TAB_OVERVIEW"),
                  content: (
                    <p className="rounded-lg border bg-card p-4 text-sm leading-6 text-muted-foreground">
                      {getUiLabel("SHOWCASE_TAB_OVERVIEW_CONTENT")}
                    </p>
                  ),
                },
                {
                  value: "activity",
                  label: getUiLabel("SHOWCASE_TAB_ACTIVITY"),
                  content: (
                    <p className="rounded-lg border bg-card p-4 text-sm leading-6 text-muted-foreground">
                      {getUiLabel("SHOWCASE_TAB_ACTIVITY_CONTENT")}
                    </p>
                  ),
                },
                {
                  value: "settings",
                  label: getUiLabel("SHOWCASE_TAB_SETTINGS"),
                  content: (
                    <p className="rounded-lg border bg-card p-4 text-sm leading-6 text-muted-foreground">
                      {getUiLabel("SHOWCASE_TAB_SETTINGS_CONTENT")}
                    </p>
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>
      </ShowcaseSection>

      <ShowcaseSection id="chips" title={getUiLabel("SHOWCASE_SECTION_CHIPS")}>
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 p-6">
            <Chip>{getUiLabel("SHOWCASE_CHIP_SPECIALTY")}</Chip>
            <Chip variant="outline">
              {getUiLabel("SHOWCASE_CHIP_FOLLOW_UP")}
            </Chip>
            <Chip variant="success">
              {getUiLabel("SHOWCASE_STATUS_ACTIVE")}
            </Chip>
            <Chip variant="warning">
              {getUiLabel("SHOWCASE_STATUS_PENDING")}
            </Chip>
            {showPriorityTag ? (
              <Tag
                onRemove={() => setShowPriorityTag(false)}
                removeLabel={getUiLabel("SHOWCASE_TAG_REMOVE")}
              >
                {getUiLabel("SHOWCASE_TAG_PRIORITY")}
              </Tag>
            ) : null}
          </CardContent>
        </Card>
      </ShowcaseSection>

      <ShowcaseSection
        id="surfaces"
        title={getUiLabel("SHOWCASE_SECTION_SURFACES")}
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="grid gap-1.5">
                  <CardTitle>{getUiLabel("SHOWCASE_CARD_TITLE")}</CardTitle>
                  <CardDescription>
                    {getUiLabel("SHOWCASE_CARD_DESCRIPTION")}
                  </CardDescription>
                </div>
                <Avatar>
                  <AvatarFallback>
                    {getUiLabel("SHOWCASE_AVATAR_FALLBACK")}
                  </AvatarFallback>
                </Avatar>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                {getUiLabel("SHOWCASE_CARD_CONTENT")}
              </p>
              <Badge variant="success">
                {getUiLabel("SHOWCASE_STATUS_ACTIVE")}
              </Badge>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{getUiLabel("SHOWCASE_SECTION_SURFACES")}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Badge variant="secondary">
                {getUiLabel("SHOWCASE_STATUS_PENDING")}
              </Badge>
              <Badge variant="warning">
                {getUiLabel("SHOWCASE_STATUS_ATTENTION")}
              </Badge>
              <Badge variant="outline">
                {getUiLabel("SHOWCASE_STATUS_ACTIVE")}
              </Badge>
              <Badge variant="info">{getUiLabel("SHOWCASE_STATUS_INFO")}</Badge>
              <Badge variant="destructive">
                {getUiLabel("SHOWCASE_STATUS_DANGER")}
              </Badge>
              <Badge variant="neutral">
                {getUiLabel("SHOWCASE_STATUS_NEUTRAL")}
              </Badge>
              <Badge appearance="outline" variant="success">
                {getUiLabel("SHOWCASE_STATUS_ACTIVE")}
              </Badge>
              <Badge appearance="outline" variant="destructive">
                {getUiLabel("SHOWCASE_STATUS_DANGER")}
              </Badge>
            </CardContent>
          </Card>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="table" title={getUiLabel("SHOWCASE_SECTION_TABLE")}>
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{getUiLabel("SHOWCASE_TABLE_RECORD")}</TableHead>
                <TableHead>{getUiLabel("SHOWCASE_TABLE_STATUS")}</TableHead>
                <TableHead className="text-right">
                  {getUiLabel("SHOWCASE_TABLE_UPDATED")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">
                  {getUiLabel("SHOWCASE_TABLE_ROW_ONE")}
                </TableCell>
                <TableCell>
                  <Badge variant="success">
                    {getUiLabel("SHOWCASE_STATUS_ACTIVE")}
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {getUiLabel("SHOWCASE_TABLE_DATE_ONE")}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">
                  {getUiLabel("SHOWCASE_TABLE_ROW_TWO")}
                </TableCell>
                <TableCell>
                  <Badge variant="warning">
                    {getUiLabel("SHOWCASE_STATUS_PENDING")}
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {getUiLabel("SHOWCASE_TABLE_DATE_TWO")}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Card>
      </ShowcaseSection>

      <ShowcaseSection
        id="timeline"
        title={getUiLabel("SHOWCASE_SECTION_TIMELINE")}
      >
        <Card>
          <CardContent className="p-6">
            <Timeline
              items={[
                {
                  title: getUiLabel("SHOWCASE_TIMELINE_BOOKED"),
                  description: getUiLabel(
                    "SHOWCASE_TIMELINE_BOOKED_DESCRIPTION",
                  ),
                  timestamp: getUiLabel("SHOWCASE_TIMELINE_TIME_ONE"),
                  tone: "success",
                },
                {
                  title: getUiLabel("SHOWCASE_TIMELINE_NOTE"),
                  description: getUiLabel("SHOWCASE_TIMELINE_NOTE_DESCRIPTION"),
                  timestamp: getUiLabel("SHOWCASE_TIMELINE_TIME_TWO"),
                },
                {
                  title: getUiLabel("SHOWCASE_TIMELINE_REMINDER"),
                  timestamp: getUiLabel("SHOWCASE_TIMELINE_TIME_THREE"),
                  tone: "warning",
                },
              ]}
            />
          </CardContent>
        </Card>
      </ShowcaseSection>

      <ShowcaseSection
        id="charts"
        title={getUiLabel("SHOWCASE_SECTION_CHARTS")}
      >
        <div className="grid gap-5 xl:grid-cols-2">
          <BarChart
            data={[
              { label: getUiLabel("SHOWCASE_CHART_MONDAY"), value: 18 },
              { label: getUiLabel("SHOWCASE_CHART_TUESDAY"), value: 24 },
              { label: getUiLabel("SHOWCASE_CHART_WEDNESDAY"), value: 15 },
              { label: getUiLabel("SHOWCASE_CHART_THURSDAY"), value: 28 },
              { label: getUiLabel("SHOWCASE_CHART_FRIDAY"), value: 21 },
            ]}
            title={getUiLabel("SHOWCASE_BAR_CHART_TITLE")}
          />
          <LineChart
            data={[
              { label: getUiLabel("SHOWCASE_CHART_MONDAY"), value: 12 },
              { label: getUiLabel("SHOWCASE_CHART_TUESDAY"), value: 18 },
              { label: getUiLabel("SHOWCASE_CHART_WEDNESDAY"), value: 14 },
              { label: getUiLabel("SHOWCASE_CHART_THURSDAY"), value: 24 },
              { label: getUiLabel("SHOWCASE_CHART_FRIDAY"), value: 20 },
            ]}
            title={getUiLabel("SHOWCASE_LINE_CHART_TITLE")}
          />
          <DonutChart
            className="xl:col-span-2"
            data={[
              {
                label: getUiLabel("SHOWCASE_SELECT_COMPLETED"),
                value: 18,
                tone: "success",
              },
              {
                label: getUiLabel("SHOWCASE_SELECT_SCHEDULED"),
                value: 8,
                tone: "primary",
              },
              {
                label: getUiLabel("SHOWCASE_CHART_RESCHEDULED"),
                value: 3,
                tone: "highlight",
              },
            ]}
            title={getUiLabel("SHOWCASE_DONUT_CHART_TITLE")}
          />
        </div>
      </ShowcaseSection>

      <ShowcaseSection
        id="feedback"
        title={getUiLabel("SHOWCASE_SECTION_FEEDBACK")}
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardContent className="grid gap-3 p-6">
              <Alert>{getUiLabel("SHOWCASE_ALERT_INFO")}</Alert>
              <Alert variant="success">
                {getUiLabel("SHOWCASE_ALERT_SUCCESS")}
              </Alert>
              <Alert variant="warning">
                {getUiLabel("SHOWCASE_ALERT_WARNING")}
              </Alert>
              <Alert variant="destructive">
                {getUiLabel("SHOWCASE_ALERT_ERROR")}
              </Alert>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="grid gap-6 p-6">
              <Loader label={getUiLabel("SHOWCASE_LOADER_LABEL")} />
              <div className="grid gap-2">
                <div className="flex justify-between gap-4 text-sm">
                  <span>{getUiLabel("SHOWCASE_PROGRESS_LABEL")}</span>
                  <span className="font-medium">
                    {getUiLabel("SHOWCASE_PROGRESS_VALUE")}
                  </span>
                </div>
                <Progress
                  label={getUiLabel("SHOWCASE_PROGRESS_LABEL")}
                  value={68}
                />
              </div>
              <div className="grid gap-2">
                <Skeleton className="h-4 w-2/5" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            </CardContent>
          </Card>
          <EmptyState
            action={
              <Button variant="outline">
                {getUiLabel("SHOWCASE_EMPTY_ACTION")}
              </Button>
            }
            description={getUiLabel("SHOWCASE_EMPTY_DESCRIPTION")}
            title={getUiLabel("SHOWCASE_EMPTY_TITLE")}
          />
          <Card>
            <CardContent className="flex min-h-56 items-center justify-center p-6">
              <Button onClick={() => setDialogOpen(true)}>
                {getUiLabel("SHOWCASE_DIALOG_OPEN")}
              </Button>
              <Dialog
                closeLabel={getUiLabel("SHOWCASE_DIALOG_CLOSE")}
                description={getUiLabel("SHOWCASE_DIALOG_DESCRIPTION")}
                onOpenChange={setDialogOpen}
                open={dialogOpen}
                title={getUiLabel("SHOWCASE_DIALOG_TITLE")}
              >
                <p className="text-sm leading-6 text-muted-foreground">
                  {getUiLabel("SHOWCASE_DIALOG_CONTENT")}
                </p>
              </Dialog>
            </CardContent>
          </Card>
        </div>
      </ShowcaseSection>
      <DesignSystemStates />
    </main>
  );
}
