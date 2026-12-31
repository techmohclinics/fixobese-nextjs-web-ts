"use client";

import { useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { MAX_NOTE, validQuantity, type EditItem } from "@/lib/diet-plans/edit";
import type { Food, FoodResult, Portion } from "@/lib/diet-plans/foods";
import Dialog from "@/components/ui/dialog";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import SelectField from "@/components/ui/select-field";
import TextField from "@/components/ui/text-field";

const SEARCH_DELAY_MS = 300;
const PREVIEW_DELAY_MS = 250;

type Props = {
  open: boolean;
  /** Title: the meal being added to, or the food being changed. */
  title: string;
  /** Set when changing an item: the dialog opens on its food, quantity, measure and note. */
  item: EditItem | null;
  onClose: () => void;
  onDone: (item: Omit<EditItem, "id">) => void;
};

/**
 * Add or change a food (DIE-021): search the nutrition provider (two letters or more,
 * debounced), choose a food, then a measure and a quantity, with the calories and macros
 * worked out by the ERP before anything is added. Nothing is saved here; the plan is saved
 * with Save draft. A changed item is sent to the ERP as a new item so its values are
 * worked out again.
 */
export default function AddFoodDialog({
  open,
  title,
  item,
  onClose,
  onDone,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const [typed, setTyped] = useState("");
  const [results, setResults] = useState<FoodResult[] | null>(null);
  const [searchError, setSearchError] = useState(false);
  const [food, setFood] = useState<Food | null>(null);
  const [foodError, setFoodError] = useState(false);
  const [measure, setMeasure] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState<Portion | null>(null);
  const [previewState, setPreviewState] = useState<
    "idle" | "loading" | "error"
  >("idle");
  const searchTicket = useRef(0);
  const previewTicket = useRef(0);

  // Opening on an existing item loads its food; opening to add starts at the search.
  useEffect(() => {
    if (!open) return;
    const start = setTimeout(async () => {
      setTyped("");
      setResults(null);
      setSearchError(false);
      setFood(null);
      setFoodError(false);
      setPreview(null);
      setPreviewState("idle");
      setNote(item?.note ?? "");
      setQuantity(item ? String(item.quantity) : "1");
      setMeasure(item?.measure ?? "");
      if (item) await loadFood(item.foodId, item.measure);
    }, 0);
    return () => clearTimeout(start);
  }, [open, item]);

  async function loadFood(id: string, preferred?: string) {
    setFoodError(false);
    try {
      const { data } = await apiRequest<Food>(
        `/api/foods/${encodeURIComponent(id)}`,
      );
      setFood(data);
      setMeasure(
        preferred && data.portions.some((p) => p.measure === preferred)
          ? preferred
          : data.defaultMeasure,
      );
    } catch {
      setFood(null);
      setFoodError(true);
    }
  }

  useEffect(() => {
    if (!open || food) return;
    const q = typed.trim();
    if (q.length < 2) {
      const clear = setTimeout(() => {
        setResults(null);
        setSearchError(false);
      }, 0);
      return () => clearTimeout(clear);
    }
    const mine = ++searchTicket.current;
    const wait = setTimeout(async () => {
      try {
        const { data } = await apiRequest<FoodResult[]>("/api/foods/search", {
          params: { q, page: 1 },
        });
        if (mine !== searchTicket.current) return;
        setResults(data);
        setSearchError(false);
      } catch {
        if (mine === searchTicket.current) setSearchError(true);
      }
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(wait);
  }, [typed, open, food]);

  const qty = validQuantity(quantity);
  const noteTooLong = note.trim().length > MAX_NOTE;

  useEffect(() => {
    if (!food || !measure || qty === null) return;
    const mine = ++previewTicket.current;
    const wait = setTimeout(async () => {
      setPreviewState("loading");
      try {
        const { data } = await apiRequest<Portion>("/api/foods/portion", {
          params: { id: food.id, measure, quantity: qty },
        });
        if (mine !== previewTicket.current) return;
        setPreview(data);
        setPreviewState("idle");
      } catch {
        if (mine === previewTicket.current) {
          setPreview(null);
          setPreviewState("error");
        }
      }
    }, PREVIEW_DELAY_MS);
    return () => clearTimeout(wait);
  }, [food, measure, qty]);

  const ready =
    !!food &&
    !!preview &&
    qty !== null &&
    !noteTooLong &&
    previewState === "idle";
  const add = () => {
    if (!ready || !food || !preview) return;
    onDone({
      row: null,
      foodId: food.id,
      name: preview.name,
      quantity: preview.quantity,
      measure: preview.measure,
      grams: preview.grams,
      calories: preview.calories,
      protein: preview.protein,
      carbs: preview.carbs,
      fat: preview.fat,
      fibre: preview.fibre,
      note: note.trim(),
    });
  };

  return (
    <Dialog
      footer={
        <div className="flex gap-2">
          <LabelButton
            labelKey="COMMON_BUTTON_CANCEL"
            onClick={onClose}
            variant="outline"
          />
          {food && !item ? (
            <LabelButton
              labelKey="DIET_FOOD_BACK_BUTTON"
              onClick={() => {
                setFood(null);
                setPreview(null);
              }}
              variant="outline"
            />
          ) : null}
          <LabelButton
            disabled={!ready}
            labelKey={item ? "DIET_FOOD_UPDATE_BUTTON" : "DIET_FOOD_ADD_BUTTON"}
            onClick={add}
          />
        </div>
      }
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
      open={open}
      title={title}
    >
      <div className="grid gap-3">
        {!food && !foodError && !item ? (
          <>
            <Input
              aria-label={getUiLabel("DIET_FOOD_SEARCH_LABEL")}
              autoFocus
              onChange={(e) => setTyped(e.target.value)}
              placeholder={getUiLabel("DIET_FOOD_SEARCH_PLACEHOLDER")}
              type="search"
              value={typed}
            />
            {searchError ? (
              <p className="text-sm text-destructive" role="alert">
                {getUiLabel("DIET_FOOD_UNAVAILABLE")}
              </p>
            ) : null}
            {results && results.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {getUiLabel("DIET_FOOD_NO_RESULTS")}
              </p>
            ) : null}
            {results && results.length > 0 ? (
              <ul className="grid max-h-64 gap-1 overflow-y-auto">
                {results.map((r) => (
                  <li key={r.id}>
                    <button
                      className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      onClick={() => {
                        setMeasure(r.measure);
                        void loadFood(r.id, r.measure);
                      }}
                      type="button"
                    >
                      {getUiLabel("DIET_FOOD_RESULT", {
                        name: r.name,
                        calories: r.calories,
                        measure: r.measure,
                      })}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : null}
        {foodError ? (
          <p className="text-sm text-destructive" role="alert">
            {getUiLabel("DIET_FOOD_LOAD_ERROR")}
          </p>
        ) : null}
        {food ? (
          <>
            <p className="font-medium">{food.name}</p>
            <div className="grid grid-cols-2 gap-3">
              <TextField
                errorMessage={
                  quantity.trim() !== "" && qty === null
                    ? getUiLabel("DIET_FOOD_QUANTITY_ERROR")
                    : undefined
                }
                inputMode="decimal"
                labelKey="DIET_FOOD_QUANTITY_LABEL"
                onChange={(e) => setQuantity(e.target.value)}
                placeholderKey="DIET_FOOD_QUANTITY_PLACEHOLDER"
                value={quantity}
              />
              <SelectField
                labelKey="DIET_FOOD_MEASURE_LABEL"
                onChange={(e) => setMeasure(e.target.value)}
                value={measure}
              >
                {food.portions.map((p) => (
                  <option key={p.measure} value={p.measure}>
                    {p.measure}
                  </option>
                ))}
              </SelectField>
            </div>
            <TextField
              errorMessage={
                noteTooLong
                  ? getUiLabel("DIET_FOOD_NOTE_LONG_ERROR")
                  : undefined
              }
              labelKey="DIET_FOOD_NOTE_LABEL"
              onChange={(e) => setNote(e.target.value)}
              placeholderKey="DIET_FOOD_NOTE_PLACEHOLDER"
              value={note}
            />
            <p className="text-sm" role="status">
              {previewState === "loading"
                ? getUiLabel("DIET_FOOD_PREVIEW_LOADING")
                : previewState === "error"
                  ? getUiLabel("DIET_FOOD_PREVIEW_ERROR")
                  : preview
                    ? getUiLabel("DIET_FOOD_PREVIEW", {
                        calories: preview.calories,
                        protein: preview.protein,
                        carbs: preview.carbs,
                        fat: preview.fat,
                        fibre: preview.fibre,
                      })
                    : ""}
            </p>
          </>
        ) : null}
      </div>
    </Dialog>
  );
}
