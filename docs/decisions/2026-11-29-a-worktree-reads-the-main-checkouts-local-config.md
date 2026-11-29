# A worktree reads the main checkout's local config

## Context

`agent-reference.local.json` is gitignored by design: it holds machine paths and private references, and `validate` fails a repository that commits it. `git worktree add` checks out tracked files alone, so a linked worktree gets the committed `agent-reference.json` and never the local file beside it. Project resolution stops at the nearest directory holding either config, and the worktree holds the shared one, so every local reference vanished there while the shared ones kept working.

Nothing said so. A name declared only locally was no longer a declared name, so `get` read it as a package, found whatever the registry has under that name, and told the agent to add a `repository` override to the committed config for a package nobody meant. On the author's machine, `get` of a local-scope name failed 10 of 12 times from inside a worktree, against 3 of 174 for the same name from main checkouts. Worktrees are where agents increasingly work, since a harness that isolates a subagent puts it in one.

Copying the file into each worktree from a setup script was the alternative. It fixes only the worktrees that script creates, and each copy is a second local config that drifts from the first the moment either is edited.

## Decision

A directory in a linked worktree with no local config of its own reads the one at the same place in the main checkout. The worktree is recognized from the files git writes, its `.git` file and the git dir's `commondir`, rather than by running git, so it costs a few reads and needs no git on the path. A submodule, a bare repository's worktree, and a main checkout are not linked worktrees and read only their own file.

Relative paths in the borrowed file are resolved against the main checkout, where they were written. `../company-api` from the main checkout names its sibling; resolved from a worktree on another disk it would name nothing.

The rule "the nearest config wins and nothing merges" stands. A worktree that writes its own local file reads that one alone. `status` labels the borrowed file with the directory it came from, so an agent editing local config edits the file that is actually being read.

## Consequences

- Project resolution also anchors on a worktree directory whose main-checkout counterpart holds a local config, so a worktree of a repository with no committed config still resolves to the right root.
- An edit to the main checkout's local file reaches every worktree immediately, which is the point; there is no per-worktree override short of a full local file.
- A worktree whose main checkout has been deleted reads nothing, the same as before.
