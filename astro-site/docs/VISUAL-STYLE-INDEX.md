# Visual Style Index for thordraperjr.com

Catalog of visual, diagram, interactive explainer, and presentation deck components in `astro-site/src/components/`. The canonical palette and motion rules live in `.github/instructions/visual-system.instructions.md`. Historical component rows below are not a route manifest; verify current source and the route tests before treating a listed post as live.

## 1. Design Token Baseline

Every visual component on `thordraperjr.com` uses the Paper-First Japanese Traditional palette and scoped component CSS (`<style>`). Never self-reference CSS custom properties (`--token: var(--token, ...)` fails `tests/palette.test.mjs`). The allowlist is not a contrast check; verify rendered text on its actual background.

| Role | Token / Hex | Usage rule |
| --- | --- | --- |
| Primary accent (Hanada) | `#006284` / `#004B66` | Navigation and interactive controls on paper; use Mizu on dark stages |
| Dark-stage accent (Mizu) | `#A5DEE4` | Kickers, active controls, signal lines and readable labels on dark stages |
| Signal (Shu) | `#CC543A` | Sparing key proof, active markers, and callout borders; verify small text contrast |
| Paper ground (Shironeri) | `#FCFAF2` / `#F7F3E6` / `#FFFDF4` / `#EAE3D2` | Reading surfaces, elevated cards and dividers |
| Dark stage (Kon / Ai) | `#0F2540` / `#0B1B30` / `#2B5F75` / `#1D4557` | Terminal replays, orbital loops, and full-screen dark decks |
| Ink (Sumi) | `#1C1C1C` / `#434343` / `#5A626A` | Primary, secondary and muted text on paper; `#91989F` is Ginnezumi for dark-stage metadata |

Standing visual rules:
1. Embed every article visual inside `<Figure size="text|feature|wide|full"><ComponentName /></Figure>` (enforced by `tests/visualizations.test.mjs`).
2. Wrap every CSS animation or JS timer loop with `@media (prefers-reduced-motion: reduce)` and expose static or step-by-step fallbacks.
3. Keep styles scoped inside each `.astro` component so ordinary articles never load specialist deck CSS (enforced by `tests/asset-ownership.test.mjs`).
4. Match the visual archetype to the article's subject; never stamp identical templates onto unrelated posts.

## 2. Visual Archetype Summary

Historical Phase 2 snapshot; not current route, component or publication counts:
- **Total Astro components:** 61 (7 layout/chrome components + 54 visual/diagram/deck components)
- **Visual component breakdown:** 38 interactive/animated (20 interactive+animated, 9 interactive, 9 CSS-animated) and 16 static
- **Article visual coverage:** 36 of 52 published posts (69.2%) embed 71 `<Figure>` blocks; 16 shorter/narrative `.md` posts remain intentionally text-first.

## 3. Archetype Catalog

### Archetype A: Animated Control-Plane and Pipeline Flow Diagrams (Interactive + Animated SVG)

Interactive SVG request/data/state flows with scenario tabs, step replay, and live inspector panels.

| Component | Pattern | Reduced Motion | Posts Using It |
| --- | --- | --- | --- |
| `Agent365ControlPlaneFlow.astro` | Interactive + animated SVG (ALLOW/BLOCK/Browser-Bypass tabs, sidecars, Replay) | Yes | `2026-11-29-governing-code-first-agents-agent-365.mdx` |
| `Agent365ControlPlaneTopology.astro` | Interactive enterprise architecture SVG (Container+Sidecar vs. Managed Endpoint + Cloud/Hybrid/Lab stack toggle) | Yes | `2026-11-29-governing-code-first-agents-agent-365.mdx` |
| `CopilotDevOpsLoop.astro` | Interactive + animated SVG (4-stage DevOps loop, Replay) | Yes | `2025-06-04-github-copilot-devops-lab.mdx` |
| `CopilotPrStateMachine.astro` | Interactive + animated SVG (Verified vs. Re-scope loop, Replay) | Yes | `2026-06-18-copilot-pr-sessions.mdx` |
| `DecisionFrameworkFlow.astro` | Interactive + animated SVG (Framework-first vs. One-off toggle) | Yes | `2021-05-06-framework.mdx` |
| `TwitterPowerBiPipeline.astro` | Interactive + animated SVG (5-stage ETL pipeline, Replay) | Yes | `2021-08-19-twitter-to-powerbi.mdx` |

### Archetype B: Interactive Orbital Loops, Steppers, and Progression Ladders (Interactive + Animated)

Multi-stage conceptual loops, career/maturity ladders, and timelines with clickable nodes and guided playback.

| Component | Pattern | Reduced Motion | Posts Using It |
| --- | --- | --- | --- |
| `ActiveLearningLoop.astro` | Interactive + animated (PQ4R vs. Feynman switcher, Replay) | Yes | `2021-06-10-learning.mdx` |
| `CyberPathProgression.astro` | Interactive + animated (4-rung SVG career ladder, stepper) | Yes | `2024-08-10-cyberpath.mdx` |
| `FourReposTimeline.astro` | Interactive + animated (4-repo milestone selector, playback) | Yes | `2026-09-02-four-repos-that-taught-me-ai.mdx` |
| `GoalCascadeStepper.astro` | Interactive + animated (Wish -> SMART -> Tasks cascade) | Yes | `2021-05-13-goal-methodology.mdx` |
| `IdentityMaturityLadder.astro` | Interactive + animated (4-stage identity maturity climb) | Yes | `2026-09-03-mfa-everywhere-is-where-identity-programs-stall.mdx` |
| `MomentumFlywheel.astro` | Interactive + animated SVG (5-habit orbital flywheel) | Yes | `2021-04-22-creating-your-momentum.mdx` |
| `RadiologyAugmentationCurve.astro` | Interactive + animated SVG (2016 forecast vs. 2025 outcome) | Yes | `2026-06-03-nobody-stopped-training-radiologists.mdx` |
| `RuntimeControlChart.astro` | Interactive + animated (Runtime control boundary explorer) | Yes | `2026-03-15-when-ai-app-becomes-an-agent.mdx` |

### Archetype C: Terminal Command-and-Response Replays and State Simulators (Interactive + Animated)

Dark-stage simulated CLI/terminal transcripts and declarative state diff engines with scenario switching.

| Component | Pattern | Reduced Motion | Posts Using It |
| --- | --- | --- | --- |
| `Agent365TerminalReplay.astro` | Interactive + animated (CLI scenario tabs + Replay) | Yes | `2026-11-29-governing-code-first-agents-agent-365.mdx` |
| `IacStateLifecycle.astro` | Interactive (Plan / Apply / Drift diff simulator) | Yes | `2021-09-01-iac.mdx` |

### Archetype D: Interactive Explorers, Matrices, Filters, and Maps (Interactive)

Filterable comparison explorers, rubric matrices, architecture diffs, and geographic/zero-trust maps.

| Component | Pattern | Reduced Motion | Posts Using It |
| --- | --- | --- | --- |
| `AzureToAwsMap.astro` | Interactive (category filter + search service translator) | Yes | `2021-07-31-azure-to-aws.mdx` |
| `BlogModernizationDiff.astro` | Interactive (Before / Side-by-Side / After switcher) | Yes | `2025-07-22-modernizing-my-blog-with-ai.mdx` |
| `CharlotteArtsMap.astro` | Interactive (Blue Line venue filter and map) | No (non-animated) | `2026-04-12-charlotte-arts-things-to-do.mdx` |
| `DigitalIndependenceMatrix.astro` | Interactive (Level 1/2/3 sovereignty rubric filter) | Yes | `2026-09-22-digital-independence-rubric.mdx` |
| `M365CoverageMatrix.astro` | Interactive (E3 / E5 / E7 capability matrix) | Yes | `2026-10-06-m365-e3-e5-e7-security-coverage.mdx` |
| `M365ZtaMap.astro` | Interactive (embed wrapper for `/visuals/m365-zta-map.html`) | No (iframe host) | `2026-10-06-m365-e3-e5-e7-security-coverage.mdx` |
| `PortableSkillAnatomy.astro` | Interactive (4-layer Context vs. Capability inspector) | Yes | `2026-06-09-agentic-tool-the-agent-can-carry.mdx` |

### Archetype E: CSS-Animated Process Loops and Workflow Maps (Animated)

Lightweight CSS-keyframe diagrams that convey sequence, layering, or continuous loops without client JavaScript.

| Component | Pattern | Reduced Motion | Posts Using It |
| --- | --- | --- | --- |
| `AgentActionLoop.astro` | CSS animated loop | Yes | `2026-06-23-first-pull-request.mdx` |
| `AgentHarnessLayers.astro` | CSS animated layered stack | Yes | `2026-07-30-vscode-agentic-harness.mdx` |
| `AgenticSocialLoop.astro` | CSS animated publication loop | Yes | `2026-07-04-social-posts-as-a-byproduct.mdx` |
| `CopilotVisualWorkflow.astro` | CSS animated multi-scene workflow | Yes | `2026-08-11-how-my-website-becomes-a-presentation.mdx` |
| `GatewayProcessMap.astro` | CSS animated transit process map | Yes | `2026-07-08-price-the-curb-finish-the-station.mdx` |
| `GitHubFlowModernized.astro` | CSS animated branch/PR flow | Yes | `2026-06-23-first-pull-request.mdx` |
| `PerformanceNarrative.astro` | CSS animated narrative visual | Yes | `2026-05-08-performance-narrative-oct-apr.mdx` |
| `PresentationWorkflowMap.astro` | CSS animated article-to-deck pipeline | Yes | `2026-06-25-presentation-workflow.mdx` |
| `SessionRunOfShow.astro` | CSS animated workshop timeline | Yes | `2026-06-23-first-pull-request.mdx` |
| `WhatIsGitHub.astro` | CSS animated concept diagram | Yes | `2026-06-23-first-pull-request.mdx` |
| `WorkshopTools.astro` | CSS animated tool stack | Yes | `2026-06-23-first-pull-request.mdx` |

### Archetype F: Full-Screen Presentation Decks and Multi-Scene Narratives (Interactive + Animated)

Dual-mode read/present decks wired to `src/scripts/presentationDeck.client.ts` (enforced by `tests/presentation-controller.test.mjs`).

| Component | Pattern | Reduced Motion | Posts / Routes Using It |
| --- | --- | --- | --- |
| `WalkingDeck.astro` | Interactive + animated 5-slide navy deck | Yes | `2026-05-01-walking-deck.mdx`, `/career/walking-deck/present/` |
| `FirstPullRequestDeck.astro` | Interactive + animated workshop deck | Yes | `/tech/first-pull-request/present/` |
| `AllAboardRichSlide.astro` | CSS animated slide renderer (invoked by `AllAboardSlide.astro`) | Yes | `2026-05-28-all-aboard.mdx` |
| `AllAboardSlide.astro` | Static wrapper delegating to `AllAboardRichSlide.astro` | N/A | `2026-05-28-all-aboard.mdx` |
| `CareerDevelopmentPlan.astro` | Interactive + animated career roadmap | Yes | `2026-03-24-career-development-plan.mdx` |
| `ThreeNewYears.astro` | Interactive + animated 3-year narrative deck | Yes | `2026-05-04-three-new-years-three-words.mdx` |

### Archetype G: Static Architecture Topologies, Reference Cards, Matrices, and Callout Notes (Static)

High-clarity static diagrams, Graph primitive stacks, scorecards, and platform boundary callouts where motion would add noise.

| Component | Pattern | Posts Using It |
| --- | --- | --- |
| `Agent365DefenseMatrix.astro` | Static threat/control matrix | `2026-11-29-governing-code-first-agents-agent-365.mdx` |
| `Agent365GraphPrimitives.astro` | Static Graph type pill card stack | `2026-11-29-governing-code-first-agents-agent-365.mdx` |
| `Agent365OsBoundaryNote.astro` | Static accent-bordered caveat callout | `2026-11-29-governing-code-first-agents-agent-365.mdx` |
| `Agent365TelemetryScorecard.astro` | Static dual-sink telemetry scorecard | `2026-11-29-governing-code-first-agents-agent-365.mdx` |
| `AgentEcosystemGovernance.astro` | Static tiered governance diagram | `2026-10-20-agent-risk-governance.mdx` |
| `CareerSignalMap.astro` | Static before/after resume signal map | `2026-08-09-my-resume-forgot-i-could-sell.mdx` |
| `DiffPreview.astro` | Static code diff panel | `2026-06-23-first-pull-request.mdx` |
| `JiraMcpPaths.astro` | Static 4-path MCP routing comparison | `2026-12-07-managing-mcp-connections.mdx` |
| `McpApimConnectionFlow.astro` | Static 3-layer MCP control flow (Agent 365 + GSA + APIM/LiteLLM) | `2026-12-07-managing-mcp-connections.mdx` |
| `McpGuideComparison.astro` | Static coverage/licensing/telemetry tables | `2026-12-07-managing-mcp-connections.mdx` |
| `McpScenarioArchitectures.astro` | Static 3-scenario MCP architecture cards | `2026-12-07-managing-mcp-connections.mdx` |
| `McpSourceRefs.astro` | Helper used inside MCP components | Internal helper for `Mcp*.astro` |
| `TokenSilos.astro` | Static token-silo architecture comparison | `2026-08-31-ai-transformation-is-not-a-second-stack.mdx` |
| `WorkshopObjectives.astro` | Static workshop objective grid | `2026-06-23-first-pull-request.mdx` |

### Site Layout and Chrome Components (Non-Visual)

`AboutPage.astro`, `ArticleBody.astro`, `Figure.astro`, `PostHeader.astro`, `PostPagination.astro`, `PostReadingTools.astro`, `ResumeTimeline.astro`.

## 4. Guidance for Future Wholesale Refactors

1. **Palette swaps:** Use canonical Japanese Traditional hex values or non-self-referencing local aliases. To shift the site palette wholesale, update global tokens in `src/styles/global.css` first, then sweep component `<style>` blocks by archetype and verify with `npm test` (`tests/palette.test.mjs`).
2. **Motion and accessibility audits:** Filter this index by Archetypes A, B, C, E, and F when auditing animation timings or keyboard navigation. Every interactive script initializes cleanly on both `DOMContentLoaded` and `astro:page-load`.
3. **Bundle and CSS budget:** Keep visual CSS scoped inside each component and avoid importing shared heavyweight JS libraries. Verify `tests/asset-ownership.test.mjs` after any refactor so ordinary articles remain under the 90 KB CSS cap.
4. **Adding a new visual:** Choose the lightest archetype that carries the structural load, place the component in `src/components/`, wrap it in `<Figure size="wide">` inside an `.mdx` post (removing any legacy `layout: post` frontmatter key), run `voice_lint.py`, `npm run build`, and `npm test`, and append one row to the matching archetype table in this document.

## 5. Visual QA and Evidence

- Run `npm run check` from `astro-site/`. The browser gate discovers all non-redirect HTML routes, including standalone HTML and `/404.html`. It records route counts separately from test counts, checks rendered clipping and selected contrast, and saves failures under ignored `astro-site/.artifacts/visual-qa/`.
- Run `node scripts/deck-audit.mjs --deck=walking` (or `first-pr` / `website-presentation`), optionally with `--viewport=mobile-port` or `--url=...`. It discovers section IDs from the rendered DOM, navigates real controls, checks boundaries and ink clipping, and exits nonzero on failures. It uses the dev server when available or starts a static server from `dist/`.
- Review rendered desktop `1280x900`, laptop `1214x770`, and mobile `390x844` screenshots. Separate layout/overlap, contrast/typography, and duplicate-CTA review. Exercise changed states, keyboard and touch paths, and reduced motion; DOM metrics alone are not a visual pass.
- The weekly website job keeps selected screenshots and a short summary under ignored `astro-site/.artifacts/visual-qa/<date>-<sha>/`, and delivers selected images to `#website`. Routine output is not committed; keep it for 14 days. Promote only important written reviews to `.github/reviews/`.
