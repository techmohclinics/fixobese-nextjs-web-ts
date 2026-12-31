import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import RouteGate from "@/components/shell/route-gate";
import TrainerExerciseLibrary from "@/components/trainer/trainer-exercise-library";
import { can } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "TRAINER_LIBRARY_TITLE") };
}

export default function Page() {
  return (
    <RouteGate route="/exercise-library">
      {({ me }) => {
        if (!can(me, "exercise_library.view")) redirect("/home");
        return (
          <TrainerExerciseLibrary
            canAdd={can(me, "exercise.add")}
            trainerName={me.user.full_name}
          />
        );
      }}
    </RouteGate>
  );
}
