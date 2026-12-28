// A second agent reports its own result here, and the review card shows it. The two agents run separate
// copies of this server, so the result passes through a file.
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const CHECKS = process.env.LINK_CHECKS || join(homedir(), ".link", "checks");

export class ReviewError extends Error {}

// One value for the contents of every project file. A commit does not change it. Git's own index and
// object store stay untouched. Undefined outside a git project.
export async function fingerprint(folder) {
  const temp = await mkdtemp(join(tmpdir(), "link-check-"));
  const git = async (args, env) => (await run("git", ["-C", folder, ...args], { env: { ...process.env, ...env }, maxBuffer: 64 * 1024 * 1024 })).stdout.trim();
  try {
    const [top, index, objects] = (await git(["rev-parse", "--show-toplevel", "--git-path", "index", "--git-path", "objects"])).split("\n");
    await copyFile(resolve(folder, index), join(temp, "index")).catch(() => undefined);
    await mkdir(join(temp, "objects"));
    const env = {
      GIT_INDEX_FILE: join(temp, "index"),
      GIT_OBJECT_DIRECTORY: join(temp, "objects"),
      GIT_ALTERNATE_OBJECT_DIRECTORIES: resolve(folder, objects),
    };
    await git(["-C", top, "add", "-A"], env);
    return await git(["-C", top, "write-tree"], env);
  } catch {
    return undefined;
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

export async function saveCheck({ role, method, folder, summary, findings = [], checks }, agent) {
  if (typeof summary !== "string" || !Array.isArray(checks) || checks.length === 0) throw new ReviewError("A second check needs a summary and at least one check.");
  if (typeof folder !== "string" || !isAbsolute(folder) || !(await stat(folder).catch(() => undefined))?.isDirectory()) {
    throw new ReviewError("folder must be the absolute path of the project you checked.");
  }
  if (method !== undefined && !["used_app", "read_code"].includes(method)) throw new ReviewError('method must be "used_app" or "read_code".');
  const id = randomUUID();
  await mkdir(CHECKS, { recursive: true, mode: 0o700 });
  await writeFile(join(CHECKS, `${id}.json`), JSON.stringify({ id, agent, role, method, folder, summary, findings, checks, files: await fingerprint(folder) }), { mode: 0o600 });
  return id;
}

export async function loadCheck(id, agent) {
  const saved = /^[0-9a-f-]{36}$/.test(id) && (await readFile(join(CHECKS, `${id}.json`), "utf8").catch(() => undefined));
  if (!saved) throw new ReviewError("There is no second check with this checkId.");
  const { agent: checker, role, method = /^code review/i.test(role ?? "") ? "read_code" : "used_app", usedFor, folder, files, summary, findings, checks } = JSON.parse(saved);
  if (!checker || !agent || checker === agent) throw new ReviewError("The second check must come from an agent with its own thread. Start one with delegate_task, not a built-in subagent, then pass its checkId.");
  const now = await fingerprint(folder);
  return { checker, role, method, usedFor, summary, findings, checks, files: !files || !now ? "unknown" : files === now ? "same" : "changed" };
}

export async function markUsed(id, title) {
  const path = join(CHECKS, `${id}.json`);
  await writeFile(path, JSON.stringify({ ...JSON.parse(await readFile(path, "utf8")), usedFor: title }), { mode: 0o600 });
}
