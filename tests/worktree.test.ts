import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { loadAgentReferenceConfig } from '../src/config.ts';
import { resolveReferencePath } from '../src/fs-utils.ts';
import { runGit } from '../src/git.ts';
import { resolveProjectInput } from '../src/scanner.ts';
import { getStatusReport } from '../src/status.ts';
import { formatStatusReport } from '../src/status-format.ts';
import { findLinkedWorktree } from '../src/worktree.ts';

const STORE_DIR = '/tmp/agent-reference-worktree-test-store';
const HOME_DIR = '/tmp/agent-reference-worktree-test-home';

/**
 * A main checkout holding a committed config and a gitignored local one, a sibling folder the
 * local one points at relatively, and a linked worktree placed elsewhere, the way a worktree
 * root outside the repository puts it.
 */
async function worktreeFixture({ shared = true }: { shared?: boolean } = {}): Promise<{
  main: string;
  worktree: string;
  sibling: string;
}> {
  const root = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), 'agent-reference-worktree-test-')),
  );
  const main = path.join(root, 'acme', 'company-ui');
  const sibling = path.join(root, 'acme', 'company-api');
  const worktree = path.join(root, 'worktrees', 'company-ui-feature');
  await fs.mkdir(main, { recursive: true });
  await fs.mkdir(sibling, { recursive: true });

  if (shared) {
    await fs.writeFile(
      path.join(main, 'agent-reference.json'),
      JSON.stringify({
        references: { docs: { source: './docs', description: 'This repository’s own docs' } },
      }),
    );
  }
  await fs.writeFile(
    path.join(main, 'agent-reference.local.json'),
    JSON.stringify({
      references: { 'company-api': { source: '../company-api', description: 'The API repo' } },
    }),
  );
  await fs.writeFile(path.join(main, '.gitignore'), 'agent-reference.local.json\n');

  await git(['init', '-q'], main);
  await git(['add', '.'], main);
  await git(['commit', '-q', '-m', 'init'], main);
  await git(['worktree', 'add', '-q', '--detach', worktree], main);
  return { main, worktree, sibling };
}

async function git(args: string[], cwd: string): Promise<void> {
  const result = await runGit(
    [
      '-c',
      'user.email=agent-reference@example.test',
      '-c',
      'user.name=agent-reference Test',
      '-c',
      'commit.gpgSign=false',
      '-C',
      cwd,
      ...args,
    ],
    { allowFailure: true },
  );
  assert.equal(result.exitCode, 0, result.stderr);
}

test('a worktree reads the local config its main checkout holds', async () => {
  const { main, worktree, sibling } = await worktreeFixture();
  await assert.rejects(fs.access(path.join(worktree, 'agent-reference.local.json')));

  const loaded = await loadAgentReferenceConfig(worktree);
  assert.equal(loaded?.localPath, path.join(main, 'agent-reference.local.json'));

  const reference = loaded?.config.references.find((entry) => entry.name === 'company-api');
  assert.equal(reference?.kind, 'path');
  assert.equal(reference?.scope, 'local');
  // Written against the main checkout, so it names the sibling of the main checkout, not a
  // folder beside the worktree that does not exist.
  assert.equal(
    reference?.kind === 'path' ? resolveReferencePath(worktree, reference.path) : null,
    sibling,
  );
});

test('a worktree with a local config of its own reads that one', async () => {
  const { worktree } = await worktreeFixture();
  const own = path.join(worktree, 'agent-reference.local.json');
  await fs.writeFile(
    own,
    JSON.stringify({ references: { scratch: { source: './scratch', description: 'Notes' } } }),
  );

  const loaded = await loadAgentReferenceConfig(worktree);
  assert.equal(loaded?.localPath, own);
  assert.deepEqual(loaded?.config.references.map((entry) => entry.name).toSorted(), [
    'docs',
    'scratch',
  ]);
});

test('a worktree whose only config is the main checkout’s local one is still a project', async () => {
  const { worktree } = await worktreeFixture({ shared: false });
  const nested = path.join(worktree, 'packages', 'web');
  await fs.mkdir(nested, { recursive: true });

  const project = await resolveProjectInput(nested);
  assert.equal(project.projectRoot, worktree);
});

test('status names the main checkout’s local config when a worktree reads it', async () => {
  const { main, worktree } = await worktreeFixture();
  const report = await getStatusReport(worktree, { storeDir: STORE_DIR, home: HOME_DIR });
  const text = formatStatusReport(report, { color: false, tilde: false });
  assert.ok(text.includes(`agent-reference.local.json (this machine, read from ${main})`), text);
});

test('a main checkout, a plain folder, and a submodule are not linked worktrees', async () => {
  const { main } = await worktreeFixture();
  assert.equal(await findLinkedWorktree(main), null);
  assert.equal(await findLinkedWorktree(path.dirname(main)), null);

  // A submodule's .git file points at a git dir with no commondir.
  const submodule = path.join(main, 'vendor', 'lib');
  const modulesDir = path.join(main, '.git', 'modules', 'lib');
  await fs.mkdir(submodule, { recursive: true });
  await fs.mkdir(modulesDir, { recursive: true });
  await fs.writeFile(path.join(submodule, '.git'), `gitdir: ${modulesDir}\n`);
  assert.equal(await findLinkedWorktree(submodule), null);
});
