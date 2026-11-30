// Batches for the registration form's dropdown. A JNV batch spends seven years at school (class 6 to 12), so a batch is
// named by the year it joined and the year it left: "2004-2011". Client-safe.

/** The oldest batch in the list. */
export const FIRST_BATCH_ADMISSION = 1986;
/** Years a batch spends at school. */
export const BATCH_YEARS = 7;
/** The dropdown's last choice, for a batch that does not fit the usual seven years. */
export const OTHER_BATCH = "other";

export type BatchChoice = {
  /** "1986-1993". Also the option's value. */
  value: string;
  label: string;
  admission: number;
  leaving: number;
};

/** Every batch from 1986-1993 to the one that leaves in `latestLeavingYear`, oldest first. */
export function batchChoices(latestLeavingYear: number): BatchChoice[] {
  const choices: BatchChoice[] = [];
  for (let admission = FIRST_BATCH_ADMISSION; admission + BATCH_YEARS <= latestLeavingYear; admission += 1) {
    const leaving = admission + BATCH_YEARS;
    choices.push({ value: `${admission}-${leaving}`, label: `${admission}-${leaving}`, admission, leaving });
  }
  return choices;
}

/** "2004-2011" as its two years, or null for anything else (including the empty "Choose" and "other"). */
export function parseBatchChoice(value: string): { admission: number; leaving: number } | null {
  const match = /^(\d{4})-(\d{4})$/.exec(value.trim());
  if (!match) return null;
  return { admission: Number(match[1]), leaving: Number(match[2]) };
}
