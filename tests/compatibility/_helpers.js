import test from "node:test";
import { join } from "node:path";

export function getMainRepoPath() {
  const value = process.env.STARMESH_MAIN_REPO_PATH?.trim();
  return value ? value : null;
}

export function getMainCliPath(mainRepoPath = getMainRepoPath()) {
  return mainRepoPath ? join(mainRepoPath, "starmesh") : null;
}

export function compatTest(name, fn) {
  const mainRepoPath = getMainRepoPath();
  if (!mainRepoPath) {
    return test.skip(name, "STARMESH_MAIN_REPO_PATH is not set; cross-repo compatibility tests are skipped");
  }
  return test(name, fn);
}
