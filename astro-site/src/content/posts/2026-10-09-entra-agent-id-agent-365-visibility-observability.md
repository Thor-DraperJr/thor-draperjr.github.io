---
title: "Entra Agent ID and Agent 365: Seeing an Agent Isn't Understanding It"
date: 2026-10-09
updated: 2026-12-14
categories: [tech]
tags: [technical, ai, cybersecurity, entra, microsoft-365, observability]
draft: false
excerpt: "Entra Agent ID establishes who owns an agent and what it can access. Agent 365 connects broader oversight and runtime telemetry. A registry entry still won't explain why a workflow failed."
---

An agent signs in successfully, calls a tool, and produces the wrong answer.

What would you need to investigate?

The sign-in matters. So does knowing who owns the agent and what it was allowed to access. Those facts still leave the failure unexplained. You have to follow the work from the request to the result.

That gap is the practical line between visibility and observability when you put Microsoft Entra Agent ID next to Microsoft Agent 365:

- **Visibility = "Can I see what's happening?"**
- **Observability = "Can I understand why it's happening?"**

Treat those as working definitions for an operating team, not clean product buckets. They describe the questions your evidence has to answer when a run goes sideways.

## Identity evidence and runtime evidence answer different questions

In [my earlier post on agent control boundaries](/tech/when-ai-app-becomes-an-agent/), I separated identity evidence from runtime evidence. This comparison picks up at that seam.

Entra Agent ID establishes identity and access accountability. Agent 365 brings broader oversight and supported runtime telemetry, with Entra as its identity foundation.[1][4][8]

Microsoft Entra Agent ID gives agents purpose-built identities and blueprints, backed by identity management, access protection, governance, and compliance controls.[4] Calling it an identity card leaves out most of its job.

The questions I put on the identity side are:

- Which agent is this?
- Who owns it, and who sponsors it?
- Is it acting as itself or on behalf of a user?
- What access has it been granted?
- What happened when it authenticated, or when its directory identity changed?

Entra already captures the evidence for those questions. Its agent sign-in logs track agent authentication, and its audit logs record directory changes across agent identities, blueprints, and agent user accounts.[2]

Agent 365 sits above that identity layer as the broader control plane for observing, governing, and securing the agent estate across Entra, Defender, and Purview.[1][8]

The runtime questions go further:

- What request started this run?
- Which model and tools participated?
- Which step failed or took too long?
- What did the tool return, and what answer reached the user?

For Agent 365 observability, Microsoft models a run as a tree of OpenTelemetry spans, where each span captures a step such as the agent invocation, a model call, a tool call, or the final reply.[3]

Both layers matter, and neither replaces the other. A clean sign-in never proves the work was right.

## Logs, metrics, and traces give you different angles

Once you move past sign-in logs, standard observability breaks runtime evidence into three signals. OpenTelemetry defines logs as event records, metrics as runtime measurements, and traces as the path a request takes through an application.[7]

I translate those into three questions:

- **Logs: What happened?** A tool returned an error, a retrieval completed, or an approval was recorded. These are discrete events the relevant system should capture.
- **Metrics: How much, and how often?** Failure rate, request volume, latency, or token consumption. These help you spot a pattern and measure its scope.
- **Traces: Where did the request go?** The request entered the agent, reached a model, called a tool, and returned through the workflow. Connected spans let you inspect that path.

Collecting all three still doesn't explain a failure on its own. They pay off only when you can tie them back to the same agent, the same run, and the context that drove the decision.

Keep the boundary between general telemetry and product UI straight, too. Microsoft's current Agent 365 ingestion model is built around trace spans, while its recommended Microsoft OpenTelemetry Distro can collect traces, metrics, and logs across multiple destinations.[3][5] Do not assume every Agent 365 screen surfaces every log or metric by default.

## Follow one failed run

Take a simple failure: an employee asks an internal agent to summarize the current travel policy, and it returns an outdated reimbursement rule.

**Visibility** tells you the agent exists, has an owner, ran recently, and signed in cleanly. An activity view may also show that it called a document-search tool.

**Observability** is what lets your team isolate why the answer came back wrong. A correlated trace links that specific run to the retrieval call. Logs from the retrieval system identify which document version came back. Metrics, if you track answer freshness, show whether stale responses spiked right after an index update.

That evidence lets you test three different root causes instead of guessing: stale retrieval, a tool failure, or a model that ignored the text it was handed.

Each root cause demands its own proof. A trace only exposes the document version if someone instrumented that field, and an identity log will never fill in missing retrieval context.

My practical bar is whether an operator can work backward from a bad outcome to the exact step that produced it. A dashboard full of green sign-ins answers a much smaller question.

## A registry entry doesn't prove telemetry coverage

One of the fastest ways an agent governance program fools itself is treating an inventory row as proof of monitoring.

Microsoft's registry guidance separates the two views. Entra focuses on agents with Entra agent identities, while Agent 365 provides a broader inventory that can include agents without one. Viewing that inventory doesn't require a specific license.[8]

Licensing and control coverage split the same way. Agent ID is available to all Entra customers, but Microsoft states that extending Entra security features to agents requires Agent 365.[4] Registering an identity, licensing its controls, and capturing runtime telemetry are three separate checks.

Coverage also depends on how the agent was built. Copilot Studio emits Agent 365 telemetry automatically without manual SDK work, but Microsoft documents clear limits: authenticated sessions only, no multi-tenant agents, and some content redacted or truncated.[6]

For custom agents, Microsoft recommends the OpenTelemetry Distro for new integrations because the older Agent 365 Observability SDK is deprecated.[3]

Even after you instrument an agent, the ingestion docs put a blunt warning in front of operators: **"A 200 OK isn't proof of ingestion."** Confirm that events actually land in the investigation view your team plans to use.[3]

Seeing an agent in a registry, emitting telemetry, accepting it at the endpoint, and querying it during an incident are four separate gates. Verify each one.

## "Why" needs evidence, too

In an investigation, "understanding why" means building a defensible explanation from captured evidence. An execution trace doesn't prove a model's internal reasoning, and an agent's own explanation is just another output to check against the original request, retrieved context, tool results, approvals, and resulting action.

My decision rule for leaders deploying agents is straightforward:

**Use Entra Agent ID for identity and access accountability. Use Agent 365 to connect broader oversight and supported runtime telemetry. Then verify that your evidence reaches far enough into the workflow to explain the outcomes your business actually cares about.**

Before you expand an agent's authority, pull one failed run and walk the investigation end to end. Can your team see what ran? Can they prove why it failed? Where does the trail go cold?

Where the trail goes cold is what you instrument next.

Thanks for reading!

## Sources

[1] <https://learn.microsoft.com/en-us/microsoft-agent-365/overview>

[2] <https://learn.microsoft.com/en-us/entra/agent-id/identity-professional/sign-in-audit-logs-agents>

[3] <https://learn.microsoft.com/en-us/microsoft-agent-365/developer/observability-concepts>

[4] <https://learn.microsoft.com/en-us/entra/agent-id/what-is-microsoft-entra-agent-id>

[5] <https://learn.microsoft.com/en-us/microsoft-agent-365/developer/microsoft-opentelemetry>

[6] <https://learn.microsoft.com/en-us/microsoft-agent-365/builder/observability>

[7] [OpenTelemetry: Signals](https://opentelemetry.io/docs/concepts/signals)

[8] <https://learn.microsoft.com/en-us/entra/agent-id/identity-platform/agent-registry-convergence>
