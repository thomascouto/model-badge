# model-badge

[![ci](https://github.com/thomascouto/model-badge/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/thomascouto/model-badge/actions/workflows/ci.yml)
[![canary](https://github.com/thomascouto/model-badge/actions/workflows/canary.yml/badge.svg)](https://github.com/thomascouto/model-badge/actions/workflows/canary.yml)
[![release](https://img.shields.io/github/v/release/thomascouto/model-badge)](https://github.com/thomascouto/model-badge/releases/latest)
[![license](https://img.shields.io/github/license/thomascouto/model-badge)](LICENSE)

A [Claude Code](https://claude.com/claude-code) mod that shows which git branch,
model and effort level each task is running on, in a band above the prompt.

```
feat/x - opus-5-5 @ high
fix/y - haiku-5-5 @ low  Find configs
```

The first row is the main conversation and stays between turns. Each running
subagent adds a row with its task description, removed when it finishes. A
subagent working in its own worktree shows that worktree's branch.

## Install

At the prompt of a terminal session:

```
/plugin install model-badge --marketplace thomascouto/model-badge
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```
claude plugin install model-badge --marketplace thomascouto/model-badge
```

In the desktop app, where `/plugin` does not run: click **+** next to the prompt
box, then **Plugins**, **Add marketplace** with `thomascouto/model-badge`, then
**Add plugin**.

## Update

New versions are listed under
[Releases](https://github.com/thomascouto/model-badge/releases). Third-party
marketplaces do not update by themselves by default:

```
claude plugin marketplace update model-badge
claude plugin update model-badge@model-badge
```

Restart Claude Code to apply.

## Colors

`model @ effort` is colored by effort level. Exact shades follow your terminal
palette.

| Effort | Color |
|---|---|
| `low` | green |
| `medium` | cyan |
| `high` | yellow |
| `xhigh` | magenta |
| `max` | red |
| numeric or `n/a` | default |

`n/a` means the request carried no effort setting.

## Limitations

- Rows appear after the first model request following installation.
- Branch, model and effort refresh on each model request, so a checkout,
  `/model` or `/effort` between turns shows on your next message.
- A branch too long for the row is shortened with `…`.
- Outside a git repository, or on a detached `HEAD`, only `model @ effort` shows.
- The effort shown is the one the request asks for; a limit may lower what is
  actually sent.
- Workflow agents are not listed by the engine, so their row has no task
  description and uses the session's branch.

## Compatibility

Built on Claude Code 2.1.334. The mod API is in early access and may change
between releases.

## Development

```
claude plugin validate .
claude plugin test .
claude --plugin-dir .
```

## Releasing

`main` changes only through squash-merged pull requests. The PR title becomes
the commit message, must be a
[Conventional Commit](https://www.conventionalcommits.org), and decides the next
version:

| Title | Release |
|---|---|
| `fix:`, `perf:`, `revert:` | patch |
| `feat:` | minor |
| any type with `!`, such as `feat!:` or `refactor!:` | minor while below 1.0, major after |
| `docs:`, `style:`, `chore:`, `refactor:`, `test:`, `build:`, `ci:` | none |

[release-please](https://github.com/googleapis/release-please) keeps a release PR
with the next version and changelog. Merging it creates the GitHub release and
the `vX.Y.Z` and `model-badge--vX.Y.Z` tags. Do not edit `version` by hand.

A bot opens and updates that PR, so CI does not start on it: close and reopen it
just before merging.

CI runs on a pinned Claude Code version. The `canary` workflow runs it weekly on
the latest one; GitHub disables that schedule after 60 days without activity, so
re-enable it under **Actions** if that happens.

## License

MIT
