function tokens(name: string) {
  return name.toUpperCase().split(/[^A-Z0-9]+/);
}

function isIcao(token: string) {
  return /^[A-Z]{4}$/.test(token);
}

export function indexProfiles(files: string[] | null) {
  if (!files) return null;

  const profiles = new Map<string, string>();
  for (const file of files) {
    if (!/\.ini$/i.test(file)) continue;
    // Use the first code so a suffix like "-GSX-LHBP" cannot match another airport.
    const code = tokens(file.slice(0, -4)).find(isIcao);
    if (code) profiles.set(code, file);
  }
  return profiles;
}

export function findProfile(id: string, profiles: ReadonlyMap<string, string>) {
  const parts = tokens(id);
  const airport = parts.indexOf("AIRPORT");
  // An explicit airport code takes precedence over four-letter city names.
  if (airport >= 0 && isIcao(parts[airport + 1])) {
    return profiles.get(parts[airport + 1]);
  }

  for (const part of parts) {
    if (profiles.has(part)) return profiles.get(part);
  }
}
