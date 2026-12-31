import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

import { formatGetLabel } from '../src/cli-format.ts';
import { getReferences } from '../src/get.ts';
import { stateFilePath } from '../src/manifest.ts';
import { getStatusReport } from '../src/status.ts';
import type { AgentReferenceManifest } from '../src/types.ts';

const execFileAsync = promisify(execFile);
const repoRoot = path.resolve(import.meta.dirname, '..');

test('materializes a lockfile dependency with no config entry at all', async () => {
  const { projectRoot, storeDir, tempDir } = await scenario('zero-config');
  await fs.rm(path.join(projectRoot, 'agent-reference.json'), { force: true });
  const source = await createSourceRepo(tempDir, 'tiny-invariant', '1.3.3');

  const [result] = await getReferences(path.join(projectRoot, 'package.json'), ['tiny-invariant'], {
    metadataMap: metadataFor(source, 'tiny-invariant', '1.3.3'),
    storeDir,
  });

  assert.equal(result?.kind, 'package');
  assert.equal(result?.version, '1.3.3');
  assert.equal(result?.confidence, 'verified');
  assert.equal(result?.recorded, true);
  const manifest = JSON.parse(
    await fs.readFile(path.join(result?.path ?? '', 'package.json'), 'utf8'),
  ) as {
    version: string;
  };
  assert.equal(manifest.version, '1.3.3');
});

test('records a canonical materialization so status reports it ready', async () => {
  const { projectRoot, storeDir, tempDir } = await scenario('recorded');
  const source = await createSourceRepo(tempDir, 'tiny-invariant', '1.3.3');

  await getReferences(path.join(projectRoot, 'package.json'), ['tiny-invariant'], {
    metadataMap: metadataFor(source, 'tiny-invariant', '1.3.3'),
    storeDir,
  });

  const state = JSON.parse(
    await fs.readFile(stateFilePath(storeDir, projectRoot), 'utf8'),
  ) as AgentReferenceManifest;
  assert.equal(state.references[0]?.name, 'tiny-invariant');

  const report = await getStatusReport(path.join(projectRoot, 'package.json'), { storeDir });
  assert.equal(report.references[0]?.status, 'ready');
});

test('an explicit historical version is a one-off: materialized but not recorded', async () => {
  const { projectRoot, storeDir, tempDir } = await scenario('historical');
  const source = await createSourceRepo(tempDir, 'tiny-invariant', '1.2.0');

  const [result] = await getReferences(
    path.join(projectRoot, 'package.json'),
    ['tiny-invariant@1.2.0'],
    {
      metadataMap: metadataFor(source, 'tiny-invariant', '1.2.0'),
      storeDir,
    },
  );

  assert.equal(result?.version, '1.2.0');
  assert.equal(result?.recorded, false);
  await assert.rejects(fs.access(stateFilePath(storeDir, projectRoot)));
});

test('materializes an ad hoc git spec without touching project state', async () => {
  const { projectRoot, storeDir, tempDir } = await scenario('ad-hoc-git');
  const source = await createSourceRepo(tempDir, 'scratch-tool', '0.0.1');

  const [result] = await getReferences(
    path.join(projectRoot, 'package.json'),
    [`${pathToFileURL(source.path).href}#${source.commit}`],
    { storeDir },
  );

  assert.equal(result?.kind, 'git');
  assert.equal(result?.checkoutSha, source.commit);
  assert.equal(result?.recorded, false);
  await assert.rejects(fs.access(stateFilePath(storeDir, projectRoot)));
});

test('resolves a configured folder reference to its absolute path', async () => {
  const { projectRoot, storeDir } = await scenario('folder');
  const folderPath = path.join(projectRoot, 'notes');
  await fs.mkdir(folderPath, { recursive: true });
  await fs.writeFile(
    path.join(projectRoot, 'agent-reference.json'),
    JSON.stringify({
      references: {
        notes: { source: './notes', description: 'Project notes, read where they live' },
      },
    }),
  );

  const [result] = await getReferences(path.join(projectRoot, 'package.json'), ['notes'], {
    storeDir,
  });

  assert.equal(result?.kind, 'path');
  assert.equal(result?.path, folderPath);
  assert.equal(result?.recorded, false);
});

test('materializes configured references in a directory that is not a Node project', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'agent-reference-get-no-node-test-'));
  const projectRoot = path.join(tempDir, 'writing');
  const folderPath = path.join(projectRoot, 'notes');
  await fs.mkdir(folderPath, { recursive: true });
  const source = await createSourceRepo(tempDir, 'scratch-tool', '0.0.1');
  await fs.writeFile(
    path.join(projectRoot, 'agent-reference.json'),
    JSON.stringify(
      {
        references: {
          notes: {
            source: './notes',
            description: 'Project notes, read where they live',
          },
          tooling: {
            source: `${pathToFileURL(source.path).href}#${source.commit}`,
            description: 'The build tooling this project clones',
          },
        },
      },
      null,
      2,
    ),
  );

  const results = await getReferences(projectRoot, ['notes', 'tooling'], {
    storeDir: path.join(tempDir, 'store'),
  });

  assert.equal(results[0]?.path, folderPath);
  assert.equal(results[1]?.checkoutSha, source.commit);
  assert.equal(results[1]?.recorded, true);
});

test('one name means one thing, so nothing has to be qualified', async () => {
  const { projectRoot, storeDir } = await scenario('one-namespace');
  await fs.mkdir(path.join(projectRoot, 'tooling'), { recursive: true });
  // Two kinds sharing a name used to be legal and needed a `path:`/`git:` prefix at every
  // lookup. One map refuses it once, where it is written.
  await fs.writeFile(
    path.join(projectRoot, 'agent-reference.json'),
    JSON.stringify({
      references: {
        tooling: { source: './tooling', description: 'The build tooling this project clones' },
        'tooling-upstream': {
          source: 'github:example/tooling',
          description: 'Where the build tooling comes from',
        },
      },
    }),
  );

  const [result] = await getReferences(path.join(projectRoot, 'package.json'), ['tooling'], {
    storeDir,
  });
  assert.equal(result?.kind, 'path');
});

test('get prints paths on stdout and what each one is on stderr', async () => {
  const { projectRoot, storeDir } = await scenario('streams');
  await fs.mkdir(path.join(projectRoot, 'notes'), { recursive: true });
  await fs.writeFile(path.join(projectRoot, 'brief.md'), '# Brief\n');
  await fs.writeFile(
    path.join(projectRoot, 'agent-reference.json'),
    JSON.stringify({
      references: {
        notes: { source: './notes', description: 'Project notes' },
        brief: { source: './brief.md', description: 'What this is for' },
      },
    }),
  );
  const root = await fs.realpath(projectRoot);
  const run = (...flags: string[]) =>
    execFileAsync(
      process.execPath,
      [
        '--experimental-strip-types',
        '--no-warnings',
        path.join(repoRoot, 'src/cli.ts'),
        'get',
        'notes',
        'brief',
        ...flags,
      ],
      {
        cwd: projectRoot,
        // A home the project is inside, since a path there is one a terminal shortens to `~`.
        env: {
          ...process.env,
          AGENT_REFERENCE_STORE_DIR: storeDir,
          HOME: path.dirname(root),
          USERPROFILE: path.dirname(root),
        },
      },
    );
  const paths = `${path.join(root, 'notes')}\n${path.join(root, 'brief.md')}\n`;

  assert.deepEqual(await run(), { stdout: paths, stderr: 'notes\nbrief\n' });
  assert.deepEqual(await run('--path'), { stdout: paths, stderr: '' });
});

test('a set is a name that resolves to every reference in it', async () => {
  const { projectRoot, storeDir, tempDir } = await scenario('set-expansion');
  const first = await createSourceRepo(tempDir, 'first-tool', '0.0.1');
  const second = await createSourceRepo(tempDir, 'second-tool', '0.0.1');
  await fs.mkdir(path.join(projectRoot, 'notes'), { recursive: true });
  await fs.writeFile(
    path.join(projectRoot, 'agent-reference.json'),
    JSON.stringify({
      references: {
        notes: {
          source: './notes',
          description: 'Project notes, read where they live',
        },
        harnesses: {
          description: 'Two little repositories',
          references: {
            first: { source: pathToFileURL(first.path).href, description: 'The first checkout' },
            second: { source: pathToFileURL(second.path).href, description: 'The second checkout' },
          },
        },
      },
    }),
  );

  const results = await getReferences(path.join(projectRoot, 'package.json'), ['harnesses'], {
    storeDir,
  });
  assert.deepEqual(
    results.map((entry) => entry.name),
    ['first', 'second'],
  );

  // Every member is named by the handle it answers to, not by the repository it
  // came from: a set expands to several results and the caller has to be able to
  // tell which path is which.
  assert.match(results.map(formatGetLabel).join('\n'), /^first \(.*\)\nsecond \(.*\)$/u);

  // A set and a plain reference sit in one namespace, so one call takes both.
  const mixed = await getReferences(
    path.join(projectRoot, 'package.json'),
    ['harnesses', 'notes'],
    {
      storeDir,
    },
  );
  assert.deepEqual(
    mixed.map((entry) => entry.name),
    ['first', 'second', 'notes'],
  );
});

test('a package source carries its ecosystem, and the entry answers to the package name', async () => {
  const { projectRoot, storeDir, tempDir } = await scenario('prefixed-key');
  const source = await createSourceRepo(tempDir, 'tiny-invariant', '1.3.3');
  // The spelling `get` prints back as canonical. It is now what the config stores, so the
  // pin below is reachable rather than silently inert.
  await fs.writeFile(
    path.join(projectRoot, 'agent-reference.json'),
    JSON.stringify({
      references: {
        'tiny-invariant': {
          source: 'npm:tiny-invariant@1.3.3',
          repository: pathToFileURL(source.path).href,
          ref: source.commit,
          description: 'The invariant helper this project throws with',
        },
      },
    }),
  );

  const [result] = await getReferences(path.join(projectRoot, 'package.json'), ['tiny-invariant'], {
    storeDir,
  });
  assert.equal(result?.name, 'tiny-invariant');
  assert.equal(result?.confidence, 'pinned');
  assert.equal(result?.checkoutSha, source.commit);
});

test('a path spec nothing declares resolves where it points', async () => {
  const { projectRoot, storeDir } = await scenario('ad-hoc-path');
  const folderPath = path.join(projectRoot, 'notes');
  await fs.mkdir(folderPath, { recursive: true });

  // One grammar: a source the config would accept is a spec `get` accepts, declared or not.
  const [result] = await getReferences(path.join(projectRoot, 'package.json'), ['./notes'], {
    storeDir,
  });
  assert.equal(result?.kind, 'path');
  assert.equal(result?.path, folderPath);
  assert.equal(result?.recorded, false);

  await assert.rejects(
    getReferences(path.join(projectRoot, 'package.json'), ['./nowhere'], { storeDir }),
    /which does not exist/,
  );
});

// A package only another one pulls in is installed all the same. Reading the importers
// alone called it uninstalled, and a project with a config then refused the bare name.
test('a package only other packages install resolves to its locked version', async () => {
  const { projectRoot, storeDir, tempDir } = await scenario('nested');
  await appendLockedPackages(projectRoot, ['loose-envify@1.4.0']);
  const source = await createSourceRepo(tempDir, 'loose-envify', '1.4.0');

  const [result] = await getReferences(path.join(projectRoot, 'package.json'), ['loose-envify'], {
    metadataMap: metadataFor(source, 'loose-envify', '1.4.0'),
    storeDir,
  });

  assert.equal(result?.version, '1.4.0');
  assert.equal(result?.versionSource, 'lockfile');
});

test('a nested package locked at several versions names them instead of picking', async () => {
  const { projectRoot, storeDir } = await scenario('nested-ambiguous');
  await appendLockedPackages(projectRoot, [
    'js-tokens@4.0.0',
    "'js-tokens@9.0.1(typescript@5.9.2)'",
  ]);

  await assert.rejects(
    getReferences(path.join(projectRoot, 'package.json'), ['js-tokens'], { storeDir }),
    /other packages install it at 2 versions: 4\.0\.0, 9\.0\.1/,
  );
});

async function appendLockedPackages(projectRoot: string, keys: string[]): Promise<void> {
  const lockfile = path.join(projectRoot, 'pnpm-lock.yaml');
  const text = await fs.readFile(lockfile, 'utf8');
  const entries = keys.map((key) => `  ${key}:\n    resolution: {integrity: sha512-x}\n`).join('');
  await fs.writeFile(lockfile, `${text.trimEnd()}\n${entries}`);
}

async function scenario(
  label: string,
): Promise<{ projectRoot: string; storeDir: string; tempDir: string }> {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), `agent-reference-get-${label}-test-`));
  const projectRoot = path.join(tempDir, 'project');
  await fs.cp(path.join(repoRoot, 'fixtures/pnpm-basic'), projectRoot, { recursive: true });
  return { projectRoot, storeDir: path.join(tempDir, 'store'), tempDir };
}

function metadataFor(
  source: { path: string; commit: string },
  name: string,
  version: string,
): Record<string, object> {
  return {
    [`${name}@${version}`]: {
      name,
      version,
      repository: { type: 'git', url: source.path },
      gitHead: source.commit,
    },
  };
}

async function createSourceRepo(
  parentDir: string,
  name: string,
  version: string,
): Promise<{ path: string; commit: string }> {
  const repoPath = path.join(parentDir, `${name}-source`);
  await fs.mkdir(repoPath, { recursive: true });
  await git(['init', '-b', 'main'], repoPath);
  await git(['config', 'user.email', 'agent-reference@example.test'], repoPath);
  await git(['config', 'user.name', 'agent-reference Test'], repoPath);
  await git(['config', 'commit.gpgSign', 'false'], repoPath);
  await fs.writeFile(path.join(repoPath, 'package.json'), JSON.stringify({ name, version }));
  await git(['add', '-A'], repoPath);
  await git(['commit', '-m', `${name} ${version}`], repoPath);
  return { path: repoPath, commit: await git(['rev-parse', 'HEAD'], repoPath) };
}

async function git(args: string[], cwd: string): Promise<string> {
  const result = await execFileAsync('git', args, { cwd, encoding: 'utf8' });
  return result.stdout.trim();
}
