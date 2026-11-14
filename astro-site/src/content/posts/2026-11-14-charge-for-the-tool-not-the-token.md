---
title: "Charge for the Tool, Not the Token"
date: 2026-11-14
categories: [business]
tags: [ai, mcp, margins]
draft: true
excerpt: "Applied companies that resell lab tokens are buying revenue at margins software never accepted. The ones that get SaaS margins back will sell private data, permission, and the action, and leave the model bill on the client the customer already pays for."
---

Applied AI companies are showing up with ugly gross margins because they are reselling tokens from the labs. They charge a monthly fee, then spend that fee on someone else's model. The product is a client. The cost moves with how long the user talks.

Bessemer surveyed ten of the fastest of these companies, the group it calls Supernovas, and found average gross margins of about 25 percent, often negative. It describes them as close enough to the foundation model that a thin-wrapper label fits, with margins stretched to zero or below while they trade margin for distribution. A slower group in the same report, the Shooting Stars, sat near 60 percent. Bessemer puts the broader AI-product band at 50 to 60 percent, against 80 to 90 percent for classic SaaS, because every query has a compute cost. (Sources: [1], [2])

That spread is the business. A company with its own data and a priced action can live with the Shooting Stars. A company whose product is a flat seat wrapped around someone else's tokens cannot.

TechCrunch reported in April 2026, from people familiar with the numbers, that Cursor ran negative gross margins while it depended on third-party models. It cost more to run the product than the company could charge. A proprietary model, plus cheaper outside models, got Cursor to slight gross-margin profitability. Enterprise accounts turned positive. Individual developer accounts were still losing money. Those figures are not a filing. Owning the model is a real escape for a company that can fund it. It is a different company from the one that sells the tool. (Source: [3])

The other way out is to stop selling the conversation.

I think the next applied company that works looks like a pure MCP server. Private data. A proprietary workflow. Permissions, privacy, and a secure action. No second chat client, and no inference bill. Charge a monthly seat for access to the thing the lab does not have, and let ChatGPT, Claude, Copilot, or Gemini carry the interface.

Model Context Protocol is the split that makes the seat possible. The host is the application the person already uses. It coordinates the model, the consent prompts, and the conversation. The server exposes tools, data, and prompts. If the server needs a completion, the spec lets it ask the host to sample, instead of buying the tokens itself. Hosts handle the orchestration. Servers stay narrow. (Source: [4])

The host does not eat that token cost as a gift to the tool vendor. The customer already pays for the host. The model bill stays on that subscription. The tool company stops carrying it. That is how the gross margin comes back. OpenAI has said the monetization details for apps in ChatGPT will come later. There is no published revenue share to put in the model yet. A future cut is a risk. It is not today's cost. (Source: [5])

The plugs exist, and they are not one product.

Claude documents custom remote MCP connectors on Free, Pro, Max, Team, and Enterprise plans. Free is limited to one. On Team and Enterprise, an owner adds the connector, and each person connects with their own permission. The connection comes from Anthropic's cloud, so the server has to be reachable from there. (Source: [6])

ChatGPT can connect a custom MCP server, and the Apps SDK is built on MCP. Business and Enterprise admins can refresh that server's tools. Enterprise and Edu admins can also limit which actions a published app may take. That is a real attachment point. It is not yet a settled app store with a published take rate. (Sources: [5], [7])

VS Code documents adding an MCP server so Copilot can call a tool the editor does not already have. Gemini CLI documents remote MCP over HTTP, including OAuth. I have not seen a matching connector directory for the consumer Gemini app, so I would not sell "plug into Gemini" as if that chat surface already works like Claude. (Sources: [8], [9])

You still build software. You do not build a second chat client. You build the control plane the seat is for: who can call the tool, what data leaves, which actions need a person, and how you revoke it. I wrote separately about [governing those connections](/tech/managing-mcp-connections/) once a firm starts attaching servers to the harnesses people already use. That problem gets larger if this shape works, because the servers worth paying for are the ones that can change a system of record.

Two habits will recreate the old margin. A tool that calls a lab on your API key, instead of asking the host to sample, means you bought the tokens again. An action that meters a third-party API you pay for on every call has to be priced, or left out of an unlimited seat.

If a lab can reproduce the tool from public documentation, you were a wrapper, and the host will absorb you. If the value is data the lab is not allowed to hold, a workflow the customer already trusts, and a permissioned action with an audit trail, the host needs you in the path. Charge for the seat. Let the client the buyer already funds carry the interface and the tokens.

## Sources

[1] [Bessemer, The State of AI 2025](https://www.bvp.com/atlas/the-state-of-ai-2025)

[2] [Bessemer, The AI pricing and monetization playbook](https://www.bvp.com/atlas/the-ai-pricing-and-monetization-playbook)

[3] [TechCrunch, Cursor fundraising and reported gross margins, April 17, 2026](https://techcrunch.com/2026/04/17/sources-cursor-in-talks-to-raise-2b-at-50b-valuation-as-enterprise-growth-surges/)

[4] [Model Context Protocol architecture, 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/architecture)

[5] [OpenAI Help Center, Building with the Apps SDK](https://help.openai.com/en/articles/12515353-building-with-the-apps-sdk)

[6] [Anthropic, Custom connectors using remote MCP](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)

[7] [OpenAI Help Center, Connecting custom MCP servers in ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)

[8] [VS Code, Add MCP servers](https://code.visualstudio.com/docs/agent-customization/mcp-servers)

[9] [Gemini CLI, MCP servers](https://geminicli.com/docs/tools/mcp-server/)
