---
title: "Entra Agent ID and Agent 365: Seeing an Agent Isn't Understanding It"
date: 2026-10-09
categories: [tech]
tags: [technical, ai, cybersecurity, entra, microsoft-365, observability]
draft: false
excerpt: "Entra Agent ID establishes identity and access accountability. Agent 365 connects broader agent oversight and runtime evidence. Seeing an agent in a registry still doesn't explain why its workflow failed."
---

An agent signs in successfully, calls a tool, and produces the wrong answer.

What would you need to investigate?

The sign-in matters. So does knowing who owns the agent and what it was allowed to access. But those facts leave the failure unexplained. You still need to follow the work from the request to the result.

That's the distinction I want to make when comparing Microsoft Entra Agent ID and Microsoft Agent 365:

- **Visibility = "Can I see what's happening?"**
- **Observability = "Can I understand why it's happening?"**

I'm using these as working definitions for the operator. They describe the questions your evidence should answer, rather than two clean product categories.

## Identity evidence and runtime evidence answer different questions

In [my earlier post on agent control boundaries](/tech/when-ai-app-becomes-an-agent/), I separated identity evidence from runtime evidence. This comparison picks up at that seam.

Entra Agent ID establishes identity and access accountability. Agent 365 brings broader oversight and supported runtime telemetry, with Entra as its identity foundation.[5][1][10]

Microsoft Entra Agent ID provides purpose-built agent identities and blueprints, along with the framework for identity security and governance. Microsoft documents it as covering identity management, access protection, governance, and compliance. Calling it just an identity card leaves out much of its job.[5]

The questions I put on the identity side are:

- Which agent is this?
- Who owns it, and who sponsors it?
- Is it acting as itself or on behalf of a user?
- What access has it been granted?
- What happened when it authenticated, or when its directory identity changed?

Entra has evidence here. Its agent sign-in logs identify agent-related authentication, and its audit logs record directory operations involving agent identities, blueprints, and agent user accounts.[2]

Agent 365 provides the broader control plane for observing, governing, and securing the agent estate. It brings together administration and capabilities across Entra, Defender, and Purview. Entra remains the identity foundation.[1][10]

The runtime questions go further:

- What request started this run?
- Which model and tools participated?
- Which step failed or took too long?
- What did the tool return, and what answer reached the user?

For Agent 365 observability, Microsoft describes a run as a tree of OpenTelemetry spans. A span represents a step such as the agent invocation, a model call, a tool call, or the final reply.[3]

Those are complementary evidence layers. A successful authentication doesn't establish that the work was correct.

## Logs, metrics, and traces give you different angles

The usual observability signals are a useful starting point. OpenTelemetry describes logs as records of events, metrics as runtime measurements, and traces as the path of a request through an application.[8]

I translate those into three questions:

- **Logs: What happened?** A tool returned an error. A retrieval completed. An approval was recorded. These are events you would want the relevant system to capture.
- **Metrics: How much/how often?** Failure rate, request volume, latency, or token consumption. These help you notice a pattern and judge its size.
- **Traces: Where did the request go?** The request entered the agent, reached a model, called a tool, and returned through the workflow. Connected spans let you inspect that path.

Having all three doesn't automatically explain a failure. They become useful when you can correlate them to the same agent, run, and relevant context.

Also, these are general observability signals, not a promise that every Agent 365 screen exposes every log or metric. Microsoft's current Agent 365 ingestion model is described in terms of trace spans. Its recommended Microsoft OpenTelemetry Distro supports collecting traces, metrics, and logs across multiple destinations.[3][6]

## Follow one failed run

Take a hypothetical agent asked to summarize the current travel policy. It returns an outdated reimbursement rule.

**Visibility** might tell you the agent exists, has an owner, ran recently, and authenticated successfully. An activity view might also show that it called a document-search tool.

**Observability** should help you investigate why the answer was wrong.

A correlated trace could show which retrieval call participated in that run. The retrieval system's logs could identify the document version it returned. If you measure answer freshness, metrics could show whether stale answers became more common after an index update.

Those findings would let you test competing explanations: stale retrieval, a tool failure, or a model response that didn't follow the returned evidence.

Each explanation requires different evidence. The trace only tells you the document version if that information was captured. An identity log cannot fill in missing retrieval context.

My practical test is whether I can move from the bad outcome back to the relevant execution steps and evidence. A dashboard showing successful sign-ins answers a narrower question.

## A registry entry doesn't prove telemetry coverage

Microsoft's registry guidance distinguishes the two views: Entra focuses on agents with Entra agent identities; Agent 365 provides a broader inventory that can include agents without an Entra agent identity. Viewing that inventory doesn't require a specific license.[10]

Agent ID is available to all Entra customers, but Microsoft states that extending Entra security features to agents requires Agent 365. Having an identity, licensing its controls, and collecting runtime evidence are separate things to check.[5]

Copilot Studio automatically emits Agent 365 telemetry without manual SDK instrumentation, but its documented coverage has limits: authenticated sessions only, multi-tenant agents excluded, and some content redacted or truncated.[7]

For custom agents, Microsoft recommends the OpenTelemetry Distro for new integrations. The older Agent 365 Observability SDK is deprecated.[3]

And the ingestion documentation makes an unusually useful warning explicit: **"A 200 OK isn't proof of ingestion."** Verify that the data actually lands in the investigation view you intend to use.[3]

Seeing an agent, emitting telemetry, accepting telemetry, and displaying that telemetry are distinct things to verify.

## "Why" needs evidence, too

For this comparison, "understand why" means building a supported explanation from captured evidence. I would not treat an execution trace as proof of a model's internal reasoning. An explanation from the agent is another output to evaluate against the request, available context, tool results, approvals, and resulting action.

My decision rule is straightforward:

**Use Entra Agent ID to establish identity and access accountability. Use Agent 365 to connect broader oversight and supported runtime telemetry. Verify that the evidence reaches far enough into the workflow to explain the outcomes you care about.**

Before you give an agent more authority, pick one failed run and try that investigation. Can you see what happened? Can you explain the failure? Where does the evidence stop?

That last answer tells you what to instrument next.

Thanks for reading!

## Sources

[1] <https://learn.microsoft.com/en-us/microsoft-agent-365/overview>

[2] <https://learn.microsoft.com/en-us/entra/agent-id/identity-professional/sign-in-audit-logs-agents>

[3] <https://learn.microsoft.com/en-us/microsoft-agent-365/developer/observability-concepts>

[5] <https://learn.microsoft.com/en-us/entra/agent-id/what-is-microsoft-entra-agent-id>

[6] <https://learn.microsoft.com/en-us/microsoft-agent-365/developer/microsoft-opentelemetry>

[7] <https://learn.microsoft.com/en-us/microsoft-agent-365/builder/observability>

[8] <https://opentelemetry.io/docs/concepts/signals>

[10] <https://learn.microsoft.com/en-us/entra/agent-id/identity-platform/agent-registry-convergence>
