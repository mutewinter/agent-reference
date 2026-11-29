# get mentions a stale skill copy, once a day

Supersedes the "two places" part of [the CLI checks the stub on disk](2026-08-28-the-cli-checks-its-own-stub.md).

## Context

`status` has warned about every stale skill copy since that decision. On the author's machine two repositories kept a copy one rewording behind for two months, through 46 `status` runs that each printed the warning. The fix line told the agent to copy the file over and say so; agents read it as noise beside the task they were given, and the user, who is the one who can approve replacing a file they own, never saw it. `status` warnings were also never written to the usage log, so `activity` could not show it either.

## Decision

`get`, the command agents run most, reports a stale copy as well, on stderr whatever the output format, and at most once a day per copy. When it last did is recorded in the store, next to the per-project state, and a store that cannot be written to means the notice repeats rather than that `get` fails. The notice is written to the usage log as a warning.

The warning, on both commands, now leads with telling the user, and says why: they do not see this output, and every session works from the old wording until the copy is replaced. Replacing it stays theirs to approve.

One directory reached by two names is one copy. A project that links `.claude/skills` to `.agents/skills` had every finding about its skill reported twice.

## Consequences

- A stale copy is said at most once a day by `get` and every time by `status`. Once a day is a guess at the rate that reaches a user without training an agent to skip it; the usage log can now count whether copies get replaced after it.
- The skill text itself is unchanged, since rewording it would make every copy on every machine stale at once.
