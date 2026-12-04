import { formatClassLabel, loadClassLabels } from "../exam/exam-labels";

export type ServiceError = Error & { statusCode?: number };

export const createServiceError = (message: string, statusCode: number): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  return error;
};

/** Percentage with one decimal, or null when there is nothing to divide by. */
export const percent = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 1000) / 10 : null;

export const round1 = (value: number) => Math.round(value * 10) / 10;

export type Counter = Map<string, number>;

export const increment = (counter: Counter, key: string, by = 1) =>
  counter.set(key, (counter.get(key) ?? 0) + by);

export const sortedCounts = (counter: Counter) =>
  Array.from(counter, ([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);

/** Resolves grade/section ids to "Grade - Section" labels in one query. */
export const loadClassLabeller = async (ids: Iterable<string | null | undefined>) => {
  const unique = Array.from(new Set(Array.from(ids).filter((id): id is string => !!id)));
  const labels = await loadClassLabels(unique);
  return {
    label: (id: string | null | undefined) => (id ? formatClassLabel(labels.get(id)) : "Unassigned"),
    parentOf: (id: string) => labels.get(id)?.parentClassId ?? null,
  };
};
