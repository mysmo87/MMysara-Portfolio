import type { Technology, TechnologyLayer } from "./types";

/**
 * Vendor-agnostic technology landscape.
 *
 * These are POTENTIAL technology choices, described from publicly available
 * product information. Nothing here implies a partnership, reseller
 * agreement, certification, endorsement or contractual relationship.
 *
 * `verified: false` means the description still needs to be checked against
 * the vendor's current public documentation before publication. Product
 * names are trademarks of their respective owners. Logos are not used unless
 * a `logo` path is added after confirming the vendor's brand guidelines.
 */

export const layers: TechnologyLayer[] = [
  {
    id: "L06",
    number: "06",
    name: "AI, Advanced Analytics & Automation",
    role: "Builds, governs and operationalizes models, assistants and automated workflows.",
  },
  {
    id: "L05",
    number: "05",
    name: "Data Management & Integration",
    role: "Integrates, cleanses, governs and shares data from operational systems.",
  },
  {
    id: "L04",
    number: "04",
    name: "Data Protection & Operational Resilience",
    role: "Protects critical data and keeps services recoverable after incidents.",
  },
  {
    id: "L03",
    number: "03",
    name: "Operating Systems & Container Platforms",
    role: "Runs applications and AI services consistently across environments.",
  },
  {
    id: "L02",
    number: "02",
    name: "Compute, Storage & AI Infrastructure",
    role: "Provides the processing, accelerated compute and storage foundations.",
  },
  {
    id: "L01",
    number: "01",
    name: "Cloud Infrastructure",
    role: "Hosts workloads in public, sovereign or hybrid cloud environments.",
  },
];

export const technologies: Technology[] = [
  // Layer 01: Cloud Infrastructure
  {
    id: "google-cloud",
    name: "Google Cloud",
    layer: "L01",
    summary: "Public cloud platform for compute, data analytics and AI services.",
    capabilities: [
      "Scalable compute and managed Kubernetes with Google Kubernetes Engine",
      "Data warehousing and analytics with BigQuery",
      "Machine learning and generative AI with Vertex AI",
      "Sovereign and air-gapped deployment options through Google Distributed Cloud",
    ],
    position:
      "Hosts data platforms, analytics and AI workloads where public or sovereign cloud deployment is appropriate.",
    integration: [
      "Large-scale analytics for forecasting and simulation",
      "Managed AI services for language, vision and translation",
      "Hybrid connectivity with on-premises platforms",
    ],
    relevantSolutions: [
      "passenger-flow-resource-optimization",
      "airport-digital-twin",
      "disaster-crisis-intelligence",
      "ai-knowledge-policy-advisor",
      "driver-risk-intelligence",
      "judicial-case-duration-prediction",
    ],
    verified: false,
    status: "draft",
  },
  {
    id: "microsoft-azure",
    name: "Microsoft Azure",
    layer: "L01",
    summary: "Public cloud platform for applications, data and AI services.",
    capabilities: [
      "Compute, storage and managed Kubernetes with Azure Kubernetes Service",
      "Azure Machine Learning for model development and operations",
      "Azure AI services, including Azure OpenAI",
      "Sovereign cloud options in selected regions",
    ],
    position:
      "Hosts applications, data and AI services, often alongside Microsoft identity and productivity platforms.",
    integration: [
      "Identity integration with Microsoft Entra ID",
      "Hybrid management of on-premises resources with Azure Arc",
      "AI services for document and language processing",
    ],
    relevantSolutions: [
      "intelligent-investigation-management",
      "ai-knowledge-policy-advisor",
      "police-operational-readiness",
      "procurement-integrity-intelligence",
      "cyber-financial-crime-intelligence",
      "child-wellbeing-intelligence",
    ],
    verified: false,
    status: "draft",
  },

  // Layer 02: Compute, Storage & AI Infrastructure
  {
    id: "dell-technologies",
    name: "Dell Technologies",
    layer: "L02",
    summary: "Servers, storage and reference designs for on-premises AI and data workloads.",
    capabilities: [
      "PowerEdge servers, including GPU-accelerated configurations",
      "PowerScale scale-out storage for unstructured data",
      "PowerStore and PowerMax block storage",
      "Dell AI Factory reference designs for on-premises AI",
    ],
    position:
      "Provides on-premises compute and storage for sensitive workloads that must remain within an organization's own data centers.",
    integration: [
      "Storage for large digital evidence volumes",
      "GPU servers for media analysis and model inference",
      "Foundations for private cloud platforms",
    ],
    relevantSolutions: [
      "digital-forensics-intelligence",
      "child-protection-exploitation-intelligence",
      "intelligent-investigation-management",
      "narcotics-chemical-profiling",
      "airport-digital-twin",
    ],
    verified: false,
    status: "draft",
  },
  {
    id: "hpe",
    name: "HPE",
    layer: "L02",
    summary: "On-premises and hybrid infrastructure, including high-performance computing.",
    capabilities: [
      "HPE ProLiant servers",
      "HPE Alletra storage",
      "HPE GreenLake hybrid cloud and as-a-service consumption",
      "High-performance computing and private cloud AI offerings",
    ],
    position:
      "Supplies on-premises and hybrid infrastructure, including high-performance computing for intensive analytics and simulation.",
    integration: [
      "Private cloud for sensitive data",
      "High-performance computing for simulation and forecasting",
      "As-a-service infrastructure models",
    ],
    relevantSolutions: [
      "airport-digital-twin",
      "disaster-crisis-intelligence",
      "digital-forensics-intelligence",
      "intelligent-investigation-management",
    ],
    verified: false,
    status: "draft",
  },
  {
    id: "pure-storage",
    name: "Pure Storage",
    layer: "L02",
    summary: "All-flash storage for performance-sensitive data and AI pipelines.",
    capabilities: [
      "FlashArray all-flash block storage",
      "FlashBlade storage for unstructured file and object data",
      "Evergreen subscription model for non-disruptive upgrades",
      "SafeMode immutable snapshots for ransomware resilience",
    ],
    position:
      "High-performance storage for data-intensive analytics, AI pipelines and evidence repositories.",
    integration: [
      "Fast storage for AI training and inference data",
      "Immutable snapshots for recovery",
      "Persistent storage for container platforms through Portworx",
    ],
    relevantSolutions: [
      "digital-forensics-intelligence",
      "child-protection-exploitation-intelligence",
      "cyber-financial-crime-intelligence",
      "narcotics-chemical-profiling",
    ],
    verified: false,
    status: "draft",
  },
  {
    id: "nvidia",
    name: "NVIDIA",
    layer: "L02",
    summary: "Accelerated computing platforms and software for AI and simulation.",
    capabilities: [
      "GPU-accelerated computing for AI and analytics",
      "CUDA and accelerated libraries",
      "NVIDIA AI Enterprise software platform",
      "NIM microservices for deploying AI models",
      "Omniverse platform for simulation and digital twins",
    ],
    position:
      "Accelerates model training, inference, media analysis and simulation in on-premises and cloud environments.",
    integration: [
      "Image, video and audio analytics",
      "On-premises inference for language models",
      "Simulation for digital twins",
    ],
    relevantSolutions: [
      "digital-forensics-intelligence",
      "child-protection-exploitation-intelligence",
      "airport-digital-twin",
      "ai-knowledge-policy-advisor",
      "disaster-crisis-intelligence",
      "open-source-intelligence-immigration",
    ],
    verified: false,
    status: "draft",
  },
  {
    id: "nutanix",
    name: "Nutanix",
    layer: "L02",
    summary: "Hyperconverged infrastructure for private and hybrid cloud.",
    capabilities: [
      "Hyperconverged compute, storage and virtualization",
      "Nutanix Cloud Platform for hybrid multicloud operations",
      "AHV hypervisor",
      "Nutanix Enterprise AI for running models on premises",
    ],
    position:
      "Simplifies private and hybrid cloud operations for organizations that keep sensitive workloads on premises.",
    integration: [
      "Consolidated private cloud for analytics applications",
      "Kubernetes platform support",
      "Edge deployments for remote sites",
    ],
    relevantSolutions: [
      "police-operational-readiness",
      "intelligent-investigation-management",
      "passenger-flow-resource-optimization",
      "ai-knowledge-policy-advisor",
    ],
    verified: false,
    status: "draft",
  },

  // Layer 03: Operating Systems & Container Platforms
  {
    id: "linux",
    name: "Linux",
    layer: "L03",
    summary: "Open-source operating system kernel used across servers, cloud and edge.",
    capabilities: [
      "Operating system foundation for servers, cloud and edge devices",
      "Basis for container runtimes and Kubernetes",
      "Broad hardware and software ecosystem",
    ],
    position: "The operating system foundation for most data, AI and container workloads.",
    integration: [
      "Base operating system for analytics and AI services",
      "Container hosts",
      "Edge and sensor gateways",
    ],
    relevantSolutions: "all",
    verified: false,
    status: "draft",
  },
  {
    id: "red-hat-enterprise-linux",
    name: "Red Hat Enterprise Linux",
    layer: "L03",
    summary: "Enterprise Linux distribution with long-term support and security tooling.",
    capabilities: [
      "Supported enterprise Linux with long life cycles",
      "Security hardening and compliance tooling",
      "Broad hardware and software certification",
      "Consistent operation across on-premises, cloud and edge",
    ],
    position: "A supported, hardened operating system for mission-critical workloads.",
    integration: [
      "Standardized base for regulated environments",
      "Foundation for Red Hat OpenShift",
      "Automated compliance reporting",
    ],
    relevantSolutions: "all",
    verified: false,
    status: "draft",
  },
  {
    id: "red-hat-openshift",
    name: "Red Hat OpenShift",
    layer: "L03",
    summary: "Enterprise Kubernetes platform for hybrid cloud applications and AI.",
    capabilities: [
      "Enterprise Kubernetes for hybrid cloud",
      "Developer and operations tooling for containerized applications",
      "Red Hat OpenShift AI for model development and serving",
      "Support for disconnected and restricted environments",
    ],
    position:
      "Runs containerized applications and AI services consistently across data centers and clouds.",
    integration: [
      "Portable deployment of analytics services",
      "Model serving close to sensitive data",
      "Consistent operations across sites",
    ],
    relevantSolutions: [
      "intelligent-investigation-management",
      "digital-forensics-intelligence",
      "cyber-financial-crime-intelligence",
      "intelligent-passenger-pre-clearance",
      "ai-knowledge-policy-advisor",
      "procurement-integrity-intelligence",
    ],
    verified: false,
    status: "draft",
  },
  {
    id: "vmware-tanzu",
    name: "VMware Tanzu",
    layer: "L03",
    summary: "Application platform for building and running cloud-native applications.",
    capabilities: [
      "Platform for building and operating cloud-native applications",
      "Kubernetes runtime and management capabilities",
      "Developer tooling and application services",
    ],
    position:
      "Supports cloud-native delivery for organizations standardized on VMware infrastructure.",
    integration: [
      "Modernization of existing applications",
      "Container workloads on existing virtualization estates",
      "Consistent developer workflows",
    ],
    relevantSolutions: [
      "police-operational-readiness",
      "passenger-flow-resource-optimization",
      "judicial-case-duration-prediction",
    ],
    verified: false,
    status: "draft",
  },

  // Layer 04: Data Protection & Operational Resilience
  {
    id: "commvault",
    name: "Commvault",
    layer: "L04",
    summary: "Data protection, backup and cyber resilience across environments.",
    capabilities: [
      "Backup and recovery across on-premises, cloud and SaaS workloads",
      "Cyber resilience and ransomware recovery capabilities",
      "Commvault Cloud platform",
      "Data governance and compliance features",
    ],
    position:
      "Protects critical data such as case records and evidence, and supports recovery after incidents.",
    integration: [
      "Protection of case and evidence repositories",
      "Recovery planning for critical services",
      "Retention aligned with records policies",
    ],
    relevantSolutions: [
      "intelligent-investigation-management",
      "digital-forensics-intelligence",
      "child-protection-exploitation-intelligence",
      "ai-knowledge-policy-advisor",
      "disaster-crisis-intelligence",
    ],
    verified: false,
    status: "draft",
  },
  {
    id: "portworx",
    name: "Portworx",
    layer: "L04",
    summary: "Data services for Kubernetes, from Pure Storage.",
    capabilities: [
      "Persistent storage for Kubernetes applications",
      "Backup and disaster recovery for containerized workloads",
      "Data mobility across clusters and clouds",
    ],
    position:
      "Provides data services and resilience for container platforms running analytics and AI services.",
    integration: [
      "Stateful analytics services on Kubernetes",
      "Disaster recovery for container platforms",
      "Migration between environments",
    ],
    relevantSolutions: [
      "cyber-financial-crime-intelligence",
      "intelligent-passenger-pre-clearance",
      "ai-knowledge-policy-advisor",
      "airport-digital-twin",
    ],
    verified: false,
    status: "draft",
  },

  // Layer 05: Data Management & Integration
  {
    id: "snowflake",
    name: "Snowflake",
    layer: "L05",
    summary: "Cloud data platform for warehousing, sharing and AI on governed data.",
    capabilities: [
      "Cloud data warehousing and data lake workloads",
      "Secure data sharing and collaboration",
      "Snowpark for data engineering and machine learning",
      "Snowflake Cortex AI services",
    ],
    position: "A central analytical data platform for integrating and analyzing data at scale.",
    integration: [
      "Shared analytical layer across solutions",
      "Governed data sharing between agencies, where permitted",
      "Feature preparation for machine learning",
    ],
    relevantSolutions: [
      "cyber-financial-crime-intelligence",
      "ghost-company-detection",
      "procurement-integrity-intelligence",
      "driver-risk-intelligence",
      "passenger-flow-resource-optimization",
      "judicial-case-duration-prediction",
    ],
    verified: false,
    status: "draft",
  },
  {
    id: "informatica",
    name: "Informatica",
    layer: "L05",
    summary: "Data integration, quality, master data and governance.",
    capabilities: [
      "Data integration and transformation",
      "Data quality and profiling",
      "Master data management",
      "Data catalog and governance on Intelligent Data Management Cloud",
    ],
    position: "Integrates, cleanses and governs data from operational systems before analysis.",
    integration: [
      "Entity resolution and master records for people and organizations",
      "Data quality controls on source systems",
      "Lineage for audit and governance",
    ],
    relevantSolutions: [
      "intelligent-investigation-management",
      "ghost-company-detection",
      "procurement-integrity-intelligence",
      "child-wellbeing-intelligence",
      "cyber-financial-crime-intelligence",
    ],
    verified: false,
    status: "draft",
  },

  // Layer 06: AI, Advanced Analytics & Automation
  {
    id: "datarobot",
    name: "DataRobot",
    layer: "L06",
    summary: "Platform for building, deploying and governing AI models.",
    capabilities: [
      "Development and deployment of machine learning models",
      "Automated machine learning",
      "Model monitoring and governance",
      "Generative and agentic AI application development",
    ],
    position:
      "Accelerates development and governance of the predictive models used across the portfolio.",
    integration: [
      "Risk and forecasting models",
      "Model monitoring for drift and fairness",
      "Documentation for model governance",
    ],
    relevantSolutions: [
      "driver-risk-intelligence",
      "ghost-company-detection",
      "judicial-case-duration-prediction",
      "passenger-flow-resource-optimization",
      "procurement-integrity-intelligence",
      "child-wellbeing-intelligence",
    ],
    verified: false,
    status: "draft",
  },
  {
    id: "unifyapps",
    name: "UnifyApps",
    layer: "L06",
    summary: "Enterprise platform for integration, automation and AI-enabled workflows.",
    capabilities: [
      "Integration of enterprise systems",
      "Workflow automation",
      "Low-code building of internal applications",
      "AI agents connected to enterprise data and systems",
    ],
    position:
      "Connects systems and automates the workflows that turn analytical outputs into operational action.",
    integration: [
      "Routing of alerts and cases between systems",
      "Automated workflows around model outputs",
      "Assistants connected to approved systems",
    ],
    relevantSolutions: [
      "police-operational-readiness",
      "ai-knowledge-policy-advisor",
      "procurement-integrity-intelligence",
      "disaster-crisis-intelligence",
    ],
    verified: false,
    status: "draft",
  },
  {
    id: "microsoft",
    name: "Microsoft",
    layer: "L06",
    summary: "AI, analytics and automation within everyday productivity tools.",
    capabilities: [
      "Microsoft 365 Copilot for productivity scenarios",
      "Microsoft Fabric for analytics",
      "Power BI for reporting and visualization",
      "Power Platform for low-code apps and automation",
    ],
    position: "Brings analytics and AI into the tools and workflows employees already use.",
    integration: [
      "Leadership and operational reporting",
      "Low-code applications for frontline teams",
      "Assistants within existing collaboration tools",
    ],
    relevantSolutions: [
      "police-operational-readiness",
      "ai-knowledge-policy-advisor",
      "procurement-integrity-intelligence",
      "judicial-case-duration-prediction",
    ],
    verified: false,
    status: "draft",
  },
];

export const technologiesByLayer = (layerId: Technology["layer"]) =>
  technologies.filter((t) => t.layer === layerId);

export const technologyById = (id: string) => technologies.find((t) => t.id === id);

export const technologiesForSolution = (slug: string) =>
  technologies.filter(
    (t) => t.relevantSolutions !== "all" && t.relevantSolutions.includes(slug),
  );

export const technologyDisclaimer =
  "A vendor-agnostic view of potential technology choices, based on publicly available product information. Product names are trademarks of their respective owners. No partnership, reseller agreement, certification, endorsement or contractual relationship is implied.";
