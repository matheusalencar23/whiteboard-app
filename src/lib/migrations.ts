export type StoredData = Record<string, unknown>;

type Migration = (data: StoredData) => StoredData;

const MIGRATIONS: Migration[] = [(data) => data];

export const FORMAT_VERSION = MIGRATIONS.length;

export type MigrationResult = { ok: true; data: StoredData } | { ok: false; reason: "invalid" | "newer" };

export function readFormatVersion(data: StoredData): number | null {
  const { version } = data;
  if (version === undefined) return 0;
  return Number.isInteger(version) && (version as number) >= 0 ? (version as number) : null;
}

export function migrate(data: StoredData): MigrationResult {
  const version = readFormatVersion(data);
  if (version === null) return { ok: false, reason: "invalid" };
  if (version > FORMAT_VERSION) return { ok: false, reason: "newer" };
  const migrated = MIGRATIONS.slice(version).reduce((current, step) => step(current), data);
  return { ok: true, data: { ...migrated, version: FORMAT_VERSION } };
}
