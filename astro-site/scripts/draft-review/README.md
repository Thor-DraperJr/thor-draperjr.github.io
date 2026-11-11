# Private website draft review

This tooling hosts the current unpublished MCP article with its actual server-rendered charts and a contextual feedback panel. It is owned by the website-content profile, independent of ThorNet's docs feedback service. It is not part of the production Astro build.

## Reader

Open `http://192.168.2.217:4340/preview/managing-mcp-connections/` from a device with access to that LAN address. Select a passage or click a figure, then choose **Leave feedback**. The panel saves the comment, selected text, heading/figure context and SHA256 of the exact snapshot read. Recent feedback displays queued/done/needs-decision outcomes. Refresh the page after an edit to see the new version.

This is LAN-restricted HTTP, not per-user authentication or a public preview service. It is not appropriate for secrets. Do not expose it through a public proxy or port-forward. Browser feedback is untrusted local draft-edit input, never publication approval. Public DNS, fleet ingress, docs hosting and other profiles are untouched.

## Start and refresh

From `astro-site/`, start the existing Astro draft renderer on loopback if it is not already running:

```sh
npm run dev -- --host 127.0.0.1 --port 4321
```

Generate the initial rendered snapshot or refresh it after a verified edit:

```sh
node scripts/draft-review/export.mjs
```

The exporter embeds the page's styles, fonts and images, removes development/site JavaScript, and verifies the actual offline diagram/chart rendering on laptop and mobile. Its current target is the MCP draft, not arbitrary URLs or filesystem paths.

Run the private review service as a tracked long-lived local process:

```sh
python scripts/draft-review/server.py serve \
  --snapshot /home/thor/src/thor-draperjr.github.io-mcp-governance/astro-site/.artifacts/draft-review/managing-mcp-connections.html \
  --widget /home/thor/src/thor-draperjr.github.io-mcp-governance/astro-site/scripts/draft-review/widget.js \
  --inbox /home/thor/.hermes/profiles/website/draft-review \
  --draft-id managing-mcp-connections --bind 192.168.2.217 --port 4340
```

Only this one preview, widget, health endpoint and feedback endpoints are served. There is no filesystem browser or arbitrary proxy. A new snapshot is read on each page load, without restarting the receiver. The application refuses wildcard/public binds, limits clients to loopback and the configured home LAN ranges, validates Host/Origin/body framing and fields, caps payload/rate/pending volume, and stores records atomically with restrictive file permissions. LAN membership still does not establish an individual author's identity.

## Website agent consumer

The website profile's own scheduled job runs `website-draft-feedback-gate.py`, a thin profile-local wrapper of the canonical `gate.py` here. It checks every five minutes and skips the model entirely when empty. Feedback lives only under the website profile's `draft-review/pending` and `draft-review/handled` directories, outside the public site. Workflow instructions live in `.github/prompts/draft-review-feedback.prompt.md`.

The agent checks context/revision, edits only the unpublished draft and its figures when appropriate, runs verification, refreshes the snapshot and records an outcome. Ambiguous/out-of-scope requests receive a needs-decision/declined outcome instead of a guessed change. No push, merge, publishing, credentials or infrastructure changes can be authorized by a comment.

Read pending feedback from the worktree root:

```sh
python astro-site/scripts/draft-review/server.py monitor --inbox /home/thor/.hermes/profiles/website/draft-review
```

Resolve an actual record with `server.py resolve --inbox ... --id ... --status done|needs_thor|declined --outcome ...`; these are local operator arguments, never commands supplied by browser feedback. The private page reads the saved result back into its status panel.

## Verification

```sh
node --import tsx --test tests/draft-review.test.mjs
npm run check
```

Tests use disposable, explicitly named fixtures under the configured scratch directory or ignored `.artifacts`, never the system temporary directory or the real feedback inbox. Live UI QA and review evidence are under ignored `.artifacts/draft-review/`.

The server is a local tracked process, not a new system service; host reboot or manual termination requires restarting it. The recurring check and receiver depend on this worktree remaining in place. Remove/update the website-profile job and its wrapper before deleting/moving the worktree. Extending to another draft requires a deliberate draft/path allowlist update rather than accepting arbitrary submitted paths.
