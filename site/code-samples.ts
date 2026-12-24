// Everything the examples are made of, shared by the site and by the README.
// The JSON here is highlighted at build time by the plugin in vite.config.ts;
// the terminal output further down is not, because the Term component paints
// the colors the CLI itself prints rather than the ones a generic shell
// grammar would guess at.
export const samples = {
  shared: {
    lang: 'jsonc',
    code: `{
  "references": {
    "effect": {
      "source": "npm:effect@4.0.0-rc.111",
      "description": "v4's own examples; the ones online are v3"
    },
    "effect-docs": {
      "source": "github:Effect-TS/website",
      "directory": "apps/web/src/content/docs/v4",
      "description": "The v4 docs the site does not publish"
    },
    "pi": {
      "source": "github:earendil-works/pi",
      "description": "A small terminal coding agent, in TypeScript"
    }
  }
}`,
  },

  siblings: {
    lang: 'jsonc',
    code: `{
  "references": {
    "api": {
      "source": "../api",
      "description": "Acme's API"
    },
    "workers": {
      "source": "../workers",
      "description": "Acme's background workers"
    },
    "shared": {
      "source": "../shared",
      "description": "Acme's shared code"
    }
  }
}`,
  },

  repos: {
    lang: 'jsonc',
    code: `{
  "references": {
    "remotion": {
      "source": "github:remotion-dev/remotion",
      "description": "Video in React, and the renderers behind it"
    },
    "codex": {
      "source": "github:openai/codex",
      "description": "OpenAI's coding agent, written in Rust"
    }
  }
}`,
  },

  global: {
    lang: 'jsonc',
    code: `{
  "references": {
    "dotfiles": {
      "source": "~/.dotfiles",
      "description": "My shell, editor and git config"
    },
    "personal": {
      "source": "~/code/personal",
      "description": "Everything I write for myself"
    },
    "work": {
      "source": "~/code/work",
      "description": "Everything I write for the company"
    },
    "forks": {
      "source": "~/code/forks",
      "description": "Upstream repos I have patched"
    }
  }
}`,
  },

  together: {
    lang: 'jsonc',
    code: `{
  "references": {
    "harnesses": {
      "description": "How other agents solve the same problems",
      "references": {
        "pi": {
          "source": "github:earendil-works/pi",
          "description": "The smallest of the three, in TypeScript"
        },
        "codex": {
          "source": "github:openai/codex",
          "description": "Rust, with the sandbox and the approval flow"
        },
        "opencode": {
          "source": "github:anomalyco/opencode",
          "description": "Its tests sit beside each tool"
        }
      }
    }
  }
}`,
  },

  // Two projects in the same checkout tree, pinning two versions of one
  // dependency. A version belongs in the value and never in the key, so one
  // config cannot name two of them; two projects on a machine can, which is
  // the whole reason the store is machine-wide rather than per project.
  storeWeb: {
    lang: 'jsonc',
    code: `{
  "references": {
    "effect": {
      "source": "npm:effect@4.0.0-rc.111",
      "description": "v4's own examples; the ones online are v3"
    },
    "pi": {
      "source": "github:earendil-works/pi",
      "description": "A small terminal coding agent, in TypeScript"
    }
  }
}`,
  },

  storeApi: {
    lang: 'jsonc',
    code: `{
  "references": {
    "effect": {
      "source": "npm:effect@3.19.4",
      "description": "v3, which this service is built on"
    }
  }
}`,
  },

  // Two entries quoted from the file `inUse` links to, with a comment standing
  // for the ones around them. Re-check them against it when either changes.
  instrument: {
    lang: 'jsonc',
    code: `{
  "references": {
    // …
    "just-bash": {
      "source": "github:vercel-labs/just-bash",
      "description": "Upstream of the workspace sandbox; read before steering the agent around sandbox behavior"
    },
    "agent-browser": {
      "source": "github:vercel-labs/agent-browser",
      "description": "Browser-automation CLI for agents, a native Rust binary. Upstream of the agent's browser tool."
    },
    // …
  }
}`,
  },
};

/**
 * The key the build-time highlighter files the shipped skill under. It is read
 * from `skills/agent-reference/SKILL.md` by `blocks.ts` rather than copied
 * here, so the page cannot show a version of the skill nobody has installed.
 */
export const SKILL_SAMPLE = 'skill';

/**
 * Folder layouts. `[[name]]` marks an entry the panel beside it declares, so
 * the eye can join the two; the markers are read off before the line is drawn.
 */
export const trees = {
  siblings: `~/code/acme/
├── web/
│   └── agent-reference.local.json
├── [[api/]]
├── [[workers/]]
└── [[shared/]]`,

  /**
   * Where setup leaves the skill. The project copy is the one worth drawing,
   * because it sits beside the config it points at; the machine-wide copy is a
   * line of prose instead, since a second tree of one directory says nothing.
   */
  skill: `~/code/acme/web/
├── .claude/skills/agent-reference/
│   └── [[SKILL.md]]
├── agent-reference.json
└── package.json`,

  global: `~/
├── agent-reference.local.json
├── [[.dotfiles/]]
└── code/
    ├── [[personal/]]
    ├── [[work/]]
    └── [[forks/]]`,

  /**
   * What two `get`s of one package leave on disk, with no entry in any
   * config: the repository behind each version, side by side, because a
   * checkout is keyed by version and two versions are two checkouts. The
   * root is the readable form of the path the page uses everywhere.
   */
  checkout: `~/.agent-reference/src/
├── [[ai@6.0.43]]/
│   └── packages/ai/
│       ├── CHANGELOG.md
│       └── src/
└── [[ai@7.0.78]]/
    └── packages/ai/
        ├── CHANGELOG.md
        └── src/`,

  /**
   * The store those two configs produce, and the only place the how-it-works
   * section explains itself: the notes ride on the lines they describe, because
   * this is a diagram people look at rather than a paragraph they read. One
   * mirror and two worktrees for effect is the whole point of the pairing, so
   * the two notes that earn a line are the ones that say why. Host, owner and
   * repository nest as deeply as the remote's own path does; the lines here
   * collapse that chain onto one row, since what matters is the mirror against
   * the commits checked out of it, not the depth. A trailing slash marks the
   * directories that would otherwise read as files: a bare mirror already
   * announces itself with `.git`, a commit name does not. The host is left off
   * every path for the same reason the chain is collapsed: the panel is half
   * a page wide, and the notes have to fit beside the longest line. This is the one
   * place on the page a commit appears, since this is the section about the
   * store as it is, and each one carries the version it was resolved from,
   * underlined against the source in the config that named it.
   */
  store: `~/.agent-reference/
├── git/ # one clone per repo
│   ├── Effect-TS/effect.git
│   └── earendil-works/pi.git
├── src/ # a worktree per version
│   ├── Effect-TS/effect/[[6ba41e59c827]]/ # 4.0.0-rc.111
│   ├── Effect-TS/effect/[[c41d80f2b3e5]]/ # 3.19.4
│   └── earendil-works/pi/[[dcd461925db2]]/ # tip of main
└── state/ # one file per project
    ├── web-a3f81c0426.json
    └── api-5c02e7d1b8.json`,
};

/**
 * Agent transcripts, keyed so an example can name the one it pairs with. Not
 * highlighted: the Session component paints them the way a harness does, and
 * underlines the names that correspond to the panel beside it, since that
 * correspondence is what an example exists to show.
 *
 * `today` and `after` are the first screen, and carry no prompt: what an agent
 * does when it needs a library and what each attempt got back, against what
 * the tool gives it. The guess leads, because it is the one whose cost a
 * reader has paid personally: it ends in a build that failed rather than in
 * tokens nobody watched. It is also the one block that names another library,
 * since it needs an API that actually moved, and `useVirtual` became
 * `useVirtualizer` between two majors of `@tanstack/react-virtual`. Effect
 * carries the rest: the bundle and the markup on the left are the two things
 * the right reads as they were written, `src/FileSystem.ts` of the effect
 * package at that tag and the v4 FileSystem page out of the website
 * repository, quoted verbatim less blank lines. A result the agent did not
 * read to the end closes on `… +N lines`, the way a harness folds a long
 * one; N counts the lines of the file after the ones shown, so it is true of
 * the file rather than a number that looked right. The bundle line on the
 * left is the pattern rather than the package: Effect's own published build
 * keeps its comments, and the row stands for the many that do not. Each of
 * those two is one line, because that is what a minified bundle and a fetched
 * page are: the elisions that used to chop them into column-width pieces were
 * the narrow pane of one surface written into the source of all three, and an
 * image of that reads as text cut for no reason. Every surface cuts them its
 * own way now, and none of them cuts the data. A result line marked `! ` went
 * wrong and `+ ` went right; the markers are read off before the line is
 * painted. `[[name]]` anywhere in a transcript marks a name the config or the
 * tree beside it declares, so the eye can join the two.
 *
 * Paths are the readable form, not the literal one. The store keys a checkout
 * by commit, and a commit is not something a person reads, so the page names
 * the repository and, for a package, the version the commit was resolved
 * from. The repository paths under them are real, and the tools they name
 * are the few that show the agent using what it was handed. Re-check the
 * quoted lines before swapping a library.
 */
export const terminals = {
  today: `* Update(src/List.tsx)
  ⎿ const rows = useVirtual({
* Bash(pnpm tsc --noEmit)
  ⎿ ! error TS2305: no exported member 'useVirtual'
* Read(node_modules/effect/dist/FileSystem.js)
  ⎿ ! import*as t from"./Array.js";import*as e from"./Effect.js";import*as n from"./internal/fileSystem.js";var r=t=>e.fail(new n({module:"FileSystem",method:t})),o=class extends r{readFile(t){return e.suspend(()=>this.readFileString(t,"utf-8"))}…
* WebFetch(effect.website/docs/platform/file-system)
  ⎿ ! <!doctype html><html lang="en" class="dark"><head><meta charset="utf-8"><title>FileSystem | Effect</title></head><body><nav class="sidebar"><a href="/docs/getting-started">Getting Started</a></nav><div class="prose"><h1>FileSystem</h1><p>The…`,

  after: `* Bash(agent-reference get effect)
  ⎿ effect@4.0.0-rc.111 -> ~/.agent-reference/src/effect@4.0.0-rc.111
* Read(…/effect@4.0.0-rc.111/packages/effect/src/FileSystem.ts)
  ⎿ + /**
    +  * Read the contents of a file.
    +  */
    + readonly readFile: (
    +   path: string
    + ) => Effect.Effect<Uint8Array, PlatformError>
    … +1051 lines
* Bash(agent-reference get effect-docs)
  ⎿ effect-docs -> ~/.agent-reference/src/effect-website/docs/v4
* Read(…/docs/v4/platform/file-system.mdx)
  ⎿ + **Example** (Reading a File as a String)
    + \`\`\`ts twoslash
    + import { Effect, FileSystem } from "effect"
    + import { NodeServices, NodeRuntime } from "@effect/platform-node"
    + //      ┌─── Effect<void, PlatformError, FileSystem>
    + //      ▼
    + const program = Effect.gen(function* () {
    +   const fs = yield* FileSystem.FileSystem
    +   // Reading the content of the same file where this code is written
    +   const content = yield* fs.readFileString("./index.ts", "utf8")
    +   console.log(content)
    + })
    … +39 lines`,

  /**
   * The first screen's failure, run again with the skill installed: the same
   * ask, the source read at the version the registry resolves, and the export
   * that actually exists written into the same file. `index.tsx` is where
   * `useVirtualizer` is declared in that package, so the path is the one the
   * agent would open.
   */
  virtual: `> add a virtualized list here
* Skill(agent-reference)
* Bash(agent-reference get @tanstack/react-virtual)
  ⎿ @tanstack/react-virtual@3.14.11 -> ~/.agent-reference/src/react-virtual@3.14.11
* Read(…/react-virtual@3.14.11/packages/react-virtual/src/index.tsx)
  ⎿ export function useVirtualizer<
* Update(src/List.tsx)
  ⎿ + const rows = useVirtualizer({`,

  session: `> Implement an edit tool like [[pi]]'s, using [[Effect]] v4
* Bash(agent-reference get [[effect]])
  ⎿ effect -> ~/.agent-reference/src/effect@4.0.0-rc.111
* Bash(agent-reference get [[effect-docs]])
  ⎿ effect-docs -> ~/.agent-reference/src/effect-website/docs/v4
* Read(…/docs/v4/platform/file-system.mdx)
* Update(agent-reference.json)
  ⎿ + "[[pi]]": { "source": "github:earendil-works/pi", … }
* Bash(agent-reference get [[pi]])
  ⎿ pi -> ~/.agent-reference/src/pi
* Read(…/pi/packages/coding-agent/src/core/tools/edit.ts)`,

  remotion: `> can [[remotion]] render a video right in the browser? if so wire it up
* Bash(agent-reference get [[remotion]])
  ⎿ remotion -> ~/.agent-reference/src/remotion
* Read(…/remotion/packages/webcodecs/README.md)
* Update(src/Export.tsx)
> copy [[codex]]'s shell approval flow into ours
* Bash(agent-reference get [[codex]])
  ⎿ codex -> ~/.agent-reference/src/codex
* Read(…/codex/codex-rs/core/src/exec_policy.rs)
* Update(src/approval.ts)`,

  ai: `> upgrade the chat route to ai v7
* Bash(agent-reference get ai)
  ⎿ [[ai@6.0.43]] -> ~/.agent-reference/src/ai@6.0.43/packages/ai
* Bash(agent-reference get ai@7.0.78)
  ⎿ [[ai@7.0.78]] -> ~/.agent-reference/src/ai@7.0.78/packages/ai
* Read(…/ai@7.0.78/packages/ai/CHANGELOG.md)
* Update(src/routes/chat.ts)`,

  set: `> Implement context compaction based on how other [[harnesses]] do it
* Bash(agent-reference get [[harnesses]])
  ⎿ [[pi]] -> ~/.agent-reference/src/pi
    [[codex]] -> ~/.agent-reference/src/codex
    [[opencode]] -> ~/.agent-reference/src/opencode
* Read(…/coding-agent/src/core/compaction/compaction.ts)`,
};

/**
 * What the prompt in Get started leaves behind, in the order it happens. The
 * question this answers is the one a reader has right after deciding to paste
 * it: what lands on my machine, and how does the agent know it is there. Three
 * steps, because the chain is three long and stops being interesting after the
 * agent runs the command. The last one is the first screen's failure run
 * again, so the page closes the loop it opened rather than asserting it did.
 */
export interface SetupStep {
  title: string;
  note: string;
  tree?: keyof typeof trees;
  file?: { label: string; sample: string };
  session?: keyof typeof terminals;
  marks?: string[];
}

export const setup: { heading: string; lead: string; steps: SetupStep[] } = {
  heading: 'What setup installs',
  lead: 'A CLI that puts source on disk, and a skill that tells your agent when to run it. The skill is a plain `SKILL.md`, so it can ship in a plugin or a team skills repo.',
  steps: [
    {
      title: "A SKILL.md goes in your agent's skills folder",
      note: 'Machine-wide or in this project. Your agent asks which before it writes anything.',
      tree: 'skill',
      marks: ['SKILL.md'],
    },
    {
      title: 'The skill says when to reach for the tool',
      note: 'Only the description stays in context between tasks. The rest loads when the skill fires.',
      file: { label: '.claude/skills/agent-reference/SKILL.md', sample: SKILL_SAMPLE },
    },
    {
      title: 'Your agent runs the CLI when it needs the source',
      note: "The first screen's task again, this time with the source on disk.",
      session: 'virtual',
    },
  ],
};

/**
 * The tool on a real project, and the one section that is only on the page. It
 * points a person at another product, which is an ad in the context of an agent
 * that asked what this tool does, so page-markdown.ts leaves it out and
 * tests/agent-files.test.ts checks that it stays out. The same goes for
 * `credit`, which closes the footer.
 */
export const inUse = {
  heading: 'In use',
  title: 'Instrument is built with it',
  tagline: 'The best AI workspace for everyday work.',
  note: "It's open source, and the coding agents that work on it use this file.",
  action: 'Get Instrument',
  url: 'https://instrument.work/?utm_source=agent-reference&utm_content=in-use',
  file: {
    label: 'instrument/agent-reference.json',
    more: 'See the whole file on GitHub',
    url: 'https://github.com/instrument-org/instrument/blob/main/agent-reference.json',
  },
};

/** What the footer says after "Made by a human", on the page alone. */
export const credit = {
  lead: 'That human also makes',
  name: 'Instrument',
  rest: ', the best AI workspace for everyday work.',
  url: 'https://instrument.work/?utm_source=agent-reference&utm_content=footer',
};

/**
 * One example, on the site and in the README. Every key here names an entry in
 * one of the maps above, so a snippet renamed in `samples` or a tree dropped
 * from `trees` fails to typecheck rather than rendering an empty panel. A
 * `config` is a file the agent wrote, with an optional line under it and the
 * keys in it that the session or the tree beside it names, which are marked
 * the same way; a `tree` is a folder layout; a `session` is the agent using
 * what the panels beside it declare. Not every example has a config: the one
 * about package versions has no file to show, because none is needed.
 */
export interface Example {
  title: string;
  session?: keyof typeof terminals;
  tree?: keyof typeof trees;
  config?: { file: string; sample: keyof typeof samples; note?: string; marks?: string[] };
}

/**
 * The examples section, opening on the agent using the tool, then in the
 * order somebody meets these needs. Titles say what the tool does for the
 * agent; the panels say the rest, and the one line of prose in the section
 * sits under the file it is about.
 */
export const examples: Example[] = [
  {
    title: 'Your agent uses agent-reference',
    session: 'session',
    config: {
      file: 'agent-reference.json',
      sample: 'shared',
      marks: ['effect', 'effect-docs', 'pi'],
      note: 'Committed beside your `package.json`. Your agent writes it and adds to it as it goes.',
    },
  },
  {
    title: 'Clones repositories on demand',
    session: 'remotion',
    config: { file: 'agent-reference.json', sample: 'repos', marks: ['remotion', 'codex'] },
  },
  {
    title: 'Points your agent at other folders on your computer',
    tree: 'siblings',
    config: {
      file: 'web/agent-reference.local.json',
      sample: 'siblings',
      marks: ['api', 'workers', 'shared'],
    },
  },
  {
    title: 'Checks out the full source for exact package versions',
    session: 'ai',
    tree: 'checkout',
  },
  {
    title: 'Declares references once, for every agent on your computer',
    tree: 'global',
    config: {
      file: '~/agent-reference.local.json',
      sample: 'global',
      marks: ['~/.dotfiles', '~/code/personal', '~/code/work', '~/code/forks'],
    },
  },
  {
    title: 'Groups references under one name',
    session: 'set',
    config: {
      file: 'agent-reference.json',
      sample: 'together',
      marks: ['harnesses', 'pi', 'codex', 'opencode'],
    },
  },
];

/**
 * Two configs and the disk they leave behind. The tree carries its own notes, so
 * everything this section has to say is in the picture: the prose around it is
 * one line in and one line out, and a reader who skips both has still seen it.
 * Two projects rather than one, because a single mirror against two worktrees is
 * the thing worth showing, and only two projects can pin two versions at once.
 * Neither config carries a path reference: a path is read where it already is,
 * so it would put a line on the left with nothing to answer it on the right.
 */
export interface HowItWorks {
  heading: string;
  lead: string;
  configs: Array<{ file: string; sample: keyof typeof samples; marks: string[] }>;
  tree: keyof typeof trees;
  cache: string;
}

export const howItWorks: HowItWorks = {
  heading: 'How it works',
  lead: 'Your agent handles all of this, so skip it if you like. Two projects pin two versions of the same dependency and share one store.',
  configs: [
    {
      file: 'web/agent-reference.json',
      sample: 'storeWeb',
      marks: ['npm:effect@4.0.0-rc.111', 'github:earendil-works/pi'],
    },
    { file: 'api/agent-reference.json', sample: 'storeApi', marks: ['npm:effect@3.19.4'] },
  ],
  tree: 'store',
  cache:
    'All of it is cache. Delete any of it and the next `get` rebuilds what it needs, mirror first, network last. `agent-reference store --prune` drops the checkouts that have gone unused.',
};

/**
 * The page's own words, shared so the README says them too rather than keeping
 * a second copy that drifts. `tagline` also names the browser tab and heads the
 * link preview; `description` is the meta description, and the only line of
 * prose a search result or a social card gets, so it says what the thing does
 * rather than what shape it ships in. `lead` is the one sentence the markdown
 * surfaces set under the tagline; the page itself shows rather than says it.
 */
export const copy = {
  title: 'agent-reference',
  tagline: 'Give your agents the source',
  lead: 'A CLI your agent uses to read the source of your dependencies at the version you have installed, plus any repo or folder you point it at.',
  description:
    'Give your agents the source. A CLI your agent uses to read the real source of your dependencies, at the version you have installed, plus any repo or folder you point it at.',
  /**
   * The first screen: what an agent does today when it needs a library, and
   * what it does with the tool. The headings name whose session each is, and
   * the sessions say the rest.
   */
  hero: {
    before: 'Your agent, without the source',
    after: 'Your agent, with the source',
    // What the two pictures of that screen say, for a reader who gets the alt
    // text instead: a screen reader, a terminal, or a renderer with images off.
    beforeAlt:
      'An agent writing useVirtual from memory, the compiler rejecting it, then reading a minified bundle out of node_modules and fetching a docs site that answers in markup.',
    afterAlt:
      'An agent running agent-reference get effect, then reading the source of FileSystem.ts, comments and all, and the FileSystem docs page as its author wrote it.',
    aside: 'Any questions?',
    asideUrl: 'https://www.youtube.com/watch?v=F0kCYP_iPtg',
  },
  /**
   * The section headings the page states outright rather than taking from the
   * data under them. They are here so the markdown the site serves and the
   * README both head those sections the way the page does.
   */
  getStarted: {
    heading: 'Get started',
    summaryLabel: 'TL;DR',
    lead: "Give your agent this prompt; it'll handle the rest.",
  },
  agent: {
    heading: 'Let your agent set it up',
  },
  /**
   * The second thing to do, for the reader who is not convinced there is a
   * problem. It counts the four failures the first screen shows, out of that
   * reader's own history, which is the only evidence that beats "I have never
   * seen that happen to me". The line about the machine is not a disclaimer:
   * it is the first question anybody asks of a tool that reads their sessions.
   */
  audit: {
    heading: 'Not sure your agents need it?',
    note: 'Counts what they did without source, out of the transcripts your harness already wrote. Nothing is sent anywhere.',
  },
  install: {
    heading: 'Prefer to install it yourself?',
    note: 'Run `npm install -g agent-reference`, then `agent-reference init` in your project and follow the printed setup brief.',
  },
  examples: {
    heading: 'Examples',
  },
  commands: {
    heading: 'The commands',
    // Two of them earn the exception, and they are the pair a person actually
    // types: one before any of this is installed and one after, both answering
    // a question about the machine rather than about the project.
    note: 'Your agent runs most of these. The two you run yourself are `audit`, before installing anything, and `activity`, afterward.',
  },
};

/**
 * Lines past which a block is folded rather than laid out in full: clamped
 * behind a button on the page, inside a disclosure in markdown. `help` prints
 * every verb and every flag and the skill is a whole file; everything else on
 * either surface comes in under this.
 */
export const FOLD_LINES = 24;

/** The setup command included in the prompt a person hands their agent. */
export const quickStart = 'npx agent-reference@latest init';

/** The one sentence a person hands their agent. The site and the README share it. */
export const setupPrompt = `Set this project up for agent-reference: run \`${quickStart}\` and follow the brief it prints.`;

/** The one command a person runs themselves, and the only one on the page. */
export const auditCommand = 'npx agent-reference@latest audit';
