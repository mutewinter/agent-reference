import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * A linked git worktree and the main checkout of the repository it belongs to.
 *
 * `git worktree add` checks out tracked files alone, so a gitignored file exists only where
 * it was written, which is the main checkout. agent-reference.local.json is that file by
 * design. Knowing the pair is what lets a worktree read the local config it would otherwise
 * never see, rather than losing every machine-specific reference the moment an agent works
 * in one.
 */
export interface LinkedWorktree {
  /** The top of the linked worktree, the directory holding its `.git` file. */
  root: string;
  /** The top of the main checkout, the directory holding the repository's `.git`. */
  mainRoot: string;
}

/**
 * The linked worktree `startDir` is inside, or null for a main checkout, a directory outside
 * any repository, a submodule, or a worktree of a bare repository. Read off the files git
 * writes rather than asked of git, so it costs a few reads and works where git is missing.
 */
export async function findLinkedWorktree(startDir: string): Promise<LinkedWorktree | null> {
  let current = startDir;

  while (true) {
    const dotGit = path.join(current, '.git');
    const stat = await fs.lstat(dotGit).catch(() => null);
    if (stat?.isDirectory()) return null;
    if (stat?.isFile()) return linkedWorktreeAt(current, dotGit);

    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

async function linkedWorktreeAt(root: string, dotGit: string): Promise<LinkedWorktree | null> {
  const pointer = await fs.readFile(dotGit, 'utf8').catch(() => null);
  const gitDirPointer = /^gitdir:\s*(.+?)\s*$/m.exec(pointer ?? '')?.[1];
  if (!gitDirPointer) return null;
  const gitDir = path.resolve(root, gitDirPointer);

  // Only a linked worktree's git dir names a common dir. A submodule's `.git` file points at
  // a git dir of its own with no `commondir`, and there is no main checkout to read from.
  const commonDirText = await fs.readFile(path.join(gitDir, 'commondir'), 'utf8').catch(() => null);
  if (commonDirText === null) return null;
  const commonDir = path.resolve(gitDir, commonDirText.trim());

  // The main checkout is the directory that holds the common `.git`. A bare repository's
  // common dir is the repository itself, and it has no checkout at all.
  if (path.basename(commonDir) !== '.git') return null;
  const mainRoot = path.dirname(commonDir);
  return mainRoot === root ? null : { root, mainRoot };
}

/** Where `dir`, somewhere inside the linked worktree, sits in the main checkout. */
export function mainCheckoutPath(worktree: LinkedWorktree, dir: string): string | null {
  const relative = path.relative(worktree.root, dir);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    return null;
  }
  return path.join(worktree.mainRoot, relative);
}
