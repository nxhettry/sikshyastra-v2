// Pure time-of-day interval math, shared by every feature that has to
// detect a scheduling clash — teacher duty schedules (schedule.service.ts)
// and the class routine grid (routine.service.ts). Extracted rather than
// duplicated because both features independently need to answer the exact
// same question: "do these two HH:MM-HH:MM windows on the same day overlap?"

export const toMinutes = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

export const timePeriodsOverlap = (
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean => {
  const time1Start = toMinutes(start1);
  const time1End = toMinutes(end1);
  const time2Start = toMinutes(start2);
  const time2End = toMinutes(end2);

  return time1Start < time2End && time2Start < time1End;
};
