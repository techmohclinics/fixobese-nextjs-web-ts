import RouteGate from "@/components/shell/route-gate";
import ExerciseLibrary from "@/components/masters/exercise-library";

// Exercises, Body parts and Workout focus masters (ADM-092 to ADM-095); `masters.exercises` opens it.
export default function Page() {
  return (
    <RouteGate route="/exercise-masters">
      <ExerciseLibrary />
    </RouteGate>
  );
}
