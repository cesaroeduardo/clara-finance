import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export function desktopDatabaseCandidates(
  home = os.homedir(),
  platform = process.platform,
) {
  if (platform === "darwin")
    return [
      path.join(
        home,
        "Library",
        "Application Support",
        "Clara Finance",
        "finances.sqlite",
      ),
    ];
  if (platform === "win32") {
    const roaming =
      process.env.APPDATA || path.join(home, "AppData", "Roaming");
    return [path.join(roaming, "Clara Finance", "finances.sqlite")];
  }
  const config = process.env.XDG_CONFIG_HOME || path.join(home, ".config");
  return [path.join(config, "Clara Finance", "finances.sqlite")];
}

export function resolveDatabasePath(cwd = process.cwd()) {
  if (process.env.DATABASE_PATH)
    return path.resolve(cwd, process.env.DATABASE_PATH);
  const local = path.join(cwd, "data", "finances.sqlite");
  if (fs.existsSync(local)) return local;
  for (const candidate of desktopDatabaseCandidates())
    if (fs.existsSync(candidate)) return candidate;
  return local;
}
