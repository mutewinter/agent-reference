import path from 'node:path';

import { displayPath } from './fs-utils.ts';
import { getCommand, KEEP_REFERENCE_NOTE } from './problems.ts';
import { sanitizeRelayedLine } from './text-utils.ts';
import type {
  AgentReferenceProblem,
  AgentReferenceStatusEntry,
  AgentReferenceStatusReport,
  ConfigScope,
} from './types.ts';

export interface StatusFormatOptions {
  /** ANSI color. Callers decide from the stream: a TTY without NO_COLOR set. */
  color: boolean;
  /** Shorten home paths to `~/...`. Only for humans; piped output keeps literal paths. */
  tilde: boolean;
}

const ANSI = { green: '32', yellow: '33', red: '31', dim: '2' } as const;

type AnsiColor = keyof typeof ANSI;

const STATUS_COLORS: Partial<Record<AgentReferenceStatusEntry['status'], AnsiColor>> = {
  ready: 'green',
  stale: 'yellow',
  missing: 'red',
  unresolvable: 'red',
};

/**
 * Status for humans and agents alike: references grouped under the config file that
 * declared them, one self-describing line each, with fields present only when they carry
 * data. `--json` is the machine format; nothing here needs to be parsed positionally.
 */
export function formatStatusReport(
  report: AgentReferenceStatusReport,
  options: StatusFormatOptions,
): string {
  const sections: string[] = [];

  // Anything actionable goes first: a reader that stops early must still see the work.
  if (report.nextSteps.length > 0) {
    sections.push(`next steps:\n${report.nextSteps.map((step) => `  ${step}`).join('\n')}\n`);
  }
  if (report.problems.length > 0) {
    // The note tells a reader not to delete a reference. That is the wrong advice unless some
    // problem is about a reference: a config leak is fixed by moving the entry, and a fact
    // about the project is not about any reference at all.
    const keepNote = report.problems.some((problem) => problem.about === undefined)
      ? `\n\n  ${KEEP_REFERENCE_NOTE}`
      : '';
    sections.push(`problems:\n${report.problems.map(formatProblem).join('\n')}${keepNote}\n`);
  }

  if (report.references.length === 0) {
    sections.push(emptyStateHint(report));
    return sections.join('\n');
  }

  const shared = report.references.filter((entry) => entry.scope !== 'local');
  const local = report.references.filter((entry) => entry.scope === 'local');
  if (shared.length > 0) {
    pushSection(
      sections,
      scopeSection(
        fileLabel(report.configPath, 'agent-reference.json', 'shared'),
        'shared',
        shared,
        report.references,
        report.sets,
        options,
      ),
    );
  }
  if (local.length > 0) {
    pushSection(
      sections,
      scopeSection(
        fileLabel(report.localConfigPath, 'agent-reference.local.json', localLabel(report)),
        'local',
        local,
        report.references,
        report.sets,
        options,
      ),
    );
  }

  const provenance = provenanceLine(report, options);
  if (provenance) sections.push(provenance);

  const footer = footerLine(report, options);
  if (footer) sections.push(footer);

  return sections.join('\n');
}

function pushSection(sections: string[], section: string | null): void {
  if (section !== null) sections.push(section);
}

/**
 * Keeps relayed multi-line text visibly nested under the line that introduced it, so git's
 * stderr cannot be mistaken for the tool's own next line of output.
 */
function indentWrapped(value: string, indent: string): string {
  return value
    .split('\n')
    .map((line, index) => (index === 0 ? line : `${indent}${line.trim()}`))
    .join('\n');
}

export function formatProblem(problem: AgentReferenceProblem): string {
  const lines = [
    indentWrapped(
      `  [${problem.severity}] ${problem.reference ? `${problem.reference}: ` : ''}${problem.summary}`,
      '    ',
    ),
    indentWrapped(`    fix: ${problem.fix}`, '      '),
  ];

  if (problem.configPatch) {
    const patch = JSON.stringify(problem.configPatch, null, 2)
      .split('\n')
      .map((line) => `    ${line}`)
      .join('\n');
    lines.push(`    add to ${problem.configFile ?? 'agent-reference.json'}:\n${patch}`);
  }

  return lines.join('\n');
}

/**
 * Sets render as their own subsections, headed by the name they are addressed by with the
 * description beneath it. The name is the point: an agent reading this has to be able to
 * pass it straight back to `get`, and a heading that printed only the description left the
 * handle discoverable in `--json` and nowhere else.
 */
function scopeSection(
  header: string,
  scope: ConfigScope,
  entries: AgentReferenceStatusEntry[],
  all: AgentReferenceStatusEntry[],
  sets: AgentReferenceStatusReport['sets'],
  options: StatusFormatOptions,
): string | null {
  const lines: string[] = [];

  const unset = entries.filter((entry) => entry.sets.length === 0);
  lines.push(...entryLines(unset, 2, options));

  for (const set of sets) {
    // A set belongs to the file that declared it; its members may come from
    // either. Filtering the heading by member scope printed a set split across
    // both files twice, each half captioned as the whole.
    if (set.scope !== scope) continue;
    const members = all.filter((entry) => entry.sets.includes(set.name));
    if (members.length === 0) continue;
    if (lines.length > 1) lines.push('');
    lines.push(...setHeading(set, members.length, options), ...entryLines(members, 4, options));
  }

  // A file whose every entry is a member of a set declared in the other one has
  // nothing of its own to show, and a heading with no rows under it reads as a
  // file that failed to load.
  if (lines.length === 0) return null;
  return `${paint(header, 'dim', options.color)}\n${lines.join('\n')}\n`;
}

function setHeading(
  set: AgentReferenceStatusReport['sets'][number],
  memberCount: number,
  options: StatusFormatOptions,
): string[] {
  const count = `set · ${memberCount} ${memberCount === 1 ? 'reference' : 'references'}`;
  const lines = [`  ${set.name}  ${paint(count, 'dim', options.color)}`];
  if (set.description) {
    lines.push(
      `  ${' '.repeat(set.name.length + 2)}${paint(`"${sanitizeRelayedLine(set.description)}"`, 'dim', options.color)}`,
    );
  }
  return lines;
}

function entryLines(
  entries: AgentReferenceStatusEntry[],
  indent: number,
  options: StatusFormatOptions,
): string[] {
  if (entries.length === 0) return [];
  const width = Math.max(...entries.map((entry) => entry.name.length)) + 2;
  const pad = ' '.repeat(indent);
  const lines: string[] = [];

  for (const entry of entries) {
    const fragments = [
      kindLabel(entry),
      paintStatus(entry, options.color),
      ...primaryFragments(entry, options),
    ];
    lines.push(`${pad}${entry.name.padEnd(width)}${fragments.join(' · ')}`);
    if (entry.description) {
      lines.push(
        `${pad}${' '.repeat(width)}${paint(`"${sanitizeRelayedLine(entry.description)}"`, 'dim', options.color)}`,
      );
    }
  }

  return lines;
}

/**
 * Every row answers the same question: where does this come from? A package reads as its
 * registry, so the column runs `npm \u00b7 git \u00b7 file \u00b7 folder` rather than saying
 * `package`, which is the least informative word available when everything in the file is a
 * package in some sense. A path reference reads as what it turned out to be, because "folder"
 * and "file" are what a reader is actually looking for and the config declares neither; a
 * missing one falls back to the kind, since nothing is there to have a shape.
 */
function kindLabel(entry: AgentReferenceStatusEntry): string {
  if (entry.kind === 'path') return entry.pathType ?? 'path';
  if (entry.kind === 'package') return entry.ecosystem ?? 'package';
  return entry.kind;
}

/**
 * Where package versions are read from, said once rather than on every package line: it is
 * one fact about the project, not a property of each reference. The absent case earns the
 * words, because nothing is installed for a pin to be checked against and a bare
 * `get <name>` then answers from the registry rather than from this project.
 */
function provenanceLine(
  report: AgentReferenceStatusReport,
  options: StatusFormatOptions,
): string | null {
  if (!report.references.some((entry) => entry.kind === 'package')) return null;

  const absent =
    "so nothing installed is available to check these versions against, and a bare get <name> resolves the registry's latest";

  let text: string;
  if (report.lockfileUnreadable && report.lockfilePath) {
    // Named rather than called absent: there is a lockfile, and the difference decides
    // whether the fix is to add one or to generate it in a format this reads.
    text = `${path.basename(report.lockfilePath)} could not be read, ${absent}`;
  } else if (report.lockfilePath) {
    text = `package versions read from ${path.relative(report.projectRoot, report.lockfilePath) || report.lockfilePath}`;
  } else {
    text = `no lockfile here, ${absent}`;
  }

  return `${paint(text, 'dim', options.color)}\n`;
}

/** The datum that matters for this entry right now; never a `-` placeholder. */
function primaryFragments(
  entry: AgentReferenceStatusEntry,
  options: StatusFormatOptions,
): string[] {
  const shownPath = (): string => displayPath(entry.path, { tilde: options.tilde });

  if (entry.kind === 'path') {
    return [shownPath()];
  }

  if (entry.kind === 'git') {
    if (entry.status === 'ready') return [shownPath()];
    if (entry.status === 'stale')
      return [sanitizeRelayedLine(entry.requested ?? ''), getCommand(entry.name)];
    return [sanitizeRelayedLine(entry.requested ?? '')];
  }

  switch (entry.status) {
    case 'ready':
      return [
        `${entry.currentVersion}${entry.confidence ? ` ${entry.confidence}` : ''}`,
        shownPath(),
      ];
    case 'stale':
      return [
        `lockfile ${entry.currentVersion}, checkout ${entry.clonedVersion}`,
        getCommand(entry.name),
      ];
    case 'declared':
      return entry.currentVersion ? [entry.currentVersion] : [];
    default:
      return ['see problems above'];
  }
}

function footerLine(
  report: AgentReferenceStatusReport,
  options: StatusFormatOptions,
): string | null {
  const { declared, stale } = report.summary;
  if (declared === 0 && stale === 0) return null;

  // Counted against the whole list, not on its own: "1 declared" under five references reads
  // as a wrong total rather than as the one thing not fetched yet.
  const total = report.references.length;
  const parts: string[] = [];
  if (declared > 0) parts.push(`${declared} of ${total} not fetched yet, which is normal`);
  if (stale > 0) parts.push(paint(`${stale} stale`, 'yellow', options.color));
  parts.push('agent-reference get <name>');
  return `${parts.join(' · ')}\n`;
}

/**
 * An empty status is the front door, so it explains the tool instead of shrugging. The
 * strongest hint is that `get` already works here with no setup at all.
 */
function emptyStateHint(report: AgentReferenceStatusReport): string {
  const lines = [
    'No references configured here.',
    '',
    'agent-reference get <spec> materializes readable source on demand, with no config:',
    '  a dependency name, name@version, owner/repo, a git URL, or a path',
  ];

  if (report.installedPackageCount > 0) {
    const count = report.installedPackageCount;
    lines.push(
      `  This project's lockfile holds ${count} ${count === 1 ? 'dependency' : 'dependencies'}; any of their names works.`,
    );
  }

  lines.push(
    '',
    'Declare durable references in agent-reference.json (committed, shareable) or',
    'agent-reference.local.json (machine paths, gitignored). agent-reference schema prints the format.',
    '',
  );

  return lines.join('\n');
}

/**
 * A worktree reads the main checkout's local config, and says so: that file is the one to
 * edit, and one written beside the worktree's own config would replace it there.
 */
function localLabel(report: AgentReferenceStatusReport): string {
  const dir = report.localConfigPath ? path.dirname(report.localConfigPath) : null;
  return dir && dir !== report.projectRoot ? `this machine, read from ${dir}` : 'this machine';
}

function fileLabel(configPath: string | null, fallback: string, label: string): string {
  return `${configPath ? path.basename(configPath) : fallback} (${label})`;
}

function paintStatus(entry: AgentReferenceStatusEntry, color: boolean): string {
  const code = STATUS_COLORS[entry.status];
  return code ? paint(entry.status, code, color) : entry.status;
}

function paint(text: string, color: AnsiColor, enabled: boolean): string {
  return enabled ? `\u001b[${ANSI[color]}m${text}\u001b[0m` : text;
}
