export interface ResumeEra {
    id: string;
    years: string;
    title: string;
    org: string;
    bullets: string[];
    recognition?: string[];
    skills: string[];
}

export interface CertGroup {
    vendor: string;
    count: number;
    certs: string[];
}

export interface Education {
    degree: string;
    school: string;
    year: string;
}

export interface Competency {
    label: string;
    skills: string[];
}

export interface SpeakingEngagement {
    title: string;
    venue: string;
    url?: string;
}

export const summary = {
    name: "Thor G. Draper Jr",
    positioning: "Enterprise Sales & Security Leader | Healthcare & Life Sciences (HCLS) | Cloud, AI Governance & Cybersecurity",
    location: "Charlotte, NC",
    headline: "Senior Security Solution Engineer at Microsoft pairing a decade of direct sales, P&L branch leadership (40+ staff), and business ownership with six years of hands-on cloud, cybersecurity, and AI governance execution.",
    sub: "Guides U.S. healthcare and life sciences (HCLS) executives through complex security, regulatory, and AI adoption decisions, combining technical credibility with commercial discovery and business-case rigor.",
    contact: {
        email: "thordraper2@outlook.com",
        linkedin: "https://www.linkedin.com/in/thor-draperjr/",
    },
};

export const education: Education[] = [
    { degree: "B.P.S. Applied Cybersecurity", school: "SANS Technology Institute", year: "2024" },
    { degree: "A.A.S. IT, Cloud & Virtualization", school: "Central Piedmont Community College", year: "2021" },
];

export const certifications: CertGroup[] = [
    { vendor: "GIAC", count: 9, certs: ["GOSI", "GPCS", "GCIA", "GPYC", "GCLD", "GCIH", "GSEC", "GFACT", "GISF"] },
    { vendor: "CompTIA", count: 8, certs: ["CySA+", "Cloud+", "Linux+", "Server+", "Security+", "Network+", "A+", "ITF+"] },
    { vendor: "Microsoft", count: 3, certs: ["SC-200", "SC-900", "AI-900"] },
    { vendor: "VMware", count: 1, certs: ["VCP-DCV"] },
    { vendor: "Cisco", count: 1, certs: ["CCNA"] },
];

export const timeline: ResumeEra[] = [
    {
        id: "security",
        years: "2024 - Present",
        title: "Sr. Security Solution Engineer",
        org: "Microsoft Corporation",
        bullets: [
            "Own the technical win across named U.S. health systems and MedTech accounts in an enterprise U.S. HLS security pod, exceeding all four FY26 revenue buckets (100% attainment).",
            "Led technical work behind recent M365 E5/E7 wins (including an 8-figure-TCV M365 E5 step-up, 7-figure identity governance motion, and mid-6-figure Defender Experts expansion) and serve as technical lead across active E7, Purview, and competitive takeout pipeline.",
            "Run CISO and architecture deep dives that prove out AI governance and Zero Trust directly in customer tenants, displacing incumbent point solutions and turning compliance blockers into production deployments.",
            "Orchestrate account teams, partners, specialists, and engineering through complex multi-stakeholder evaluations to accelerate enterprise HCLS deals from executive discovery to close.",
        ],
        recognition: [
            "Living Our Culture (FY26 Q3)",
            "Sales Excellence Momentum Program, Enterprise Sales Ready (FY26 H2)",
            "Microsoft Hackathon 2025 Challenge Winner",
        ],
        skills: ["Enterprise HCLS", "CISO & Architecture Deep Dives", "AI Governance & Zero Trust", "M365 E5/E7 & Purview", "Multi-Stakeholder Orchestration"],
    },
    {
        id: "azure",
        years: "2021 - 2024",
        title: "Azure Network Support Engineer, Azure Rapid Response",
        org: "Microsoft Corporation",
        bullets: [
            "Resolved critical enterprise incidents and escalations across 18 Azure IaaS technologies, restoring mission-critical workloads and translating complex root causes for executive and technical stakeholders.",
            "Served as team lead for proactive Azure architecture and security posture reviews, coordinating cross-functional engineers and guiding enterprise customers through remediation roadmaps.",
            "Applied Microsoft Sentinel and Log Analytics to infrastructure investigations, security reviews, and operational decision support.",
        ],
        skills: ["Azure IaaS", "Critical Incident Response", "Architecture Reviews", "Security Posture Reviews", "Technical Team Leadership"],
    },
    {
        id: "teaching",
        years: "2020 - 2024",
        title: "Cybersecurity Instructor, Adjunct",
        org: "Trilogy Education",
        bullets: [
            "Taught Windows/Linux administration, ethical hacking, and SIEM operations through hands-on labs; earned the highest Net Promoter Score in the 2020 cohort by making complex technical topics actionable.",
        ],
        skills: ["Technical Instruction", "Technical-to-Business Translation", "Curriculum Design", "SIEM", "Mentorship"],
    },
    {
        id: "biz-technology",
        years: "Dec 2020 - Apr 2021",
        title: "Information Systems Engineer",
        org: "Biz Technology Solutions",
        bullets: [
            "Led client discovery and network audits across healthcare, real estate, and commercial accounts, identifying infrastructure gaps that generated follow-on cloud migration engagements.",
        ],
        skills: ["Client Discovery", "Network Assessment", "Cloud Migration", "Opportunity Development", "PowerShell"],
    },
    {
        id: "nucentric",
        years: "Jan 2020 - Dec 2020",
        title: "Network Administrator",
        org: "Nucentric Solutions",
        bullets: [
            "Built and supported ESXi and Hyper-V environments and automated routine systems administration using PowerShell.",
        ],
        skills: ["Infrastructure Operations", "Virtualization", "PowerShell Automation", "Customer Support", "Technical Troubleshooting"],
    },
    {
        id: "g-net",
        years: "Jul 2019 - Jan 2020",
        title: "Technical Account Manager",
        org: "G-Net Solutions",
        bullets: [
            "Prospected and developed enterprise technology opportunities across North Carolina, South Carolina, and Virginia as a value-added reseller.",
        ],
        skills: ["Full-Cycle Solution Selling", "Prospecting", "Territory Development", "Technical Consulting", "Deployment Guidance"],
    },
    {
        id: "stay-fit",
        years: "Apr 2019 - Jan 2020",
        title: "Owner and Operator",
        org: "Stay Fit CLT",
        bullets: [
            "Founded and operated a Charlotte fitness business, owning customer acquisition, daily operations, and retention through a successful exit.",
        ],
        skills: ["Business Ownership", "Sales", "Operations", "Customer Retention", "Business Sale"],
    },
    {
        id: "paychex",
        years: "Apr 2018 - Apr 2019",
        title: "Mid-Market Consultant",
        org: "Paychex",
        bullets: [
            "Sold payroll and HR technology solutions to mid-market organizations through consultative discovery and needs-based business cases.",
        ],
        skills: ["B2B Solution Selling", "Mid-Market Customers", "Consultative Discovery", "Payroll & HR Solutions"],
    },
    {
        id: "enterprise",
        years: "Apr 2012 - Apr 2017",
        title: "Branch Manager",
        org: "Enterprise Rent-A-Car",
        bullets: [
            "Led 40+ employees at the company's largest non-airport location, owning full branch P&L, sales growth, customer experience, and management development.",
        ],
        skills: ["P&L Management", "People Leadership", "Customer Experience", "Business Operations", "Performance Management"],
    },
    {
        id: "military",
        years: "2010 - 2016",
        title: "Infantryman, E-4",
        org: "Army National Guard",
        bullets: [
            "Served six years as an infantryman, developing operational discipline, team coordination, accountability, and calm decision-making under pressure.",
        ],
        skills: ["Team Leadership", "Operational Discipline", "Accountability", "Coordination", "Service"],
    },
];

export const specialRoles = [
    {
        title: "Apprentice Handler",
        org: "SANS Internet Storm Center",
        year: "2023",
        description: "Deployed DShield sensors and web application honeypots to analyze internet-facing threats and publish security diaries for the global infosec community.",
        link: { label: "View ISC Diary Archive", url: "https://isc.sans.edu/diaryarchive.html" },
    },
];

export const speakingEngagements: SpeakingEngagement[] = [
    {
        title: "Defender for AI Services: Threat Protection and AI Red Team Workshop",
        venue: "Microsoft Tech Community",
        url: "https://techcommunity.microsoft.com/blog/microsoftdefendercloudblog/defender-for-ai-services-threat-protection-and-ai-red-team-workshop/4464771",
    },
    {
        title: "Managing Mentors",
        venue: "RVASec 2021",
        url: "https://youtu.be/bxD_0kLMnQs?si=-6-QRtrzAT6LTrgl",
    },
    {
        title: "Managing Mentors",
        venue: "Netflix/2U Speaker Series",
    },
];

export const competencies: Competency[] = [
    {
        label: "Enterprise Commercial & GTM",
        skills: ["Strategic Account Execution", "C-Suite & CISO Discovery", "Multi-Stakeholder Orchestration", "Business-Case Framing", "Competitive Displacements", "P&L & Team Leadership"],
    },
    {
        label: "AI, Cloud & HCLS Transformation",
        skills: ["AI Security & Governance", "Agentic AI Workflows", "Zero Trust & Identity Security", "Cloud Security Posture", "HIPAA / Regulatory Risk Translation", "Microsoft Security Portfolio"],
    },
    {
        label: "Technical Depth",
        skills: ["Azure IaaS & Networking", "Microsoft Purview & Defender", "Microsoft Sentinel & KQL", "PowerShell", "Linux & Windows Security", "Virtualization"],
    },
];
