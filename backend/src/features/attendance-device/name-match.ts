const HONORIFICS = new Set([
  "mr", "mrs", "ms", "miss", "mx", "dr", "er", "prof", "sir", "madam", "mam",
  "shree", "shri", "sri", "smt", "sushri", "kumari", "km",
]);

export const normalizeName = (value: string | null | undefined): string =>
  (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((part) => part && !HONORIFICS.has(part))
    .join(" ");

// Devices cut names off (about 24 characters), so a device name shorter than
// that may be the start of the full name.
const MIN_TRUNCATED_LENGTH = 8;

const matchesName = (deviceName: string, personName: string) =>
  deviceName === personName ||
  (deviceName.length >= MIN_TRUNCATED_LENGTH && personName.startsWith(deviceName));

export interface NameCandidate {
  id: string;
  fullname: string;
}

export class NameMatcher<T extends NameCandidate> {
  private readonly candidates: Array<{ key: string; value: T }>;

  constructor(candidates: T[]) {
    this.candidates = candidates
      .map((value) => ({ key: normalizeName(value.fullname), value }))
      .filter((candidate) => candidate.key);
  }

  /** The single candidate matching the device name, or null when none or several match. */
  findUnique(deviceName: string | null | undefined): T | null {
    const key = normalizeName(deviceName);
    if (!key) return null;

    let found: T | null = null;
    for (const candidate of this.candidates) {
      if (!matchesName(key, candidate.key)) continue;
      if (found && found.id !== candidate.value.id) return null;
      found = candidate.value;
    }
    return found;
  }
}

/**
 * Pairs device names with candidates one-to-one. A candidate claimed by more
 * than one device name is dropped for all of them.
 */
export const matchUniquePairs = <D extends { name: string | null }, T extends NameCandidate>(
  deviceUsers: D[],
  candidates: T[]
): Array<{ deviceUser: D; candidate: T }> => {
  const matcher = new NameMatcher(candidates);
  const pairs = deviceUsers
    .map((deviceUser) => ({ deviceUser, candidate: matcher.findUnique(deviceUser.name) }))
    .filter((pair): pair is { deviceUser: D; candidate: T } => pair.candidate !== null);

  const claims = new Map<string, number>();
  for (const pair of pairs) claims.set(pair.candidate.id, (claims.get(pair.candidate.id) ?? 0) + 1);
  return pairs.filter((pair) => claims.get(pair.candidate.id) === 1);
};
