import {
  Activity,
  BarChart3,
  Calendar,
  CalendarDays,
  Circle,
  ClipboardList,
  Clock,
  Dumbbell,
  FileText,
  FlaskConical,
  Flag,
  Heart,
  Home,
  NotebookText,
  Pill,
  Tablets,
  Users,
  type LucideIcon,
} from "lucide-react";

/** Menu icons per nav item id (Figma uses Phosphor; these are the closest Lucide matches). */
const NAV_ICONS: Record<string, LucideIcon> = {
  today: Home,
  "my-patients": Users,
  consultations: Calendar,
  prescribe: Pill,
  "wellbeing-flags": Flag,
  referrals: ClipboardList,
  medications: Pill,
  "dosage-forms": Tablets,
  "prescription-dosage": NotebookText,
  "prescription-duration": Clock,
  "lab-tests": FlaskConical,
  "diet-tracking": BarChart3,
  "macro-targets": Activity,
  "diet-plans": FileText,
  "diet-templates": Heart,
  "plan-builder": Dumbbell,
  "exercise-library": Dumbbell,
  "weekly-availability": Clock,
  "session-dates": CalendarDays,
};

export default function NavIcon({ id }: { id: string }) {
  const Icon = NAV_ICONS[id] ?? Circle;
  return <Icon aria-hidden="true" className="size-5 shrink-0" />;
}
