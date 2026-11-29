import fs from 'node:fs/promises';
import path from 'node:path';

import { scanBunDependencies } from './bun-lock.ts';
import { DEFAULT_CONFIG_FILE, findLocalConfigFile } from './config.ts';
import { pathExists } from './fs-utils.ts';
import { scanNpmDependencies } from './npm-lock.ts';
import { scanPnpmDependencies } from './pnpm-lock.ts';
import { scanYarnDependencies } from './yarn-lock.ts';
import type {
  LockfileProjectContext,
  PackageManager,
  PackageReference,
  ProjectContext,
  ScanProjectOptions,
} from './types.ts';
import { findLinkedWorktree } from './worktree.ts';

const LOCKFILE_CANDIDATES: Array<{ file: string; packageManager: PackageManager }> = [
  { file: 'pnpm-lock.yaml', packageManager: 'pnpm' },
  { file: 'package-lock.json', packageManager: 'npm' },
  { file: 'bun.lock', packageManager: 'bun' },
  { file: 'bun.lockb', packageManager: 'bun' },
  { file: 'yarn.lock', packageManager: 'yarn' },
];

/**
 * Lockfiles this tool finds but cannot read. Detected rather than ignored, so the reason
 * can be stated: a project holding one has dependencies, and reporting zero without saying
 * why reads as an answer. Nothing here throws, because a lockfile is optional context and
 * `get github:owner/repo` needs no package versions at all.
 */
const UNREADABLE_LOCKFILES: Record<string, string> = {
  'bun.lockb':
    'bun.lockb is binary and cannot be inspected, so no package versions were read. Generate bun.lock with Bun v1.2+ to have them.',
};

export async function resolveProjectInput(
  projectPath: string | null | undefined,
  cwd: string = process.cwd(),
): Promise<ProjectContext> {
  const input = path.resolve(cwd, projectPath ?? '.');
  const inputStat = await fs.stat(input).catch(() => null);
  if (!inputStat) {
    throw new Error(
      `No such project path: ${projectPath}. Pass a directory or package.json, or name a reference.`,
    );
  }

  let packageDir: string;
  let packageJsonPath: string | null;
  if (inputStat.isDirectory()) {
    packageDir = input;
    const candidate = path.join(input, 'package.json');
    packageJsonPath = (await pathExists(candidate)) ? candidate : null;
  } else {
    if (path.basename(input) !== 'package.json') {
      throw new Error(
        `Expected a project directory or package.json path, got ${projectPath ?? '.'}`,
      );
    }
    packageJsonPath = input;
    packageDir = path.dirname(input);
  }

  const lockfile = await findNearestLockfile(packageDir);
  const configDir = await findNearestConfigDir(packageDir);
  // Any directory is a project. The nearest config anchors it; failing that, the lockfile
  // root; failing that, the directory itself. A missing lockfile just means no packages.
  const projectRoot = configDir ?? (lockfile ? path.dirname(lockfile.path) : packageDir);

  return {
    projectRoot,
    packageJsonPath,
    lockfilePath: lockfile?.path ?? null,
    packageManager: lockfile?.packageManager ?? 'unknown',
    lockfileUnreadable: lockfile
      ? (UNREADABLE_LOCKFILES[path.basename(lockfile.path)] ?? null)
      : null,
    // Lockfile importer keys are slash-separated whatever the platform, so the relative path
    // has to be rejoined rather than used as the OS wrote it.
    importer: lockfile
      ? path.relative(path.dirname(lockfile.path), packageDir).split(path.sep).join('/') || '.'
      : '.',
  };
}

export async function scanProject(
  projectPath: string | null | undefined,
  options: ScanProjectOptions = {},
): Promise<PackageReference[]> {
  const context = await resolveProjectInput(projectPath, options.cwd);
  return scanResolvedProject(context, options);
}

export async function scanResolvedProject(
  context: ProjectContext,
  options: ScanProjectOptions = {},
): Promise<PackageReference[]> {
  // A lockfile that cannot be read answers the same as none: no packages, and the reason
  // travels on the context so `status` and `versions` can say it rather than report zero.
  if (context.lockfilePath === null || context.lockfileUnreadable) return [];
  const lockfileContext: LockfileProjectContext = {
    ...context,
    lockfilePath: context.lockfilePath,
  };

  switch (lockfileContext.packageManager) {
    case 'pnpm':
      return scanPnpmDependencies(lockfileContext, options);
    case 'npm':
      return scanNpmDependencies(lockfileContext);
    case 'bun':
      return scanBunDependencies(lockfileContext);
    case 'yarn':
      return scanYarnDependencies(lockfileContext);
    default:
      throw new Error(`${lockfileContext.packageManager} lockfiles are not supported yet.`);
  }
}

/**
 * A directory anchors the project when it holds either config, and in a linked worktree a
 * local config at the same place in the main checkout counts as held, since the worktree can
 * never have its own copy of a gitignored file.
 */
async function findNearestConfigDir(startDir: string): Promise<string | null> {
  const worktree = await findLinkedWorktree(startDir);
  let current = startDir;

  while (true) {
    if (await pathExists(path.join(current, DEFAULT_CONFIG_FILE))) return current;
    if (await findLocalConfigFile(current, worktree)) return current;

    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

async function findNearestLockfile(
  startDir: string,
): Promise<{ path: string; packageManager: PackageManager } | null> {
  let current = startDir;

  while (true) {
    for (const candidate of LOCKFILE_CANDIDATES) {
      const lockfilePath = path.join(current, candidate.file);
      if (await pathExists(lockfilePath)) {
        return { path: lockfilePath, packageManager: candidate.packageManager };
      }
    }

    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}
