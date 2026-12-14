---
title: "Most SaaS Should Become an MCP Server"
date: 2026-11-14
categories: [business]
tags: [ai, mcp, margins, saas]
draft: false
excerpt: "Most SaaS should become an MCP server. Keep the data, the policy, and the system of record, charge the seat, and let the customer pay the lab for the conversation."
---

I came to the conclusion that most SaaS should become an MCP server. We are getting the economics of AI software backwards.

The familiar move was to build the chat, the agent, and the workflow, then buy the tokens from a lab. A lot of those companies are reselling tokens at low or negative gross margins. Bessemer surveyed ten of the fastest, the group it calls Supernovas, and found average gross margins of about 25 percent, often negative. It describes them as close enough to the foundation model that a thin-wrapper label fits. A slower group in the same report sat near 60 percent. Bessemer puts the broader AI-product band at 50 to 60 percent, against 80 to 90 percent for classic SaaS, because every query has a compute cost. (Sources: [1], [2])

TechCrunch reported in April 2026, from people familiar with the numbers, that Cursor ran negative gross margins while it depended on third-party models. A proprietary model got it to slight gross-margin profitability, with enterprise accounts positive and individual accounts still losing money. Those figures are not a filing. Owning the model is a real escape for a company that can fund it. It is a different company from the one that already has a system of record. (Source: [3])

A SaaS company should do the opposite.

Take HR software. Do not build an AI assistant. Become the best MCP server for HR. Expose tools to:

1. Benchmark salaries against proprietary market data.
2. Run compensation reviews and calculate pay equity.
3. Model salary increases against a department's budget.
4. Recommend promotions based on company policies.
5. Update employee compensation in the HRIS.
6. Manage approvals, permissions, and audit trails.

Let ChatGPT, Claude, or Copilot handle the conversation, the reasoning, and the orchestration. Let the customer pay for the tokens.

The SaaS company keeps the valuable stuff: proprietary data, integrations, business logic, permissions, compliance, and the system of record. You still charge a subscription. You are no longer paying to generate every answer. You can ship faster, with fewer engineers, and get software-like gross margins back.

Model Context Protocol is the split that makes the seat possible. The host is the application the person already uses. It coordinates the model and the conversation. The server exposes the tools, the data, and the prompts. If the server needs a completion, the spec lets it ask the host to sample, instead of buying the tokens itself. (Source: [4])

The host does not eat that cost as a gift. The customer already pays for the host. The tool company stops carrying it. OpenAI has said the monetization details for apps in ChatGPT will come later. There is no published revenue share to put in the model yet. A future cut is a risk. It is not today's cost. (Source: [5])

The plugs exist, and they are not one product.

Claude documents custom remote MCP connectors from Free through Enterprise, with Free limited to one, and the connection comes from Anthropic's cloud. (Source: [6])

ChatGPT can connect a custom MCP server, and the Apps SDK is built on MCP. Business and Enterprise admins can refresh that server's tools. Enterprise and Edu admins can limit which actions a published app may take. (Sources: [5], [7])

VS Code documents adding an MCP server so Copilot can call a tool the editor does not already have. (Source: [8]) Gemini CLI documents remote MCP. I have not seen a matching directory for the consumer Gemini app. (Source: [9])

You still build the control plane the seat is for: who can call the tool, what data leaves, which actions need a person, and how you revoke it. I wrote separately about [governing those connections](/tech/managing-mcp-connections/). Two habits will recreate the old margin. A tool that calls a lab on your API key means you bought the tokens again. An action that meters a third-party API you pay for has to be priced, or left out of an unlimited seat.

## The same test, applied to residential brokerage

The tempting real estate server exposes the listing feed. Benchmark a price. Draft an offer. Push a status change. That is the HR example with the wrong record.

MLS Now's 2026 rules say the service's information is for participants and their affiliated licensees. It may not be transferred to any third party, including software vendors or online AI tools, without a separate license agreement from MLS Now. An IDX or VOW display has to tell the consumer the data is for personal, non-commercial use, and that it may not be used for any purpose other than to identify a property to purchase or lease. A chat host is a third party. Shipping the compilation into it is a license problem before it is a product. (Source: [10])

The server worth charging for is the record the firm already holds. The transaction file. The commission plan. The brokerage's own approval rules. The audit trail. Expose tools that check a file against the firm's required documents, model a net sheet against the firm's plan, route a decision to the managing broker, and write the result back to that file. Leave the MLS compilation out unless that MLS has licensed that exact path.

Property management is the closer match to the HR example. The operator holds the rent roll, the lease, and the work order. Those are not a shared listing compilation. I have not verified a specific vendor's license, so I would not name one.

A brokerage platform already advertises the shape. Lofty's brokerage page describes an MCP server that connects a customer's own agents to Lofty data and workflows. That is a marketing claim. I have not tested the server. It shows the category is being sold. It is not a recommendation. (Source: [11])

The next generation of SaaS might not have much of a UI at all. The product is an incredibly good MCP server. Charge for the seat. Let the client the buyer already funds carry the interface and the tokens.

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

[10] [MLS Now Rules and Regulations, 2026](https://mlsnow.com/wp-content/uploads/2026/04/MLS-Now-Rules-and-Regulations-Adopted-2026.pdf)

[11] [Lofty, brokerage platform](https://lofty.com/solutions-brokers)
