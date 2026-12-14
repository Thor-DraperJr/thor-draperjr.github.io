// The figures and reading export share these labels and qualifications.
export const integrationPaths = [
  {
    title: 'Registry sync', verb: 'Discover', tag: 'Inventory first',
    summary: 'Bring external agents into the registry. Keep the source platform in the control loop.',
    examples: 'Amazon Bedrock, Google Vertex AI, Salesforce Agentforce, Databricks Genie, Anthropic Claude Managed Agents, Oracle Generative AI Agents, Snowflake Cortex',
    gains: ['Agent inventory and metadata in the Agent 365 registry', 'Source-platform activity where supported, through Frontier preview collection', 'Optional agent deletion requires a separate source permission'],
    limits: ['Synchronization is manual; source deletions may leave registry records', 'Oracle and Snowflake observability are marked coming soon', 'Agent execution and source credentials remain under source-platform control'],
    detail: 'Connections are read-only by design, apart from explicitly permitted deletion. They do not execute agents or add code-level identity capabilities. Verify platform-specific collection; a registry entry alone does not establish runtime coverage.',
  },
  {
    title: 'Ecosystem partners', verb: 'Connect', tag: 'Pre-integrated routes',
    summary: 'Deploy ready-built agents, or build on an integrated agent factory.',
    examples: 'Zendesk, Genspark, Box, Sophos; factories: Kore, n8n, Kasisto. Manus and Egnyte are marked coming soon.',
    gains: ['Discover, deploy and manage ready-built agents in the Microsoft 365 admin center', 'Integrated factories provision governed Entra Agent IDs and supported compliance and observability'],
    limits: ['Capabilities and availability depend on the partner', 'AI teammate experiences require Frontier participation where noted'],
    detail: 'Partner integration can provide the identity and telemetry work for you. Ask what that specific integration implements rather than assuming every partner has identical coverage.',
  },
  {
    title: 'Custom onboarding', verb: 'Instrument', tag: 'Agent 365 SDK + identity',
    summary: 'Integrate identity, runtime evidence and the controls your custom agent needs.',
    examples: 'Custom agents and agents built on third-party runtimes',
    gains: ['Microsoft Entra Agent ID for identity and access policy', 'Lifecycle ownership and human sponsorship', 'Purview audit, eDiscovery and DLP through supported integrations', 'Defender threat detection and hunting for supported activity'],
    limits: ['SDK adoption alone does not turn on every policy', 'Permissions, telemetry, configuration and licensing still determine coverage'],
    detail: 'Use SDK-assisted onboarding for a custom runtime, then verify each control separately. Conditional Access, Identity Protection and time-limited access need their own supported configuration.',
  },
];

export const authenticationPaths = [
  {
    title: 'Sidecar', fit: 'Containerized agents: Azure Container Apps, Kubernetes or on-premises',
    nodes: ['Third-party agent', 'Entra ID Auth SDK sidecar', 'Microsoft Entra Agent ID', 'Your API / Microsoft Graph'],
    steps: [
      { from: 0, to: 1, title: 'Request a token', text: 'The agent asks its companion container for an access token.' },
      { from: 1, to: 2, title: 'Authenticate to Entra', text: 'The sidecar acquires a token using the configured identity credential.' },
      { from: 2, to: 0, title: 'Return the access token', text: 'Entra returns the token through the sidecar to the agent. The sidecar keeps credential acquisition out of agent code.' },
      { from: 0, to: 3, title: 'Call and validate', text: 'The agent sends the Entra-issued token to the API. The API validates its audience, issuer, signature and permissions.' },
    ],
  },
  {
    title: 'Workload identity federation', fit: 'AWS STS / OIDC and Google Cloud workload identity; requires configured trust',
    nodes: ['Agent on AWS / GCP', 'Native workload identity', 'Microsoft Entra Agent ID', 'Your API / Microsoft Graph'],
    steps: [
      { from: 0, to: 1, title: 'Use the native identity', text: 'The workload authenticates through its external identity provider.' },
      { from: 1, to: 2, title: 'Exchange the assertion', text: 'A supported external assertion is exchanged using a preconfigured federated identity credential. No sidecar is required.' },
      { from: 2, to: 0, title: 'Receive the Entra token', text: 'The agent receives an Entra access token for the requested resource.' },
      { from: 0, to: 3, title: 'Call and validate', text: 'The agent calls the API, which must accept and validate Entra-issued tokens. Federation does not govern unrelated external credentials.' },
    ],
  },
];

export const delegationActors = ['User', 'Client app', 'Agent: blueprint + identity', 'Microsoft Entra ID', 'Resource API'];
export const delegationSteps = [
  { from: 0, to: 1, title: 'User signs in', token: 'Tc', text: 'The client obtains a real user access token, audienced to the agent identity blueprint. Consent must already cover the required access.' },
  { from: 1, to: 2, title: 'Client passes the user token', token: 'Tc', text: 'The client sends Tc to the agent. A token intended for Microsoft Graph cannot substitute for this blueprint-audienced assertion.' },
  { from: 2, to: 3, title: 'Blueprint authenticates', token: 'Credential', text: 'The blueprint presents its credential and identifies the child agent. Prefer managed identity or a federated credential; avoid production client secrets.' },
  { from: 3, to: 2, title: 'Entra returns the exchange token', token: 'T1', text: 'T1 binds the blueprint to the child agent identity. It is not the final resource token.' },
  { from: 2, to: 3, title: 'Agent exchanges both tokens', token: 'T1 + Tc', text: 'The child agent requests delegated access. Entra validates the identity linkage, user assertion and applicable authorization policies.' },
  { from: 3, to: 2, title: 'Entra returns a resource token', token: 'Resource token', text: 'The token represents the agent acting for this user, within authorized delegated access. Conditional Access for this flow is evaluated against the user.' },
  { from: 2, to: 4, title: 'Agent calls the API for the user', token: 'Delegated access', text: 'The API validates the token. Supported records can distinguish this delegated action from human-only activity and from the agent using its own access.' },
];

export const activityDestinations = [
  { title: 'Microsoft 365 admin center', role: 'Operate', summary: 'Usage, traces, health and risk signals', requirement: 'Supported Agent 365 observability ingestion', detail: 'Observability data is retained for 30 days. Customer content is stored in the tenant default geography, with documented exceptions for some service-generated data. This is not your long-term evidence archive.' },
  { title: 'Microsoft Purview', role: 'Preserve & protect', summary: 'Audit, captured prompts and responses, eDiscovery and DLP', requirement: 'Supported audit capture; Purview SDK for content protection', detail: 'Purview policies and supported integrations determine what is captured, retained or evaluated. DLP can evaluate supported agent content before it proceeds. Observability spans alone do not enable every Purview control.' },
  { title: 'Microsoft Defender → Sentinel', role: 'Investigate', summary: 'Threat detections, advanced hunting and custom detections', requirement: 'Supported Defender activity and configured SIEM integration', detail: 'Defender uses supported agent activity for detection and investigation. Forwarding relevant signals to Sentinel requires the appropriate connector and configuration; it is not an automatic copy of all traces.' },
];

export const attributionTypes = [
  ['Human user', 'The person performs the action.'],
  ['Agent with its own access', 'The agent acts with its own authorized permissions.'],
  ['Agent acting for a user', 'The record needs both agent and user context.'],
];
