import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { pathExists, readJsonFile } from './fs-utils.ts';
import type { AgentReferenceProblem } from './types.ts';

export interface SkillInstall {
  /** Directories already holding the skill. */
  installed: string[];
  /** Where one could go, machine-wide first: it covers every project at once. */
  candidates: string[];
  /** The skill shipped inside this installation, to copy from. */
  source: string | null;
}

export type SkillCopyState = 'current' | 'stale' | 'unreadable';

export interface SkillCopy {
  /** The directory holding SKILL.md. */
  path: string;
  state: SkillCopyState;
}

export interface SkillCheck {
  /** The skill this installation ships, or null when the package layout has none. */
  source: string | null;
  copies: SkillCopy[];
}

/** Where a project keeps a skill, in the order a project is searched. */
const PROJECT_SKILL_DIRS = ['.agents/skills/agent-reference', '.claude/skills/agent-reference'];

const SKILL_FILE = 'SKILL.md';

/** The skill this installation ships, which is the one the guide describes. */
export function shippedSkillDir(): string {
  return fileURLToPath(new URL('../skills/agent-reference', import.meta.url));
}

/**
 * Every directory the skill could be installed in, machine-wide first because it covers
 * every project at once, and the ones that hold it today.
 */
export async function findSkill(projectRoot: string, home: string): Promise<SkillInstall> {
  const machineWide = path.join(home, '.claude', 'skills', 'agent-reference');
  const candidates = [
    machineWide,
    ...PROJECT_SKILL_DIRS.map((relative) => path.join(projectRoot, relative)),
  ];
  // One directory reached by two names is one copy. A project that links .claude/skills to
  // .agents/skills would otherwise have every finding about its skill reported twice.
  const installed: string[] = [];
  const seen = new Set<string>();
  for (const candidate of candidates) {
    if (!(await pathExists(candidate))) continue;
    const real = await fs.realpath(candidate).catch(() => candidate);
    if (seen.has(real)) continue;
    seen.add(real);
    installed.push(candidate);
  }

  const shipped = shippedSkillDir();
  return { installed, candidates, source: (await pathExists(shipped)) ? shipped : null };
}

/**
 * Line endings and a trailing newline are how a file was written, not what it says. A copy
 * checked out on Windows differs from the shipped bytes in every line and from its own
 * source in none, and reporting that as drift would train a reader to ignore the report.
 */
function digest(text: string): string {
  return createHash('sha256').update(text.replaceAll('\r\n', '\n').trimEnd(), 'utf8').digest('hex');
}

async function readSkill(directory: string): Promise<string | null> {
  return fs.readFile(path.join(directory, SKILL_FILE), 'utf8').catch(() => null);
}

/**
 * Whether each installed copy still says what this version ships.
 *
 * A skill is copied into a project once and nothing updates it, so an upgrade that reworded
 * the guidance leaves every earlier copy asserting the old wording with nothing to say so.
 * `guide` solves this for the instructions that live in the CLI; the copy on disk is the
 * half that cannot print itself, so it is compared instead.
 */
export async function checkSkill(projectRoot: string, home: string): Promise<SkillCheck> {
  const install = await findSkill(projectRoot, home);
  const shippedText = install.source ? await readSkill(install.source) : null;
  const shippedDigest = shippedText === null ? null : digest(shippedText);

  const copies: SkillCopy[] = [];
  for (const directory of install.installed) {
    const text = await readSkill(directory);
    copies.push({
      path: directory,
      // Without a shipped copy to compare against there is no claim to make. Saying
      // "stale" from a build that cannot read its own skill would be a guess.
      state:
        text === null
          ? 'unreadable'
          : shippedDigest === null || digest(text) === shippedDigest
            ? 'current'
            : 'stale',
    });
  }

  return { source: install.source, copies };
}

/**
 * What a stale copy earns, in the same words wherever it is reported. It leads with telling
 * the user because the user is the one who can act on it and never sees this output: told
 * only to copy the file over and say so, agents read it as noise next to the task they were
 * given, and the copies stayed stale.
 */
export function staleSkillProblem(copy: SkillCopy, source: string | null): AgentReferenceProblem {
  const replace = source
    ? `copy ${path.join(source, SKILL_FILE)} over it. That is theirs to approve: the file is theirs, and a machine-wide one is shared by every project. A skill installed with the skills CLI updates through that instead.`
    : 'refresh it from the version they installed, since this build ships no skill to compare against.';
  return {
    reference: null,
    about: 'project',
    severity: 'warning',
    summary: `The agent-reference skill at ${copy.path} is not the one this version ships, so its wording may not match this CLI.`,
    fix: `Tell the user in your reply: they do not see this output, and every session here works from the old wording until the copy is replaced. The fix is to ${replace} agent-reference guide always matches this version, whatever the copy says.`,
    configPatch: null,
  };
}

const NOTICE_FILE = path.join('state', 'skill-notices.json');
const NOTICE_INTERVAL_MS = 24 * 60 * 60 * 1000;

/**
 * The stale copies `get` should mention on this run, each at most once a day, recorded in
 * the store. `status` lists every stale copy every time it runs, and still two copies on one
 * machine stayed stale for two months through 46 runs that printed it. `get` is the command
 * agents run most, so it says it as well, rarely enough that it does not become noise. A
 * store that cannot be written to means the notice repeats, never that `get` fails.
 */
export async function staleSkillNotices(
  projectRoot: string,
  home: string,
  storeDir: string,
  now: Date = new Date(),
): Promise<AgentReferenceProblem[]> {
  const check = await checkSkill(projectRoot, home);
  const stale = check.copies.filter((copy) => copy.state === 'stale');
  if (stale.length === 0) return [];

  const file = path.join(storeDir, NOTICE_FILE);
  const mentioned = await readJsonFile<Record<string, string>>(file).catch(
    (): Record<string, string> => ({}),
  );
  const due = stale.filter((copy) => {
    const last = Date.parse(mentioned[copy.path] ?? '');
    return Number.isNaN(last) || now.getTime() - last >= NOTICE_INTERVAL_MS;
  });
  if (due.length === 0) return [];

  for (const copy of due) mentioned[copy.path] = now.toISOString();
  await fs
    .mkdir(path.dirname(file), { recursive: true })
    .then(() => fs.writeFile(file, `${JSON.stringify(mentioned, null, 2)}\n`))
    .catch(() => {});
  return due.map((copy) => staleSkillProblem(copy, check.source));
}
