import * as fs from "fs";
import * as path from "path";

export const NPMRC_NAME = "stepsecurity-sr.npmrc";
const STATE_NAME = ".stepsecurity-sr-state.json";

export type SecureRegistryState = {
  token: string;
};

export function writeState(
  runnerTemp: string,
  state: SecureRegistryState,
): void {
  const statePath = path.join(runnerTemp, STATE_NAME);
  fs.rmSync(statePath, { force: true });
  fs.writeFileSync(statePath, JSON.stringify(state), {
    encoding: "utf8",
    mode: 0o600,
    flag: "wx",
  });
}

// Regular files owned by the hook user only.
export function readState(runnerTemp: string): SecureRegistryState | undefined {
  const statePath = path.join(runnerTemp, STATE_NAME);
  let fd: number;
  try {
    fd = fs.openSync(
      statePath,
      fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0),
    );
  } catch {
    return undefined;
  }

  try {
    const stat = fs.fstatSync(fd);
    const euid = typeof process.geteuid === "function" ? process.geteuid() : -1;
    if (!stat.isFile() || (euid >= 0 && stat.uid !== euid)) {
      return undefined;
    }
    const parsed = JSON.parse(fs.readFileSync(fd, "utf8")) as unknown;
    const token = (parsed as { token?: unknown } | null)?.token;
    return typeof token === "string" && token ? { token } : undefined;
  } catch {
    return undefined;
  } finally {
    fs.closeSync(fd);
  }
}

export function removeState(runnerTemp: string): void {
  fs.rmSync(path.join(runnerTemp, STATE_NAME), { force: true });
}
