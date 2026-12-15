---
title: "Most SaaS Should Become an MCP Server"
date: 2026-11-14
updated: 2026-12-14
categories: [business]
tags: [ai, mcp, margins, saas]
draft: false
excerpt: "Reselling lab tokens wrecks software gross margins. Keep the data, policy, and system of record, charge the seat, and let the customer pay the lab for the conversation."
---

We are getting the economics of AI software backwards. Most SaaS products do not need a built-in assistant. They need to become an MCP server.

The default move is to build the chat, the agent, and the workflow, then buy lab tokens to run them. That turns a software vendor into a low-margin or negative-margin token reseller. Bessemer surveyed ten of the fastest-growing AI companies, its Supernovas group, and found average gross margins around 25 percent, often negative, close enough to the foundation model that the thin-wrapper label fits. A slower group in the same report sat near 60 percent. Across AI products overall, Bessemer puts gross margins at 50 to 60 percent, compared with 80 to 90 percent for classic SaaS, because every query carries a compute bill. (Sources: [1], [2])

TechCrunch reported in April 2026, citing people familiar with the numbers, that Cursor ran negative gross margins on third-party models. A proprietary model got it to slight gross-margin profitability, with enterprise accounts positive and individual accounts still losing money. Those are reported figures, not filings. Owning the model is a real escape if you can fund it, and a different business from SaaS that already owns a system of record. (Source: [3])

## Keep the system of record, offload the conversation

Run the opposite play.

Take HR software. Skip the built-in AI assistant and become the best MCP server for HR. Expose tools to:

1. Benchmark salaries against proprietary market data.
2. Run compensation reviews and calculate pay equity.
3. Model salary increases against a department's budget.
4. Recommend promotions based on company policies.
5. Update employee compensation in the HRIS.
6. Manage approvals, permissions, and audit trails.

Let ChatGPT, Claude, or Copilot handle the conversation, the reasoning, and the orchestration, and let the customer pay for the tokens.

You keep the valuable stuff: proprietary data, integrations, business logic, permissions, compliance, and the system of record. You still charge a subscription, without paying to generate every answer. That lets you ship faster, with fewer engineers, and get software-like gross margins back.

## How MCP splits the bill, and where the plugs exist

Model Context Protocol is the split that makes that seat work. The host is the application the person already uses, coordinating the model and the conversation. The server exposes the tools, data, and prompts. When the server needs a completion, the spec lets it ask the host to sample instead of buying the tokens itself. (Source: [4])

The host is not gifting you compute. The customer already pays for the host, so the tool vendor stops carrying inference. OpenAI has said monetization details for apps in ChatGPT will come later, so there is no published revenue share to model yet. A future cut is a risk, not today's cost. (Source: [5])

The host plugs exist, and they are distinct products:

- **Claude** documents custom remote MCP connectors from Free through Enterprise, with Free limited to one connector and traffic coming from Anthropic's cloud. (Source: [6])
- **ChatGPT** can connect a custom MCP server, and its Apps SDK is built on MCP. Business and Enterprise admins can refresh that server's tools, while Enterprise and Edu admins can limit which actions a published app may take. (Sources: [5], [7])
- **VS Code** documents adding an MCP server so Copilot can call a tool the editor does not already have. (Source: [8])
- **Gemini CLI** documents remote MCP, though I have not seen a matching directory for the consumer Gemini app. (Source: [9])

You still build the control plane the seat is for: who can call each tool, what data leaves, which actions need a person, and how access gets revoked. I wrote separately about [governing those connections](/tech/managing-mcp-connections/). Two habits will recreate the old margin drag. If a tool calls a lab on your API key, you are buying tokens again. If an action meters a paid third-party API, price it separately or leave it out of an unlimited seat.

## The same test, applied to residential brokerage

The tempting real estate server exposes the listing feed: benchmark a price, draft an offer, push a status change. That is the HR example built on the wrong system of record.

MLS Now's 2026 rules state that the service's information is for participants and their affiliated licensees, and may not be transferred to any third party, including software vendors or online AI tools, without a separate license agreement from MLS Now. An IDX or VOW display must also tell the consumer the data is for personal, non-commercial use and may not be used for any purpose other than identifying a property to purchase or lease. A chat host is a third party, so shipping the MLS compilation into one is a licensing problem before it is a product. (Source: [10])

The server worth charging for sits on the record the firm already owns: the transaction file, the commission plan, the brokerage's approval rules, and the audit trail. Expose tools that check a file against required documents, model a net sheet against the firm's commission plan, route a decision to the managing broker, and write the result back to the file. Leave the MLS compilation out unless that MLS has licensed that exact path.

Property management matches the HR example more closely because the operator holds the rent roll, lease, and work orders directly, outside any shared listing compilation. I have not verified a specific vendor's license terms, so I will not name one.

Lofty's brokerage page already advertises an MCP server connecting a customer's agents to Lofty data and workflows. I have not tested it, so treat that as a marketing claim showing the category is being sold, not a recommendation. (Source: [11])

The next generation of SaaS may not need much of a UI at all. Build the best MCP server for the record you own, charge for the seat, and let the client the buyer already funds carry the interface and the tokens.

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
