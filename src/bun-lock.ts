import { readJsoncFile } from './fs-utils.ts';
import { dependenciesFromPackageJsonDirectives } from './package-json.ts';
import { isExactRegistryVersion, parsePackageAtVersion } from './package-utils.ts';
import type { PackageReference, LockfileProjectContext } from './types.ts';

interface BunLock {
  lockfileVersion?: number;
  packages?: Record<string, [string, ...unknown[]]>;
}

export async function scanBunDependencies(
  context: LockfileProjectContext,
): Promise<PackageReference[]> {
  const lockfile = await readJsoncFile<BunLock>(context.lockfilePath);

  return dependenciesFromPackageJsonDirectives(context, ({ name }) => {
    const entry = lockfile.packages?.[name];
    const descriptor = Array.isArray(entry) ? entry[0] : null;
    if (typeof descriptor !== 'string') return null;

    const parsed = parseBunPackageDescriptor(descriptor);
    return parsed?.name === name && isExactRegistryVersion(parsed.version) ? parsed.version : null;
  });
}

/**
 * Every exact version of one package in the resolved tree. `packages` is keyed by install
 * path (`parent/name` for a nested copy), so the descriptor, not the key, names the package.
 */
export async function bunLockedVersions(lockfilePath: string, name: string): Promise<string[]> {
  const lockfile = await readJsoncFile<BunLock>(lockfilePath);
  const versions = new Set<string>();

  for (const entry of Object.values(lockfile.packages ?? {})) {
    const descriptor = Array.isArray(entry) ? entry[0] : null;
    if (typeof descriptor !== 'string') continue;
    const parsed = parseBunPackageDescriptor(descriptor);
    if (parsed?.name === name && isExactRegistryVersion(parsed.version)) {
      versions.add(parsed.version);
    }
  }

  return [...versions];
}

function parseBunPackageDescriptor(descriptor: string): { name: string; version: string } | null {
  const normalized = descriptor.startsWith('npm:') ? descriptor.slice(4) : descriptor;
  const parsed = parsePackageAtVersion(normalized);
  if (parsed) return parsed;

  const npmIndex = normalized.lastIndexOf('@npm:');
  if (npmIndex > 0) {
    return parsePackageAtVersion(
      `${normalized.slice(0, npmIndex)}@${normalized.slice(npmIndex + '@npm:'.length)}`,
    );
  }

  return null;
}
