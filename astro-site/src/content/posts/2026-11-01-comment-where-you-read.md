---
title: "I Want to Comment Where I'm Reading"
date: 2026-11-01
updated: 2026-12-14
categories: [tech]
tags: [technical, ai, writing, documentation, workflow]
draft: false
excerpt: "When I review an article or a doc with an AI agent, I want to comment on the rendered page, get a scoped edit, and verify the result in place."
---

I asked an AI agent to prune the small sections in an article. I meant the little review numbers inserted between paragraphs. The agent shortened the article instead.

We sorted it out and restored the text, but that exchange showed how much effort I was spending just describing what I was already looking at.

I'd rather select the text and say, "Remove these review labels. Keep the paragraphs."

That's what works on my documentation site: I read a page, leave a comment in context, and let an agent act on it. I want that same workflow everywhere I write, whether I'm co-writing an article, reviewing a diagram, or updating a guide.

## Keep the feedback with the work

When I co-write with an agent, I can start with a goal and have it research the topic, propose a structure, and write a full draft. From there, we work through the argument, examples, and wording together, while I still own what I mean and what carries my name.

Reviewing that draft as raw text only gets me so far. A chart can be hard to read even when its labels look fine in Markdown. A qualification can sit too far from the claim it limits. A heading can make sense in isolation and still break the flow when I scroll the rendered page.

I want to review the article the way a reader will see it, with diagrams, tables, and layout in place. When something needs work, that page is where I should leave the note.

Inline review is nothing new. GitHub already supports comments on specific lines or files, suggested changes an author can apply, and review threads marked as resolved.[1] I want that same closeness between feedback and the work, with an agent able to make the edit.

For example, I should be able to select a sentence and write:

> Expand this acronym here. This is the first place the reader encounters it.

Or point at a diagram:

> Keep these categories. Improve the spacing without replacing the framework.

Either way, the agent gets the exact sentence or figure I was looking at along with my instruction. I shouldn't have to explain where it sits in a separate chat before we can make the change.

## A comment needs a visible outcome

The interaction I want is short:

**Read the page → leave feedback → make a scoped edit → verify it → review the result.**

Behind that loop, every request should carry the same five pieces of context:

- **The target:** the document and exact passage, section, or figure.
- **The version:** the draft revision on screen when the comment was written.
- **The request:** what should change, and anything that must stay intact.
- **The owner:** the agent or person responsible for handling it.
- **The outcome:** what changed, what was checked, or what decision is still needed.

The W3C Web Annotation Data Model already lays out the right primitives: text-quote selectors that capture the selected text with its surrounding context, and states that record the specific representation of a resource.[2] Every tool doesn't need to implement the full spec to borrow the habit of preserving what a comment points to.

A URL alone breaks down as soon as the page moves. "The second paragraph" stops meaning anything after someone adds a new intro. A selected quote, its surrounding text, and the document version give the agent something concrete to match before it touches the file.

If the agent can't reliably match the request to the current draft, it should stop and ask. Context narrows the guesswork; it doesn't remove ambiguity.

The outcome matters just as much. "Sent" only means the form submitted. It doesn't tell me whether the agent received the note, understood it, or changed the file.

I'd want to see a small set of clear states: queued, changed and verified, needs my decision, or not applied with a reason. If the agent says it cleaned up a diagram, I want to open the updated diagram and judge that for myself.

## Editing and publishing are separate decisions

I want agents to do real work: researching claims, drafting prose, tightening visuals, and verifying that the result still builds and reads cleanly.

I also want that work to stay inside the request. Asking to expand an acronym shouldn't trigger a rewrite of the argument. Asking for better spacing shouldn't swap my categories for a different framework.

The agent should report what it changed and what it checked. For factual edits, that means the sources it actually read. For layout edits, that means checking the rendered page instead of assuming the source looks right.

Publishing is a separate call. A comment on a private draft shouldn't silently authorize a push to the live site, and permission to leave feedback shouldn't grant authority to touch credentials, infrastructure, or unrelated files.

The same boundary holds for documentation. Flagging an unclear procedure justifies tightening the wording. Changing the system behind that procedure takes its own approval and verification.

A good review workflow keeps those boundaries intact without turning every sentence fix into a production release.

## Standardize the review pattern across tools

Articles and documentation have different review needs. An article needs to sound like me and teach the point I'm trying to make. A procedure needs to reflect how the system actually works. A diagram needs to preserve its relationships and stay readable on the screen where it's used.

The review loop can still work the same way: feedback stays attached to the work, a clear owner picks it up, the edit gets checked, and the outcome is visible.

I'd apply that pattern wherever I maintain written material, without forcing every tool to become the same editor. What carries over is the agreement on context, scope, responsibility, and completion.

My documentation workflow gave me a starting point. Extending it to article previews is still in progress, and it isn't standardized everywhere yet. Opening a preview from a reader's device is its own check, separate from seeing it run on the server. Capturing a comment, delivering it to the agent, and showing a verified result each have to hold up on their own.

That's the bar I'm building toward. Review time should go into the argument and whether the document is actually useful, instead of copying passages between windows to explain which sentence I mean.

If I can read it, I should be able to comment on it, see what happened, and review the change.

## Sources

[1] [GitHub: Comments, suggestions and resolved review conversations](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/commenting-on-a-pull-request)

[2] [W3C: Web Annotation Data Model](https://www.w3.org/TR/annotation-model)
