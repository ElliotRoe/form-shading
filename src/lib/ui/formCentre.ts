import { formHeight } from "$lib/domain/forms";
import type { Vec3 } from "$lib/domain/light";
import type { Form } from "$lib/domain/settings";

/** The middle of the form's body, which labels are arranged around. */
export function buildFormCentre(form: Form): Vec3 {
  return [0, formHeight(form) * (form === "cone" ? 0.38 : 0.5), 0];
}
