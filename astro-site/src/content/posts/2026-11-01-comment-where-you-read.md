---
title: "I Want to Comment Where I'm Reading"
date: 2026-11-01
categories: [tech]
tags: [technical, ai, writing, documentation, workflow]
draft: false
excerpt: "I want a repeatable way to co-write articles and maintain documentation: leave feedback in context, let an agent make a scoped change, and review the result."
---

I asked an AI agent to prune the small sections in an article. I meant the little review numbers inserted between paragraphs. The agent shortened the article instead.

We clarified the request and restored the text. But that exchange showed me how much work I was doing to describe the thing I was already looking at.

I'd rather select the offending text and say, “Remove these review labels. Keep the paragraphs.”

That's what I like about the feedback interaction on my documentation site. I can read a page, leave a comment in context, and have an agent act on it. I want that same interaction when we're co-writing an article, reviewing a diagram, or maintaining a guide.

It's something I want to standardize across the places where I write and manage documentation.

## Keep the feedback with the work

Co-writing with an agent gives me more ways to work through an idea. I can start with a goal and have the agent research it, propose a structure and write a complete draft. Then we can work through the argument, examples and wording together. I still own what I mean and what I'm willing to put my name on.

Reviewing that draft as raw text only gets me so far. A chart might be difficult to read even when its labels look fine in Markdown. A qualification might be too far from the claim it limits. A heading might make sense in isolation and interrupt the page when I scroll through it.

I want to review the article as someone will actually read it, with the diagrams, tables and layout in place. When something needs work, that page should be where I leave the request.

Inline review is already a familiar pattern. GitHub supports comments on particular lines or files, suggested changes an author can apply, and conversations marked as resolved.[2] I want that same closeness between feedback and the work, with an agent able to carry out an appropriate edit.

For example, I should be able to select a sentence and write:

> Expand this acronym here. This is the first place the reader encounters it.

Or point at a diagram:

> Keep these categories. Improve the spacing without replacing the framework.

Those are illustrative requests. What matters is that the agent receives the sentence or figure I was reviewing, along with my instruction. I shouldn't have to reconstruct the location in another conversation before we can discuss the change.

## A comment needs a visible outcome

The interaction I want is short:

**Read the page → leave feedback → make a scoped edit → verify it → review the result.**

Behind that interaction, I'd standardize the information that travels with each request:

- **The target:** the document and exact passage, section or figure.
- **The version:** what the author was looking at when the comment was written.
- **The request:** what should change, and anything that must stay intact.
- **The owner:** the agent or person responsible for handling it.
- **The outcome:** what changed, what was checked, or what decision is still needed.

The W3C Web Annotation Data Model provides useful concepts here. It describes text-quote selectors that retain the selected text and surrounding context, and states that describe a particular representation of a resource.[1] I don't need every tool to implement that specification to benefit from the underlying discipline: preserve what the feedback refers to.

A page address alone is weak context once the page changes. “The second paragraph” becomes unreliable after somebody inserts a new introduction. A selected quote plus its surrounding passage and document version gives the agent more to check before editing.

I'd also want the agent to stop when it can't confidently match the request to the current draft. Context helps interpretation; it doesn't eliminate ambiguity.

The outcome needs equal attention. “Sent” confirms that the comment left the form. It doesn't tell me whether the agent received it, understood it or changed the document.

I'd want to see a small set of useful results: queued, changed and verified, needs my decision, or not applied with a reason. If the agent says it clarified a diagram, I should be able to open the revised diagram and judge that claim.

## Editing and publishing are separate decisions

I want agents to do substantive work. That includes researching a claim, writing prose, improving a visual and checking whether the result still builds and reads correctly.

I also want those actions to stay within the request. Asking for an acronym to be expanded shouldn't trigger a rewrite of the argument. Asking for cleaner spacing shouldn't replace my categories with a different framework.

An agent should be able to explain the scope it changed and the evidence it checked. For factual edits, that includes the sources it actually used. For layout edits, it includes the rendered page, rather than a claim that the source code looks right.

Publication is another decision. A comment on a private draft should not silently authorize a push to the live site. The ability to submit feedback also shouldn't establish authority to change credentials, infrastructure or unrelated documents.

That separation matters for documentation too. A note that a procedure is unclear can justify clarifying its wording. Changing the system described by the procedure requires its own authority and verification.

I want the review process to preserve those boundaries without making every sentence edit feel like a production release.

## Standardize the handoff across the tools

Articles and documentation have different review needs. An article needs to sound like me and teach the point I'm trying to make. A procedure needs to reflect how the system actually works. A diagram needs to preserve its relationships and remain readable on the screen where it's used.

The handoff can still be consistent: feedback stays attached to the work, an owner handles it, the change is checked, and I can see the outcome.

I'd apply that pattern wherever I maintain written material, without requiring every surface to become the same editor. The reusable part is the agreement about context, scope, ownership and completion.

The documentation workflow gave me a starting point. Extending it to article previews is still a rollout, and I haven't standardized it everywhere. Even getting a preview open from the reader's device is a separate check from seeing it work on the server. Collecting a comment, delivering it to the agent and showing a verified result each need to work too.

That's the standard I want to build toward. I want to spend the review thinking about the argument and whether the document is useful, rather than moving passages between windows so I can explain which sentence I mean.

If I can read it, I should be able to comment on it, see what happened, and review the change.

Thanks for reading!

## Sources

[1] [W3C: Web Annotation Data Model](https://www.w3.org/TR/annotation-model)

[2] [GitHub: Comments, suggestions and resolved review conversations](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/commenting-on-a-pull-request)
