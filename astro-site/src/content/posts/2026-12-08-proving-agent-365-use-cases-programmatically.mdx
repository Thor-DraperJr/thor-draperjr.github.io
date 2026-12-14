---
title: "Programmatically Evaluating Microsoft Agent 365"
date: 2026-12-08
updated: 2026-12-10
categories: [tech]
tags: [technical, ai, security, governance, agent-365, entra, defender, purview, opentelemetry]
draft: false
excerpt: "An end-to-end engineering guide to evaluating Microsoft Agent 365 posture via Microsoft Graph, Defender Advanced Hunting, Global Secure Access, and OpenTelemetry using the zero-secret agent365-eval-kit."
---

Right after you enable Microsoft Agent 365 in a tenant, you can evaluate most of its governance posture directly through Microsoft Graph, Microsoft Defender Advanced Hunting, Global Secure Access (GSA), and OpenTelemetry without clicking through five admin portals. Every runnable script referenced below lives in [Thor-DraperJr/agent365-eval-kit](https://github.com/Thor-DraperJr/agent365-eval-kit).

## 1. Prerequisites and permissions

### Where to run the evaluation

1. **Azure Cloud Shell (fastest, zero local setup)**: Open `https://shell.azure.com` (Bash). `az`, `python3`, and `git` are pre-installed and pre-authenticated to your tenant. Use Cloud Shell's **ephemeral session (no storage account required)** or any sandbox Azure subscription.
2. **Local workstation or CI runner**: If your organization restricts Cloud Shell, run the exact same commands on macOS, Linux, or Windows PowerShell/WSL with Python 3.10+, Azure CLI (`az`), and outbound HTTPS access to `login.microsoftonline.com`, `graph.microsoft.com`, and `agent365.svc.cloud.microsoft`.

### Tenant prerequisites (no Global Administrator required)

1. **Microsoft Agent 365 enabled** in your Microsoft Entra and Microsoft 365 tenant.
2. **Register the evaluation app**: **Cloud Application Administrator** or **Application Administrator** (or any user if `Users can register applications = Yes`) runs `bootstrap_app.py --browser-consent` to create the single-tenant app, upload a local X.509 certificate, and print a one-click consent link.
3. **One-time admin consent**: **Privileged Role Administrator** (typically activated for 15 minutes via PIM; Global Administrator is not required) approves the consent link once and optionally assigns **Compliance Administrator** to the app's service principal for `UC-20`. Once consented, running `eval_a365.py` requires **zero Entra admin roles**.

### Permissions

Authentication uses a locally generated RS256 X.509 certificate (`client_assertion`) with **zero static client secrets**.

| Mode | Scope | Permissions granted |
|---|---|---|
| **Read-only (default)** | Identity & Registry | `AgentIdentity.Read.All`, `AgentIdentityBlueprint.Read.All`, `Application.Read.All`, `AgentInstance.Read.All`, `User.Read.All` |
| **Read-only (default)** | Governance & Access | `Policy.Read.All`, `EntitlementManagement.Read.All`, `LifecycleWorkflows.Read.All`, `AuditLog.Read.All` |
| **Read-only (default)** | Defender & Purview | `ThreatHunting.Read.All`, `SecurityAlert.Read.All`, `SecurityIncident.Read.All`, `SensitivityLabels.Read.All`, `AuditLogsQuery.Read.All`, `eDiscovery.Read.All` |
| **Read-only (default)** | Network & Endpoints | `NetworkAccess.Read.All`, `DeviceManagementManagedDevices.Read.All` |
| **Read-only (default)** | Observability (`UC-11`) | `Agent365.Observability.OtelWrite` (app `9b975845-388f-4429-889e-eab1ef63949c`) |
| **Optional (`UC-20`)** | Entra Directory Role | **Compliance Administrator** on the evaluation app service principal (required by Microsoft Graph for eDiscovery case reads) |
| **Write (`--with-write`)** | Starter Policy Deployment | `AgentIdentity.ReadWrite.All`, `AgentIdentityBlueprint.ReadWrite.All`, `AgentInstance.ReadWrite.All`, `Policy.ReadWrite.ConditionalAccess`, `NetworkAccess.ReadWrite.All`, `LifecycleWorkflows.ReadWrite.All`, `EntitlementManagement.ReadWrite.All` |

## 2. How to run the evaluation kit (< 5 minutes)

Start with **Phase 1 (Read-Only)**. It makes zero changes to your tenant and generates a self-contained executive HTML report (`a365-eval-report.html`) you can review before deciding whether to deploy any starter policies.

### Phase 1: Read-only baseline (Azure Cloud Shell recommended)

Open [Azure Cloud Shell](https://shell.azure.com) (**Bash**). `git`, `python3`, and `az` are already installed and authenticated to your tenant. (If running on a local workstation instead, run `az login --tenant "<your-tenant-id>" --allow-no-subscriptions` before Step 2.)

**Step 1. Clone the repository and install Python dependencies:**

```bash
git clone https://github.com/Thor-DraperJr/agent365-eval-kit.git
cd agent365-eval-kit
python3 -m venv .venv && source .venv/bin/activate
pip install -q -r requirements.txt
```

**Step 2. Register the single-tenant read-only app (cert-only, zero client secrets):**

```bash
python3 bootstrap_app.py --browser-consent
```

Open the printed Microsoft Entra admin consent URL (or send it to a **Privileged Role Administrator** to click **Accept** once).

**Step 3. Run the 20-domain evaluation and download the HTML report:**

```bash
python3 eval_a365.py --probe-otel --out a365-eval-report.json
download a365-eval-report.html
```

Open `a365-eval-report.html` in Edge or Chrome (print-to-PDF ready). To remove the evaluation app and local certificates afterward, run `python3 bootstrap_app.py --delete`.

### Phase 2 (Optional): Deploy non-disruptive starter policies after review

Once your team reviews `a365-eval-report.html`, you can upgrade the same app in place (keeping the existing certificate) to deploy starter Entra and GSA policies in **Report-Only, Draft, or Disabled** mode and generate a side-by-side Before vs. After delta report:

```bash
python3 bootstrap_app.py --with-write --reuse-existing --browser-consent
python3 eval_a365.py --probe-otel --deploy-gaps --compare a365-eval-report.json --out a365-after.json
download a365-after.html
```

Optional cleanup removes all `AI-*` starter policies cleanly: `python3 deploy_baseline_policies.py --delete`.

## 3. Expected output and proving Before vs. After value

`eval_a365.py` generates a self-contained `a365-eval-report.html` report (stamped with the UTC date and time of the run and clear coverage vs. gap badges) alongside `a365-eval-report.md` and raw `a365-eval-report.json`. Pass `--compare before.json` on a follow-up run after deploying starter policies to automatically render a **Before vs. After Posture Delta** table at the top of the HTML report.

### Example live output from a governed Microsoft 365 E7 + Agent 365 tenant

```text
Summary: 12 PASS | 3 READY | 1 GAP | 4 PORTAL/GATEWAY | 0 FAIL (20/20 covered)

UC-01  Discover agent sprawl & risk     PASS       16 agents, 10 blueprints; 0 hold high-risk Graph write roles
UC-02  Mandatory human sponsor          PASS       16/16 agents have sponsors
UC-03  Agent Conditional Access         READY      5 agent CA policies (4 report-only, 0 enforced) of 20 total
UC-04  Defender KQL, alerts & incidents PASS       18 alerts (30d), 5 incidents, 569 AgentsInfo (40 Med/High risk indicators)
UC-05  Sensitivity labels & DLP         READY      5/5 Purview labels enabled; validate PII block in gateway
UC-06  Lifecycle workflows & audits     READY      2 workflows (leaver+mover, 0 enabled); agents: 16 provisioned, 0 disabled, 9 deprovisioned
UC-07  Custom agent onboarding          PASS       10 custom blueprints (10 total blueprints)
UC-08  Shadow AI & Intune endpoints     GAP        6 Intune devices (3 compliant, 3 non-compliant); 1 LocalAgents (OpenClaw (Deleted))
UC-09  Ownerless agent audit            PASS       0 ownerless, 0 sponsorless (16 audited, 16/16 with M365 group cosponsor)
UC-10  Secretless Entra token auth      PASS       RS256 X.509 client_assertion minted (0 client secrets)
UC-11  OTel eligibility & span routing  PASS       Eligible; flashpoint=sent, sentinel=sent, esp=sent
UC-12  Govern tools & MCP servers       PASS       3 GSA MCP policies, 3 TLS policies (2 linked & enabled)
UC-14  JIT Entra Access Packages        PASS       5 agent packages (6 total); assignments: 0 provisioned, 1 expired
UC-16  Prompt DLP & Purview ESP sink    PASS       Purview ESP sink live (esp=sent)
UC-17  Network (GSA) & device posture   PASS       2/4 GSA profiles enabled; 3/6 compliant devices
UC-20  Purview Audit & eDiscovery       PASS       0 eDiscovery cases
```

### How to read the verdict tiers

1. **`PASS`**: The control is reachable and actively configured in the tenant (for example, zero ownerless agents, 100% M365 group cosponsor coverage, or live `flashpoint`/`sentinel`/`esp` OTel delivery).
2. **`READY`**: The starter governance artifact is deployed safely in report-only or draft mode (`AI-CA01-HighRisk`, `AI-LW01-SponsorLeaver`, disabled `AI-GSA01-MCP`) and is ready for pilot validation before enforcement.
3. **`GAP`**: An active risk or missing control that needs action (for example, `UC-08` flagging `3 of 6` non-compliant Intune devices, ownerless/sponsorless agents, or an agent holding high-risk Graph write roles).
4. **`PORTAL UI` / `GATEWAY`**: Controls verified in the admin portal (`UC-13` Agent Map, `UC-18` Connected Platforms) or inline at the runtime MCP gateway (`UC-15`).
5. **`NO PERMISSION`**: The evaluation app lacked consent for that specific Graph or Defender role (`401`/`403`). The report prints the exact missing permission and never flags an authorization error as a tenant `GAP`.

### Where to visually verify the controls in the portals

1. **Conditional Access (`UC-03`)**: `Entra Admin Center > Protection > Conditional Access > Policies` (filter `AI-`; open **Insights and reporting**).
2. **Lifecycle & Inactivity (`UC-06`)**: `Entra Admin Center > ID Governance > Lifecycle Workflows > Workflows` and `Lifecycle Policies > Agent ID (Preview)`.
3. **JIT Access Packages (`UC-14`)**: `Entra Admin Center > ID Governance > Entitlement Management > Catalogs > AI-Agents`.
4. **GSA MCP Firewall (`UC-12`)**: `Entra Admin Center > Global Secure Access > Secure` (MCP Policies, TLS Inspection, Filtering Profiles).
5. **Observability, Inventory & Attack Paths (`UC-01`, `UC-04`, `UC-11`, `UC-13`, `UC-16`)**: `M365 Admin Center > Agents > Overview / Agent Map` (inventory & topology), `Defender Portal > AI agents > Agent pane > Attack paths` (lateral blast radius), `Defender Portal > Hunting > Advanced Hunting` (`AgentsInfo`, `BehaviorInfo`, `CloudAppEvents`), and `Purview > DSPM > AI observability`.

To generate a side-by-side Before vs. After HTML report during an evaluation session:

```bash
python3 eval_a365.py --probe-otel --out before.json
```

```bash
python3 eval_a365.py --probe-otel --deploy-gaps --compare before.json --out after.json
download after.html
```

## 4. Starter policies the kit deploys

In most environments, agents are already running before an evaluation begins. When `eval_a365.py` finds missing governance controls, running `python3 eval_a365.py --probe-otel --deploy-gaps` (or `python3 deploy_baseline_policies.py --apply`) creates four starter policy groups in **report-only, draft, or disabled mode** so teams can inspect and test them on pilot agents without altering existing production rules:

| Policy group | Starter artifacts | Initial safe state | What it governs |
|---|---|---|---|
| **Agent Conditional Access** | `AI-CA01-HighRisk`, `AI-CA02-MedHighRisk` | `enabledForReportingButNotEnforced` (Report-Only) | Blocks high-risk and medium-risk autonomous `agentIdentity` sign-ins that cannot complete interactive MFA ([Microsoft Learn](https://learn.microsoft.com/en-us/entra/identity/conditional-access/howto-target-agent-identities)). |
| **Sponsor Lifecycle Workflows** | `AI-LW01-SponsorLeaver`, `AI-LW02-SponsorMover` | `isEnabled: false` (Draft) | Transfers sponsorships to the departing sponsor's manager on offboarding (`leaver`) and notifies managers and cosponsors on moves (`mover`) ([Microsoft Learn](https://learn.microsoft.com/en-us/entra/id-governance/agent-sponsor-tasks)). |
| **JIT Agent Access Packages** | `AI-Agents` catalog, `AI-AP01-Std-90d`, `AI-AP02-JIT-24h` | Approval required, unassigned | Separates 90-day recurring access from 24-hour JIT elevated access for agent Security Groups, OAuth roles, and Entra roles ([Microsoft Learn](https://learn.microsoft.com/en-us/entra/agent-id/agent-access-packages)). |
| **GSA MCP Firewall** | `AI-MCP01-Policy`, `AI-TLS01-MCP`, `AI-GSA01-MCP` | `defaultAction: allow`, profile `disabled` | Network-edge MCP server and per-tool allow/block inspection once scoped to a pilot profile ([Microsoft Learn](https://learn.microsoft.com/en-us/entra/global-secure-access/how-to-configure-mcp-firewall)). |

### Recommended tenant policies

Activating Agent 365 does not automatically reject agents created without an Owner or lock down who can register new blueprints. In Entra Agent ID, `/owners` is optional at creation time (there is no native tenant toggle that blocks empty owners). Conditional Access (`AI-CA01-HighRisk`, `AI-CA02-MedHighRisk`), Lifecycle Workflows, and the GSA MCP Firewall run safely in **Report-Only or Draft mode** first, while blueprint restrictions and Agent ID Lifecycle Policies are **binary on/off toggles**. On its very first run, `eval_a365.py` pulls live `/beta/auditLogs/signIns` report-only evaluations, Defender `AgentsInfo` dormant counts, and owner/sponsor gaps into a **Pre-Enforcement Readiness** table inside `a365-eval-report.html` so you can verify blast radius before switching any control to enforced:

| Tenant policy | Mode | Day-1 readiness | Live pre-audit evidence pulled into `a365-eval-report.html` |
|---|---|---|---|
| **Agent Conditional Access (`AI-CA01` / `AI-CA02`)** | Report-Only | `0 would-block` | Sampled last `50` service-principal sign-ins via `/beta/auditLogs/signIns`; `AI-CA01-HighRisk` and `AI-CA02-MedHighRisk` logged `0` `reportOnlyFailure` (`6` total `reportOnlyFailure` across other custom agent CA policies to review before enforcing). |
| **Default Inactivity Policy (`60d` / `90d` / `455d`)** | Binary Toggle | `Review dormant` | `2` dormant agents detected in Defender `AgentsInfo`; `0` ownerless agents; `16/16` covered by M365 group cosponsor. |
| **Minimum Sponsor Requirement** | Binary Toggle | `Safe to enable` | `0` sponsorless agents of `16` audited (if `> 0`, run `bulk_assign_owners.py` first). |
| **Restrict Blueprint Creation (`Users = No`)** | Binary Toggle | `Assign PIM role` | `10` agent blueprints registered; assign **Agent ID Developer** via PIM to Foundry/code-first devs before turning off self-service. |

Before switching each policy on, review how it affects teams across the tenant:

1. **Restrict blueprint creation (`Users can create agent blueprints = No`)**: Limits custom blueprint creation to **Agent ID Developer** and **Agent ID Administrator** roles, and ensures fleet blueprint principals cannot mint agent identities until an admin grants `AgentIdentity.CreateAsManager` ([Create an agent identity blueprint](https://learn.microsoft.com/en-us/entra/agent-id/create-blueprint)).
   - **Code-First & Foundry Developers**: Developers building custom blueprints (including Azure AI Foundry and custom container platforms via Entra, Graph, CLI, or IaC) lose ad-hoc blueprint self-service and must request **Agent ID Developer** (ideally via PIM) or use an approved intake flow. Existing blueprint owners can still create child agent identities under already-approved blueprints.
   - **Low-Code Makers**: Does not block Copilot Studio or M365 Copilot agent creation (those run on Microsoft first-party blueprints and must be gated separately in Power Platform and M365 Admin Center).
2. **Enable Default Agent Identity Inactivity Policy (`60d` notify, `90d` disable, `455d` delete)**: Toggle on in `Entra > ID Governance > Lifecycle Workflows > Lifecycle Policies > Agent ID (Preview)` ([Default inactivity policy](https://learn.microsoft.com/en-us/entra/id-governance/agent-default-inactivity-policy)).
   - **Sponsors & IT Ops**: Sponsors receive day-60 warnings, but once Entra disables an agent at day 90 (for example, an idle quarter-end finance bot) or deletes it at day 455, **sponsors cannot re-enable or restore it**. Only an assigned **Owner** or Entra Admin can recover a disabled or soft-deleted agent during the 30-day recycle-bin window.
   - **Centralized stale-agent offboarding**: Add a **Microsoft 365 group** or **dynamic membership group** (such as `AI-Governance-Ops`, up to 5 groups per agent; security-assigned and role-assignable groups are not supported) as a cosponsor via `bulk_assign_owners.py --cosponsor-group-id <groupId> --apply`, and configure the Lifecycle Policy **fallback recipient** so a central IAM or AI Governance team receives inactivity notices and can disable or delete stale agents directly.
3. **Enable Minimum Sponsor Requirement & Periodic Reconfirmation**: Create a custom Agent ID Lifecycle Policy in the same blade requiring at least `1` sponsor and periodic sponsor reconfirmation at `https://myaccount.microsoft.com/agents` ([Agent ID lifecycle policies](https://learn.microsoft.com/en-us/entra/id-governance/agent-lifecycle-policies)). Always backfill legacy and Azure AI Foundry agents with `bulk_assign_owners.py` **before** enforcing so existing workloads are not unexpectedly disabled.
4. **Enforce Conditional Access, GSA MCP Firewall, and Shadow AI blocking**: Review Conditional Access Insights and GSA MCP logs on pilot agents first. Prepare a **SOC Risky Agents triage runbook** (hunt in Defender `AgentsInfo`, `BehaviorInfo`, and `CloudAppEvents`, rotate credentials before re-enabling, or retire), exclude agent identities from broad "All users require MFA" policies, and communicate approved tools before pushing Intune Shadow AI blocks (`UC-08`) to managed Windows devices. Do not globally disable all agent identities tenant-wide: Microsoft warns this breaks first-party Microsoft experiences and pushes builders toward opaque plain service principals ([Manage agent identities](https://learn.microsoft.com/en-us/entra/agent-id/manage-agent-identities-admin)).
5. **Bind controls into Agent 365 Policy Templates & Modern Purview DSPM**: Map Entra, Purview, Defender, and SharePoint controls into reusable **Agent 365 Policy Templates** so new agents inherit governance at activation ([Policy templates](https://learn.microsoft.com/en-us/microsoft-agent-365/admin/policy-template)). Confirm Purview uses modern **Purview DSPM > AI observability** because classic DSPM does not support Agent 365 ([Purview for Agent 365](https://learn.microsoft.com/en-us/purview/ai-agent-365)).

## 5. Agent 365 evaluation use cases and live proof snippets

Each use case below shows **why it matters** and a **compact live data snippet** proving what Agent 365 surfaces in a real tenant. `eval_a365.py` collects all of these automatically into `a365-eval-report.html`.

---

### UC-01: Inventory every agent identity, blueprint, and direct Graph privilege

- **Why it matters**: Gives security teams one Entra Agent ID Registry inventory of every agent identity, blueprint, and assigned Microsoft Graph write privilege (`Mail.Send`, `Sites.FullControl`, `RoleManagement.ReadWrite`) so shadow agents cannot accumulate silent high-privilege permissions (lateral attack-path blast radius is mapped in `UC-13`).
- **Required role**: `AgentIdentity.Read.All`, `AgentIdentityBlueprint.Read.All`, `Application.Read.All`
- **Microsoft Learn**: [Agent Registry overview](https://learn.microsoft.com/en-us/microsoft-agent-365/admin/agent-registry-overview)

```text
Live proof snippet (Entra Agent Registry):
- Entra Agent Identities: 16 across 10 blueprints (Azure AI Foundry, Copilot Studio, Security Copilot, Custom)
- High-risk Microsoft Graph write assignments: 0 (flagged as GAP if any agent holds Mail.Send / Sites.FullControl / RoleManagement.ReadWrite)
```

---

### UC-02: Require human sponsor accountability on autonomous agents

- **Why it matters**: Binds every autonomous agent to an accountable human sponsor (and optional M365 group cosponsor) so no agent runs without a named owner responsible for risk and periodic reconfirmation.
- **Required role**: `AgentIdentity.Read.All` (`AgentIdentity.ReadWrite.All` for active negative test in `pov_controls.py`)
- **Microsoft Learn**: [Entra Agent ID lifecycle policies](https://learn.microsoft.com/en-us/entra/id-governance/agent-lifecycle-policies)

```text
Live proof snippet (Sponsor bindings):
- 16/16 agent identities have an active human sponsor plus M365 group cosponsor (AI-Governance-Ops)
```

---

### UC-03: Apply risk-based Conditional Access to autonomous agents

- **Why it matters**: Applies automated risk-based Conditional Access (`AI-CA01-HighRisk`, `AI-CA02-MedHighRisk`) to autonomous `agentIdentity` workloads that cannot complete interactive MFA.
- **Required role**: `Policy.Read.All` (`Policy.ReadWrite.ConditionalAccess` with `--with-write`)
- **Microsoft Learn**: [Target agent identities in Conditional Access](https://learn.microsoft.com/en-us/entra/identity/conditional-access/howto-target-agent-identities)

```text
Live proof snippet (Agent-targeted Conditional Access):
- AI-CA01-HighRisk    | state: enabledForReportingButNotEnforced | agentIdRiskLevels: ["high"]
- AI-CA02-MedHighRisk | state: enabledForReportingButNotEnforced | agentIdRiskLevels: ["high", "medium"]
```

---

### UC-04: Hunt AI agent exposure, risk indicators, and alerts in Microsoft Defender XDR

- **Why it matters**: Agent 365 introduces the **`AgentsInfo`** table in Defender Advanced Hunting. Where Entra Graph only sees Entra-backed `agentIdentity` objects (`16`), `AgentsInfo` exposes the full catalog surface (`569` agents including third-party Copilot Store agents, `AgentToolingGateway`, and endpoint-discovered `LocalAgents`) along with built-in **`RiskIndicators`** (`isBlastRadius=true` and `isExposure=true`), system `Instructions`, and `McpServers`. At the same time, Global Secure Access MCP Firewall blocks flow straight into **`AlertInfo`** as `Execution` alerts.
- **Required role**: `ThreatHunting.Read.All`, `SecurityAlert.Read.All`, `SecurityIncident.Read.All`
- **Microsoft Learn**: [Detect AI agent threats in Defender](https://learn.microsoft.com/en-us/defender-xdr/security-for-ai/ai-agent-detection-protection)

```text
Live proof snippet (AgentsInfo by Platform, top rows):
- Other (Published Store/3P)  : 555 agents (3 with EntraAgentID)
- AgentToolingGateway         :   8 agents
- Copilot Studio (Published)  :   2 agents (2 with EntraAgentID, 1 with McpServers)
- Custom Control Plane        :   2 agents (2 with EntraAgentID)
- LocalAgents (Endpoint)      :   1 agent  (1 with McpServers)

Live proof snippet (AgentsInfo RiskIndicators, top Med/Blast-Radius findings):
- Weak Instructions                       | Medium | Exposure     | 23 agents
- Privileged Business System Access       | Medium | Blast Radius | 11 agents
- Privileged Software Development Access  | Medium | Blast Radius |  2 agents
- Outdated Model / Dormant agent          | Medium | Exposure     |  2 each
- Coordinator Agent (multi-agent)         | Medium | Blast Radius |  1 agent
- Lateral Connection count (2 to 5 hops)  | Info   | Blast Radius |  9 agents

Live proof snippet (AlertInfo, 30d top MCP enforcement alerts):
- 6x Medium | Execution | GSA blocked initialize on shadow MCP server
- 6x Medium | Execution | GSA blocked tools/call export_patient_records on approved MCP server
- 3x Medium | Execution | GSA blocked MCP tools/call for pilot user
```

---

### UC-05: Enforce Purview sensitivity labels and data-boundary DLP

- **Why it matters**: Verifies Microsoft Purview sensitivity labels are published and active so agents respect enterprise data classification boundaries and inline gateways scrub or block sensitive content before external tool calls.
- **Required role**: `SensitivityLabels.Read.All` (plus runtime MCP gateway guardrail for inline PII testing)
- **Microsoft Learn**: [Purview data security for Agent 365](https://learn.microsoft.com/en-us/purview/ai-agent-365)

```text
Live proof snippet (Purview sensitivity labels):
- 5/5 sensitivity labels enabled in tenant; inline gateway PII probe returns HTTP 403 Blocked with pre-export redaction
```

---

### UC-06: Automate agent lifecycle transitions, sponsor handoffs, and stale-agent deletion

- **Why it matters**: Automates sponsor offboarding/mover handoffs (`AI-LW01-SponsorLeaver`, `AI-LW02-SponsorMover`) and stale-agent cleanup via Entra Agent ID Lifecycle Policies (`60d` notify, `90d` disable, `455d` auto-delete, customizable thresholds, with `30d` Owner/Admin soft-delete recovery) alongside immutable directory audit trails.
- **Required role**: `LifecycleWorkflows.Read.All`, `AuditLog.Read.All` (`LifecycleWorkflows.ReadWrite.All`, `AgentIdentity.ReadWrite.All` for template deployment and kill-switch proof)
- **Microsoft Learn**: [Agent sponsor Lifecycle Workflows](https://learn.microsoft.com/en-us/entra/id-governance/agent-sponsor-tasks)

```text
Live proof snippet (Sponsor Lifecycle Workflows & Provisioned/Deprovisioned Agents):
- AI-LW01-SponsorLeaver | category: leaver | isEnabled: false (draft) | transfers sponsorship to departing sponsor's manager
- AI-LW02-SponsorMover  | category: mover  | isEnabled: false (draft) | notifies manager and cosponsors on role change
- Agent lifecycle state: 16 provisioned (enabled), 0 disabled, 9 deprovisioned (soft-deleted in 30-day recycle bin)
```

---

### UC-07: Separate code-first container blueprints from low-code Studio and Foundry agents

- **Why it matters**: Classifies custom code-first container blueprints separately from Microsoft Copilot Studio, Security Copilot, and Azure AI Foundry agents so security teams apply different architecture review gates by origin.
- **Required role**: `AgentIdentityBlueprint.Read.All`, `AgentIdentity.Read.All`
- **Microsoft Learn**: [Agent 365 blueprint registration](https://learn.microsoft.com/en-us/microsoft-agent-365/developer/registration)

```text
Live proof snippet (Origin classification):
- Custom code-first blueprints: 10 | Azure AI Foundry / Copilot Studio / Security Copilot: separated by blueprint origin
```

---

### UC-08: Discover and block Shadow AI agents on Intune-managed endpoints

- **Why it matters**: Combines Intune endpoint compliance with Defender Advanced Hunting **`AgentsInfo` (`Platform == 'LocalAgents'`)** and **`DeviceTvmSoftwareInventory`** to programmatically discover local Shadow AI agents (including name, version, model, lifecycle status, and connected remote MCP server endpoints) alongside unmanaged desktop AI apps (`OpenClaw`, `Ollama`, `Claude`, `ChatGPT`, `Cursor`). Today, OpenClaw is blockable via Intune policy while ChatGPT, Claude, and Ollama Desktop are detection-only.
- **Required role**: `DeviceManagementManagedDevices.Read.All`, `ThreatHunting.Read.All`
- **Microsoft Learn**: [Shadow AI in M365 admin center](https://learn.microsoft.com/en-us/microsoft-agent-365/admin/agent-shadow-ai)

```text
Live proof snippet (Local Shadow AI + Intune compliance):
- Intune managed devices: 6 total (3 compliant, 3 non-compliant)
- Defender AgentsInfo (Platform == LocalAgents): 1 discovered
  -> OpenClaw v26.7.0 | LifecycleStatus: Deleted | Model: github-copilot/gpt-5.6-luna | McpServers: https://learn.microsoft.com/api/mcp
- Defender TVM desktop AI apps (ollama/claude/chatgpt/openclaw/cursor): 0 active installs
```

---

### UC-09: Audit and bulk-remediate ownerless and sponsorless agents

- **Why it matters**: Audits both `/owners` (technical identity control: configuration, credentials, lifecycle settings) and `/sponsors` (human business accountability: Lifecycle Workflow offboarding transfers, inactivity alerts, and Access Package requests) so neither role is left empty on existing or migrated agents. **Agent Registry Owner** in M365 Admin Center is separate metadata, and Entra groups can be assigned as `/sponsors` (M365 or dynamic groups) but never as `/owners`.
- **Required role**: `AgentIdentity.Read.All` (`AgentIdentity.ReadWrite.All` for `bulk_assign_owners.py --apply`)
- **Microsoft Learn**: [Manage agent owners and sponsors](https://learn.microsoft.com/en-us/entra/agent-id/manage-owners-sponsors-agents)

```text
Live proof snippet (Accountability audit):
- Total agents: 16 | Missing owner: 0 | Missing sponsor: 0 | M365 group cosponsor (AI-Governance-Ops): 16/16
```

---

### UC-10: Authenticate agents secretlessly with X.509 certificate or FMI assertions

- **Why it matters**: Most tenants entering a trial do not yet enforce certificate-only auth on every agent. This check actively proves your tenant accepts Entra RS256 X.509 `client_assertion` token exchange with zero static client secrets that could leak in source control or CI logs.
- **Required role**: Certificate credential uploaded on the Entra application / blueprint (zero client secrets)
- **Microsoft Learn**: [Autonomous agent OAuth flow](https://learn.microsoft.com/en-us/entra/agent-id/agent-autonomous-app-oauth-flow)

```text
Live proof snippet (Token exchange):
- RS256 X.509 client_assertion minted cleanly | Static client secrets configured: 0
```

---

### UC-11: Verify live OpenTelemetry ingestion into Defender, Sentinel, and Purview

- **Why it matters**: Most tenants entering a trial do not yet have custom OTel-instrumented agents emitting traces. Running `--probe-otel` sends a synthetic root `invoke_agent` probe trace directly to your tenant's observability endpoint to prove live eligibility and verify whether Defender (`flashpoint`), Sentinel (`sentinel`), and Purview (`esp`) are licensed and accepting spans right now.
- **Required role**: Registered Agent 365 instances exporting on `/observabilityService/...` do not require `Agent365.Observability.OtelWrite` consent; standard unregistered Entra apps (such as this evaluation kit) require `Agent365.Observability.OtelWrite` on resource `9b975845-388f-4429-889e-eab1ef63949c`.
- **Microsoft Learn**: [Microsoft OpenTelemetry Distro](https://learn.microsoft.com/en-us/microsoft-agent-365/developer/microsoft-opentelemetry) | [Direct OpenTelemetry integration](https://learn.microsoft.com/en-us/microsoft-agent-365/developer/direct-open-telemetry-integration)

#### Instrumentation and root-span architectural rule

Microsoft recommends the unified **Microsoft OpenTelemetry Distro** (`pip install microsoft-opentelemetry`, `use_microsoft_opentelemetry(enable_a365=True, a365_token_resolver=...)`) over the deprecated `microsoft-agents-a365-observability-core` packages. Every agent run **must emit a root `invoke_agent` span**: child-only spans (`chat`, `execute_tool`) land in Defender `CloudAppEvents` but remain invisible in Defender AI agent-activity views, M365 Admin Center inventory, and Purview.

```text
Live proof snippet (Single-pipe 3-plane OTLP probe):
- Eligibility: Eligible | flashpoint (Defender): sent | sentinel (SIEM): sent | esp (Purview DSPM): sent
```

---

### UC-12: Govern remote MCP servers and tools via Global Secure Access MCP Firewall

- **Why it matters**: Enforces network-layer MCP server and per-tool allow/block controls via Global Secure Access MCP Firewall (`AI-MCP01-Policy`, `AI-TLS01-MCP`, `AI-GSA01-MCP`) so agents cannot invoke unapproved external tools even if prompt injection occurs.
- **Required role**: `NetworkAccess.Read.All` (`NetworkAccess.ReadWrite.All` with `--with-write`)
- **Microsoft Learn**: [Configure Global Secure Access MCP firewall](https://learn.microsoft.com/en-us/entra/global-secure-access/how-to-configure-mcp-firewall)

```text
Live proof snippet (GSA MCP Firewall):
- 3 GSA MCP policies, 3 TLS inspection policies, 2 linked & enabled filtering profiles
- Starter templates ready: AI-MCP01-Policy, AI-TLS01-MCP, AI-GSA01-MCP
```

---

### UC-13: Analyze lateral attack paths and blast radius in Defender Portal

- **Why it matters**: Shows true lateral attack paths and blast radius inside **Microsoft Defender Portal (`security.microsoft.com`) > AI agents > Agent pane > Attack paths** (Exposure Management), revealing which downstream identities, data stores, or resources an attacker could reach if an agent is compromised. (M365 Admin Center > Agent Map shows connection topology only, not attack-path blast radiuses.)
- **Required role**: Security Reader (portal-only today; no public Microsoft Graph API yet)
- **Portal check**: `Microsoft Defender Portal > AI agents > open an agent pane > Attack paths`
- **Microsoft Learn**: [Detect AI agent threats in Defender](https://learn.microsoft.com/en-us/defender-xdr/security-for-ai/ai-agent-detection-protection)

---

### UC-14: Replace standing privileges with JIT Entra Access Packages

- **Why it matters**: Replaces standing privileges with time-bound, approval-gated Entra Access Packages (`AI-AP01-Std-90d`, `AI-AP02-JIT-24h`) inside a dedicated `AI-Agents` catalog.
- **How the approval flow works**:
  1. **Request**: The agent's **Owner or Sponsor** signs in to `https://myaccess.microsoft.com > Access packages > Request`, selects **Requesting for Sponsored agent** or **Requesting for Owned agent**, and enters business justification (or the agent itself requests JIT access via Graph, or an Admin assigns directly with `deploy_baseline_policies.py --assign-agent <agentId>`).
  2. **Separation-of-duties approval**: The request routes to the **designated approvers configured on the Access Package policy** (typically the resource/data owner or IAM/Security, or a 2-stage flow with Sponsor + Resource Owner) rather than letting an agent owner self-approve privileged access.
  3. **Automatic expiry**: Before expiration (`90d` or `24h`), Entra notifies the Sponsor to extend (re-triggering approval) or let the assignment expire automatically, revoking Security Groups, OAuth API roles, and Entra roles cleanly.
- **Required role**: `EntitlementManagement.Read.All` (`EntitlementManagement.ReadWrite.All` with `--with-write`)
- **Microsoft Learn**: [Access packages for agent identities](https://learn.microsoft.com/en-us/entra/agent-id/agent-access-packages)

```text
Live proof snippet (Agent Access Packages & Provisioning State):
- Catalog: AI-Agents | Packages: AI-AP01-Std-90d (90d recurring), AI-AP02-JIT-24h (24h JIT, approval required)
- Assignment history: 0 currently provisioned (delivered), 1 auto-expired (deprovisioned)
```

---

### UC-15: Inspect MCP tool calls inline with Defender Real-Time Agent Protection

- **Why it matters**: Inspects tool arguments before MCP execution via Microsoft Defender Agent Tools Threat Protection (`ea9ffc3e-8a23-4a7d-836d-234d7c7565c1`) to block prompt injection and data exfiltration inline.
- **Required role**: Runtime MCP gateway integration with Defender Agent Tools Threat Protection API
- **Microsoft Learn**: [Defender real-time agent protection](https://learn.microsoft.com/en-us/defender-xdr/security-for-ai/ai-agent-real-time-protection)

```text
Live proof snippet (Inline pre_mcp_call hook):
- Malicious exfiltration tool call -> Verdict: Blocked prior to downstream MCP tool execution
```

---

### UC-16: Route prompts and responses into Purview DSPM for AI (`esp` sink)

- **Why it matters**: Routes agent prompts and responses into modern Purview DSPM for AI (`esp`) so data security policies detect and block PII, credentials, or sensitive IP leakage at the prompt boundary.
- **Required role**: `Agent365.Observability.OtelWrite` (verified automatically by `eval_a365.py --probe-otel`)
- **Microsoft Learn**: [Purview DSPM for AI](https://learn.microsoft.com/en-us/purview/dspm-for-ai)

```text
Live proof snippet (Purview DSPM for AI):
- OTLP esp sink: sent | Visible in Purview > DSPM > AI observability
```

---

### UC-17: Enforce Global Secure Access traffic forwarding and Intune device posture

- **Why it matters**: Combines Entra Global Secure Access traffic forwarding profiles with Intune device compliance so unmanaged hosts cannot bypass Security Service Edge (SSE) inspection when invoking agents.
- **Required role**: `NetworkAccess.Read.All`, `DeviceManagementManagedDevices.Read.All`
- **Microsoft Learn**: [GSA traffic forwarding profiles](https://learn.microsoft.com/en-us/entra/global-secure-access/concept-traffic-forwarding)

```text
Live proof snippet (SSE & endpoint posture):
- GSA forwarding profiles: 2/4 enabled | Intune device compliance: 3/6 compliant (flags non-compliant hosts)
```

---

### UC-18: Extend governance to external AI clouds via Connected Platforms

- **Why it matters**: Extends agent inventory and governance beyond Microsoft to external AI clouds (AWS, GCP, third-party SaaS) from one control plane so multi-cloud agents do not become shadow IT.
- **Required role**: AI Administrator / Global Administrator in M365 Admin Center
- **Portal check**: `M365 Admin Center > Agents > Connected Platforms`
- **Microsoft Learn**: [Agent 365 Connected Platforms](https://learn.microsoft.com/en-us/microsoft-agent-365/admin/connected-platforms)

---

### UC-19: Track agent usage, adoption, and ROI in Business Analytics

- **Why it matters**: Tracks per-agent usage, active users, and token/request volume so leadership ties AI spend to measurable business value and catches runaway loops early.
- **Required role**: Reports Reader / AI Administrator (requires minimum Copilot seat threshold in M365 Admin Center, or `A365_OTEL_STATS_URL` for local collector metrics)
- **Microsoft Learn**: [Agent 365 Business Analytics](https://learn.microsoft.com/en-us/a365-business-analytics/introduction)

---

### UC-20: Preserve immutable agent audit logs for Purview eDiscovery and legal hold

- **Why it matters**: Preserves immutable agent audit records for Purview eDiscovery cases and legal holds so AI-assisted business decisions satisfy regulatory retention and litigation requirements.
- **Required role**: `AuditLogsQuery.Read.All`, `eDiscovery.Read.All` plus Entra **Compliance Administrator** (or Purview `eDiscoveryManager` / `eDiscoveryCaseAdmin` SP role assignment via `Connect-IPPSSession`)
- **Microsoft Learn**: [Purview Audit for Copilot & AI](https://learn.microsoft.com/en-us/purview/audit-copilot)

```text
Live proof snippet (Purview Audit & eDiscovery):
- Audit log queries endpoint: reachable | eDiscovery cases endpoint: reachable (0 active holds)
```

## 6. Clean teardown and companion repository

Every starter artifact created by the kit uses the `AI-*` prefix and removes cleanly without touching existing human policies.

**Remove all `AI-*` starter policies:**

```bash
python3 deploy_baseline_policies.py --delete
```

**Remove the temporary evaluation Entra application and local certificates:**

```bash
python3 bootstrap_app.py --delete
```

All scripts (`bootstrap_app.py`, `eval_a365.py`, `report_html.py`, `otel_probe.py`, `deploy_baseline_policies.py`, `pov_controls.py`, `bulk_assign_owners.py`, and `permissions.json`) are published at [Thor-DraperJr/agent365-eval-kit](https://github.com/Thor-DraperJr/agent365-eval-kit).
