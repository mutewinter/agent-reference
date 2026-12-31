# Decisions

One Markdown file per decision, named for the date it was made: `YYYY-MM-DD-short-slug.md`. Sections: Context, Decision, Consequences. Decisions are superseded by newer decisions, never rewritten; strike a superseded row here and link its replacement.

| Date | Decision |
| --- | --- |
| 2026-08-19 | [Materialize lazily, on demand](2026-08-19-lazy-materialization.md) |
| 2026-08-19 | [Materialization state lives in the store, not the project](2026-08-19-state-in-the-store.md) |
| 2026-08-19 | ~~[Packages entries are exceptions, not an inventory](2026-08-19-packages-as-exceptions.md)~~, superseded by [coordinates, not queries](2026-08-20-coordinates-not-queries.md) |
| 2026-08-19 | [Two config scopes with a leak guardrail; no links kind](2026-08-19-scopes-and-no-links-kind.md) |
| 2026-08-19 | [Any directory is a project](2026-08-19-any-directory-is-a-project.md) |
| 2026-08-19 | [Sets replace groups](2026-08-19-sets-replace-groups.md) |
| 2026-08-19 | [Locating a reference is its own verb](2026-08-19-locating-is-a-verb.md) |
| 2026-08-20 | [init briefs the agent instead of scaffolding a config](2026-08-20-init-briefs-the-agent.md) |
| 2026-08-20 | [A config entry is a coordinate, never a query](2026-08-20-coordinates-not-queries.md) |
| 2026-08-20 | [The installed skill is a stub; the guide is served by the CLI](2026-08-20-a-stub-on-disk-and-a-served-guide.md) |
| 2026-08-20 | [Commit history needs no affordance; the checkout is already a worktree](2026-08-20-history-needs-no-affordance.md) |
| 2026-08-20 | [A local reference is a path, folder or file alike](2026-08-20-a-path-is-a-path.md) |
| 2026-08-24 | [The ecosystem belongs to the coordinate; the package manager belongs to the output](2026-08-24-the-ecosystem-belongs-to-the-coordinate.md) |
| 2026-08-24 | [The stylesheet is the design system, and the linter enforces it](2026-08-24-the-stylesheet-is-the-design-system.md) |
| 2026-08-25 | [One references map, and a set is a reference that resolves to several paths](2026-08-25-one-references-map.md) |
| 2026-08-25 | [One command, three installs: turbo in single-package mode](2026-08-25-one-command-three-installs.md) |
| 2026-08-25 | [Two readers, one URL: the site answers agents in markdown](2026-08-25-two-readers-one-url.md) |
| 2026-08-26 | [One shape for a reference, and a description is required](2026-08-26-one-shape-for-a-reference.md) |
| 2026-08-26 | [The site hosts the schema, not a package CDN](2026-08-26-the-site-hosts-the-schema.md) |
| 2026-08-28 | [The parsed config is one list, because the namespace is one namespace](2026-08-28-the-parsed-config-is-one-list.md) |
| 2026-08-28 | [The CLI checks the stub on disk against the one it ships](2026-08-28-the-cli-checks-its-own-stub.md) |
| 2026-09-01 | [The page answers why before how](2026-09-01-the-page-answers-why-before-how.md) |
| 2026-09-10 | [Usage is recorded locally, and stays there](2026-09-10-usage-is-recorded-locally.md) |
| 2026-09-10 | [The guess leads the first screen, and the page shows the chain before the examples](2026-09-10-the-guess-leads.md) |
| 2026-09-10 | [A run is attributed only when it says so](2026-09-10-a-run-is-attributed-only-when-it-says-so.md) |
| 2026-09-10 | [The pitch is counted, not claimed, off the reader's own transcripts](2026-09-10-the-pitch-is-counted-not-claimed.md) |
| 2026-09-23 | [Activity counts what agents read, off their transcripts](2026-09-23-activity-counts-what-agents-read.md) |
| 2026-11-29 | [A worktree reads the main checkout's local config](2026-11-29-a-worktree-reads-the-main-checkouts-local-config.md) |
| 2026-11-29 | [get mentions a stale skill copy, once a day](2026-11-29-get-mentions-a-stale-skill-once-a-day.md) |
| 2026-12-31 | [get prints the path on stdout and what it is on stderr](2026-12-31-get-prints-the-path-on-stdout.md) |
