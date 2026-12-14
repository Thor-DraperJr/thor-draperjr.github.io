# Co-writing through contextual feedback: draft review

## Author brief

Thor requested a public article about co-writing articles and managing documentation through in-page comments followed by agent action. His position is that this interaction is worth standardizing wherever he maintains written material. This task drafts the article only; it does not change other systems, networking, the existing preview service or publication state.

## Artifact and argument

- Branch/worktree: `content/comment-to-change`, `/home/thor/src/thor-draperjr.github.io-comment-to-change`, created from freshly fetched `origin/main` at `037c0e5`. Existing worktrees and uncommitted MCP/feedback work were left untouched.
- Canonical file: `astro-site/src/content/posts/2026-11-01-comment-where-you-read.md`.
- Title: **I Want to Comment Where I'm Reading**.
- Date verified from host clock: 2026-11-01.
- Main prose: 1,110 words; voice-linter count: 1,203, zero problems.
- Draft state: `draft: true`; no commit, push, merge or deployment in this task.

The opening uses the real misunderstanding over removing paragraph-level review numbers versus cutting article text. It proceeds to co-writing substantive drafts, reviewing rendered diagrams/prose, carrying target/version/request/owner/outcome with feedback, and returning a visible verified result. Editing and publication remain separate decisions. Standardization is an intent, not an already completed organization-wide rollout. The documentation interaction is grounded in Thor's explicit report; the article-preview rollout is expressly still underway. Illustrative feedback quotes are labeled as examples, not invented past events.

## Public evidence and privacy

Two sources only, both actually used: W3C Web Annotation Data Model (text-quote selector and resource representation/state concepts) and GitHub's review-comment/suggested-change/resolved-conversation documentation. Full readable source bodies and literal evidence quotes are in the website profile's task-local `comment-to-change/ledger.json` and snapshots. Evidence verification passes. No reference-padding or market/adoption claims. Personal experience, design choices and preferences are explicitly Thor's rather than vendor factual claims.

No network addresses, firewall logs, credentials, other profiles' data, customer/internal Microsoft information or unrelated website material is in the public draft. The article does not claim that comments authenticate an individual or authorize infrastructure changes.

## Visual and reading delivery

A static read → comment → scoped edit → verify → review line is the compact visual cue. A separate elaborate figure is deferred until Thor adopts the prose framing; no extra component/code feature was introduced to support this draft.

Rendered on loopback at `http://127.0.0.1:4322/tech/comment-where-you-read/` for local verification only. Generated a self-contained HTML reading snapshot at `/home/thor/.hermes/profiles/website/cache/scratch/comment-to-change/comment-where-you-read.html`, with embedded styles/fonts and no JavaScript/network requirement for reading. This is explicitly an optional reading snapshot, NOT the hosted feedback service, and is not presented as reader-network-access verification. Only named main headings are numbered in the review snapshot; no paragraph/subsection labels were added. Canonical public headings remain unnumbered.

Laptop/mobile offline rendering, page width, source-link bounds, exact current rollout qualification and outside-source paragraphs were checked. Inspected actual mobile opening and laptop feedback-loop captures. The optional site field-index navigation clipped at laptop width; the reading export removes it without changing the source/public layout. Re-captured and inspected the final clean snapshot. Other inert site controls/dev scripts are removed from that reading copy.

## Validation

Baseline and final production checks passed: 59 public pages, 43 tests, zero failures. New draft slug is absent from production article/archive/feed/search output files. Voice/evidence verification and diff whitespace check passed. Dependency install reported existing lockfile audit/engine warnings; no dependencies or lockfile were changed and no security-clean claim is made.

Independent editorial/experience/public-claims review `deleg_bca1400e` is pending. Earlier MCP or preview reviews are not acceptance of this new article.
