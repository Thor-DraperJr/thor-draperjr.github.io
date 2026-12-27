// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// https://astro.build/config
export default defineConfig({
	site: 'https://thordraperjr.com',
	integrations: [mdx()],
	markdown: {
		shikiConfig: {
			transformers: [{
				name: 'readable-dark-code-comments',
				span(node) {
					// GitHub Dark's default gray falls below AA for comments on its code surface.
					if (node.properties.style === 'color:#6A737D') {
						node.properties.style = 'color:#91989F;color:color-mix(in srgb,#91989F 75%,#FCFAF2)';
					}
				},
			}],
		},
	},
	redirects: {
		// Wave 1: 2026 consolidations
		'/tech/m365-e3-e5-e7-zero-trust-map/': '/tech/m365-e3-e5-e7-security-coverage/',
		'/tech/presentation-workflow/': '/tech/how-my-website-becomes-a-presentation/',
		'/tech/agentic-tool-the-agent-can-carry/': '/tech/social-posts-as-a-byproduct/',

		// Wave 2: Agent 365 consolidations
		'/tech/agent-risk-governance/': '/tech/when-ai-app-becomes-an-agent/',
		'/tech/third-party-agents-agent-365/': '/tech/governing-code-first-agents-agent-365/',
		'/tech/onboarding-byo-mcp-servers-agent-365/': '/tech/governing-code-first-agents-agent-365/',

		// Wave 3: 2021-2024 career, goal, and learning consolidations
		'/business/creating-your-momentum/': '/business/goal-methodology/',
		'/business/alignment/': '/business/goal-methodology/',
		'/business/framework/': '/business/learning/',
		'/business/virtual-networking/': '/tech/cyberpath/',
		'/business/raising-the-average/': '/tech/cyberpath/',
		'/business/experience/': '/tech/cyberpath/',
		'/business/dont-wait-contribute/': '/tech/cyberpath/',
		'/business/game/': '/tech/cyberpath/',
		'/business/training/': '/tech/cyberpath/',
		'/business/hammer/': '/tech/cyberpath/',
		'/tech/feedback-loops/': '/tech/cyberpath/',
		'/tech/coding/': '/tech/cyberpath/',
		'/tech/HelpfulLinks/': '/tech/cyberpath/',
		'/tech/certSalaryExpectations/': '/tech/cyberpath/',

		// Retired outdated/thin posts
		'/business/planning-for-success/': '/archive/',
		'/tech/azure-to-aws/': '/archive/',
		'/tech/twitter-to-powerbi/': '/archive/',
		'/tech/iac/': '/tech/four-repos-that-taught-me-ai/',
		'/business/1mil/': '/business/goal-methodology/',
		'/life/habits/': '/business/goal-methodology/',
		'/life/balancinglife/': '/business/goal-methodology/',
		'/tech/github-copilot-devops-lab/': '/tech/four-repos-that-taught-me-ai/',
		'/tech/modernizing-my-blog-with-ai/': '/tech/how-my-website-becomes-a-presentation/',
	},
});
