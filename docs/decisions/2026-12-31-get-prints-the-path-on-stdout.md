# get prints the path on stdout and what it is on stderr

## Context

`get` printed one line per reference for a person to read: the name, an arrow, the path, and how sure the version was. `--path` printed the path by itself, for a shell variable, and the skill, the guide and `get --help` all said to use it there.

An audit of local agent sessions found 287 `$(agent-reference get ...)` captures. 151 of them, by 107 agents, left `--path` out, and in 64 the next command failed on a path with the name in front of it. 88 cut the path out of the line with a pipeline, in more than a dozen ways. The instruction was in front of those agents and did not reach the command, so the default has to be the thing a capture wants.

## Decision

The path is all `get` writes to stdout, one per line. The name and confidence go to stderr on a line above it, and a problem goes to stderr below it. Where both streams reach the same place, as in a terminal or an agent's tool output, they read in that order.

`--path` stays, and leaves out the naming line. `--json` is unchanged.

Printing the old line when stdout and stderr share a destination, and the path alone when they do not, was the alternative that would have changed the least on screen. It would also have shown an agent one format and handed its next capture another, which is how the extractors came to be written.

## Consequences

- An extractor that requires the arrow, such as `sed -n 's/^name -> //p'`, matches nothing and yields an empty string. One that strips through the arrow if it is there still works, and so does `tail -1`.
- A caller that sends stderr to `/dev/null` no longer sees that a checkout is unverified, as was already so with `--path`.
- The skill described the old line, so its wording changes and every installed copy reads as stale once.
