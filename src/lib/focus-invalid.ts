/** Moves focus to the first control marked `aria-invalid="true"` inside `root` (FND-004 AC-1). */
export function focusFirstInvalid(root: ParentNode | null | undefined) {
  const field = root?.querySelector<HTMLElement>('[aria-invalid="true"]');
  field?.focus();
  return Boolean(field);
}
