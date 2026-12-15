/** What a form's server action returns to the screen. */
export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Bumped on each failed try so inputs like the code boxes can reset. */
  attempt?: number;
  /** Values to show again after a failed submit. */
  values?: Record<string, string | string[]>;
  /** A success message, e.g. "New code sent". */
  notice?: string;
};

export const initialFormState: FormState = {};
