import type { DomainId, Solution } from "./types";

/**
 * Solution portfolio.
 *
 * All entries are PROPOSED advisory capabilities and potential implementation
 * approaches, not products or completed engagements. Every entry stays in
 * "draft" until its text is reviewed and approved for publication.
 *
 * Do not add implementation timelines, costs, customer references,
 * performance statistics or complexity ratings.
 */
export const solutions: Solution[] = [
  // ---------------------------------------------------------------------
  // Domain 01: Policing & Criminal Intelligence
  // ---------------------------------------------------------------------
  {
    slug: "intelligent-investigation-management",
    number: 1,
    domain: "policing",
    name: "Intelligent Investigation Management",
    valueStatement:
      "Connect cases, evidence, entities, and investigative workflows to support more informed investigative decisions.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "case-network" },
    overview: {
      challenge:
        "Investigative information is often spread across case files, evidence systems, reports and communications. This makes it difficult to see connections, prioritize lines of enquiry and keep a consistent investigative record.",
      capability:
        "A unified investigation environment that links cases, evidence, people, organizations, locations and events, supports structured investigative workflows, and surfaces relevant connections for investigators to review.",
      value: [
        "A connected view of cases and entities instead of isolated records",
        "More consistent investigative workflows and supervision",
        "Earlier identification of links between related cases",
        "A traceable record of investigative decisions",
      ],
    },
    underTheHood: {
      dataSources: [
        "Case and incident management records",
        "Evidence and property registers",
        "Witness, suspect and victim statements",
        "Communications data, where lawfully obtained",
        "Partner-agency and open-source information, where authorized",
      ],
      analyticalTechniques: [
        "Entity resolution across records and systems",
        "Link and network analysis",
        "Timeline and geospatial analysis",
        "Case similarity and pattern detection",
      ],
      aiCapabilities: [
        "Entity extraction from statements and reports",
        "Semantic search across case documents",
        "Summaries of case files for supervisory review",
        "Suggested links presented for investigator validation",
      ],
      architecture: [
        "Ingestion and integration layer for source systems",
        "Governed data platform with an entity graph",
        "Analytics and AI services layer",
        "Investigator workspace with role-based access and audit logging",
      ],
      integration: [
        "Existing records management and case systems",
        "Digital forensics and evidence management platforms",
        "Identity and access management",
        "Inter-agency data-sharing gateways, where permitted",
      ],
    },
    blueprint: {
      approach: [
        "Map investigative workflows and decision points with practitioners",
        "Prioritize data sources and define the entity model",
        "Deliver an initial workspace for a defined case category",
        "Expand to further case types and sources based on measured value",
      ],
      requiredCapabilities: [
        "Investigation process ownership",
        "Data engineering and integration",
        "Graph analytics and data science",
        "Information security and records management",
      ],
      governance: [
        "Lawful basis and purpose limitation for each data source",
        "Need-to-know access controls and complete audit trails",
        "Retention aligned with legal and evidential requirements",
        "Validation of analytical models before operational use",
      ],
      humanOversight:
        "Suggested links and summaries are leads for investigators to verify. Investigative and charging decisions remain with authorized officers.",
    },
    advisorPrompts: [
      "How would this connect to existing case management systems?",
      "What data is typically needed for an initial pilot?",
      "How do investigators stay in control of decisions?",
    ],
  },
  {
    slug: "digital-forensics-intelligence",
    number: 2,
    domain: "policing",
    name: "Digital Forensics Intelligence",
    valueStatement:
      "Transform fragmented digital evidence across multiple formats into connected intelligence and structured investigative narratives.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "evidence-timeline" },
    overview: {
      challenge:
        "Digital evidence arrives from phones, computers, cloud accounts, vehicles and media in many formats and large volumes. Correlating it across devices and cases within operational timeframes is increasingly difficult.",
      capability:
        "A forensic intelligence layer that normalizes extracted data from multiple tools and sources, correlates entities and events across devices, and helps examiners build structured, reviewable narratives.",
      value: [
        "Faster triage of large evidence volumes",
        "Correlation of communications, media and locations across devices",
        "Structured timelines that support case review",
        "Less duplicated examiner effort",
      ],
    },
    underTheHood: {
      dataSources: [
        "Mobile and computer forensic extraction reports",
        "Cloud account and application data, where lawfully obtained",
        "Images, video and audio files",
        "Vehicle, IoT and other device data",
        "Case metadata and chain-of-custody records",
      ],
      analyticalTechniques: [
        "Normalization of multi-format extraction outputs",
        "Cross-device entity and event correlation",
        "Timeline reconstruction",
        "Communication pattern analysis",
      ],
      aiCapabilities: [
        "Media classification and object detection",
        "Speech-to-text and translation of audio content",
        "Optical character recognition for images and documents",
        "Draft narratives built from verified findings, for examiner review",
      ],
      architecture: [
        "Secure evidence ingestion with integrity verification",
        "Normalized forensic data store",
        "GPU-accelerated analysis services",
        "Examiner workspace with chain-of-custody logging",
      ],
      integration: [
        "Existing forensic extraction and analysis tools",
        "Evidence management and case systems",
        "Investigation management platforms",
        "Secure storage and backup",
      ],
    },
    blueprint: {
      approach: [
        "Assess current forensic workflows, tools and backlogs",
        "Define priority evidence types and normalization standards",
        "Pilot correlation and triage on closed or test cases",
        "Scale within accreditation and quality assurance requirements",
      ],
      requiredCapabilities: [
        "Digital forensics examiners and quality leads",
        "Data engineering for forensic formats",
        "Machine learning for media and language",
        "High-performance compute and secure storage",
      ],
      governance: [
        "Evidential integrity and chain of custody preserved end to end",
        "Alignment with applicable forensic quality standards",
        "Strict access controls for sensitive material",
        "Documented validation of analytical methods",
      ],
      humanOversight:
        "Automated outputs support triage and correlation only. Findings used in proceedings are verified and reported by qualified examiners.",
    },
    advisorPrompts: [
      "How can evidence from different extraction tools be normalized?",
      "Where does AI help most in forensic triage?",
      "How is chain of custody preserved?",
    ],
  },
  {
    slug: "child-protection-exploitation-intelligence",
    number: 3,
    domain: "policing",
    name: "Child Protection & Exploitation Intelligence",
    valueStatement:
      "Support authorized investigators in analyzing digital evidence and identifying relevant indicators to assist child protection investigations, subject to strict safeguards and human review.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "protective-shield" },
    overview: {
      challenge:
        "Child exploitation investigations involve large volumes of highly sensitive material. Manual review is slow and places a heavy welfare burden on investigators, while delays can leave victims at risk.",
      capability:
        "A tightly controlled analysis capability that helps authorized investigators triage lawfully seized material, match it against authorized reference sources, and prioritize leads that may help identify and safeguard victims.",
      value: [
        "Faster prioritization of material most relevant to safeguarding",
        "Reduced investigator exposure to harmful content",
        "Better connection of related cases",
        "Support for victim identification efforts",
      ],
    },
    underTheHood: {
      dataSources: [
        "Lawfully seized material within authorized investigations",
        "Authorized reference hash sets from recognized national and international sources",
        "Case records and investigative referrals",
        "Formal referrals from hotlines and industry, where received",
      ],
      analyticalTechniques: [
        "Hash matching against authorized reference sets",
        "Near-duplicate and similarity detection",
        "Metadata and timeline analysis",
        "Case linkage analysis",
      ],
      aiCapabilities: [
        "Classification models that prioritize review, subject to strict validation",
        "Exposure-reduction review modes for investigator welfare",
        "Similarity analysis to support victim identification efforts",
        "Identification of relevant conversations in text and chat data",
      ],
      architecture: [
        "Isolated, access-controlled processing environment",
        "Secure evidence storage with integrity verification",
        "Restricted analysis services",
        "Audited reviewer workspace with welfare controls",
      ],
      integration: [
        "Digital forensics and evidence management platforms",
        "Authorized reference databases, through formal channels only",
        "Investigation management systems",
      ],
    },
    blueprint: {
      approach: [
        "Establish the legal, ethical and welfare framework first",
        "Assess existing tools, reference sources and review workflows",
        "Pilot within an accredited unit under strict supervision",
        "Expand only after independent validation and governance approval",
      ],
      requiredCapabilities: [
        "Specialist child protection investigators",
        "Appropriately vetted forensic and data specialists",
        "Legal, ethics and welfare oversight",
        "Secure infrastructure operations",
      ],
      governance: [
        "Use restricted to authorized investigators within lawful investigations",
        "Formal legal and ethics review before deployment",
        "Audit of every access and action",
        "Welfare support and exposure limits for staff",
      ],
      humanOversight:
        "No automated output is treated as a finding. Every classification and match is reviewed by a trained, authorized investigator, and all decisions remain with them.",
    },
    advisorPrompts: [
      "What safeguards should be in place before deployment?",
      "How can investigator welfare be protected?",
      "How is human review built into the workflow?",
    ],
  },
  {
    slug: "cyber-financial-crime-intelligence",
    number: 4,
    domain: "policing",
    name: "Cyber & Financial Crime Intelligence",
    valueStatement:
      "Connect incident reports, financial transactions, accounts, and entities to uncover suspicious relationships and support investigations.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "transaction-flow" },
    overview: {
      challenge:
        "Fraud, scams and cyber-enabled crime generate high volumes of reports involving accounts, transactions, devices and online identities. Connections are easy to miss when data sits with different teams and institutions.",
      capability:
        "An intelligence capability that connects incident reports, transactions, accounts, digital identifiers and entities to reveal suspicious networks and prioritize cases for investigation.",
      value: [
        "Linking of related reports into wider networks",
        "Earlier identification of recurring accounts and actors",
        "Prioritization of cases by potential harm",
        "Better-structured referrals between agencies and institutions",
      ],
    },
    underTheHood: {
      dataSources: [
        "Cybercrime and fraud incident reports",
        "Suspicious transaction reports, where lawfully shared",
        "Account and transaction data obtained through legal process",
        "Digital identifiers such as phone numbers, emails, domains and wallets",
        "Threat intelligence and open sources",
      ],
      analyticalTechniques: [
        "Entity resolution across reports and identifiers",
        "Network and flow-of-funds analysis",
        "Anomaly detection",
        "Case clustering and prioritization",
      ],
      aiCapabilities: [
        "Classification of reports by typology",
        "Graph-based detection of suspicious structures",
        "Extraction of identifiers from unstructured reports",
        "Network summaries for analyst review",
      ],
      architecture: [
        "Secure intake for reports and financial data",
        "Entity graph and analytical data store",
        "Detection and scoring services",
        "Analyst workspace with case export",
      ],
      integration: [
        "Fraud and cybercrime reporting portals",
        "Financial intelligence systems, where permitted",
        "Investigation management platforms",
        "Threat intelligence feeds",
      ],
    },
    blueprint: {
      approach: [
        "Define priority typologies and data-sharing arrangements",
        "Build the entity model and ingestion for core sources",
        "Pilot network analysis on a defined typology",
        "Extend to further typologies and partners",
      ],
      requiredCapabilities: [
        "Financial and cybercrime investigators",
        "Data engineering and graph analytics",
        "Legal and data-sharing expertise",
        "Security operations",
      ],
      governance: [
        "Clear legal basis for data sharing between institutions",
        "Proportionate access and purpose limitation",
        "Accuracy and bias testing of detection models",
        "Audit trails for all queries",
      ],
      humanOversight:
        "Scores and suggested links are investigative leads. Analysts and investigators validate them before any action is taken.",
    },
    advisorPrompts: [
      "Which data sources matter most for fraud network analysis?",
      "How can agencies and financial institutions share data lawfully?",
      "How are detection models kept accurate and fair?",
    ],
  },
  {
    slug: "narcotics-chemical-profiling",
    number: 5,
    domain: "policing",
    name: "Narcotics Chemical Profiling",
    valueStatement:
      "Analyze chemical spectra, identify similarities and components, and support assessment of potential common sources through forensic intelligence.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "spectra" },
    overview: {
      challenge:
        "Seized drug samples carry chemical signatures that can indicate common origins or production methods, but comparing spectra across many seizures is specialist and time-consuming work.",
      capability:
        "A forensic intelligence capability that analyzes chemical spectra, identifies components and similarities, and supports chemists in assessing whether seizures may share a common source.",
      value: [
        "Faster comparison of new samples with historical seizures",
        "Identification of potential links between seizures",
        "Intelligence on trends in substances and adulterants",
        "Better-informed investigative and strategic decisions",
      ],
    },
    underTheHood: {
      dataSources: [
        "Spectral data from laboratory instruments such as GC-MS, FTIR and Raman",
        "Seizure records with time and location",
        "Reference libraries of known substances",
        "Laboratory reports",
      ],
      analyticalTechniques: [
        "Spectral preprocessing and normalization",
        "Similarity scoring and clustering",
        "Component identification against reference libraries",
        "Temporal and geospatial linkage of seizures",
      ],
      aiCapabilities: [
        "Machine learning for spectral classification",
        "Unsupervised clustering to reveal profile groups",
        "Anomaly detection for emerging substances",
      ],
      architecture: [
        "Instrument data ingestion with integrity checks",
        "Spectral database and reference library",
        "Comparison and clustering services",
        "Chemist workspace with reporting",
      ],
      integration: [
        "Laboratory information management systems",
        "Seizure and case records",
        "Drug intelligence and investigation platforms",
      ],
    },
    blueprint: {
      approach: [
        "Assess instruments, data formats and current profiling methods",
        "Assemble and quality-check a historical spectral dataset",
        "Validate similarity methods with forensic chemists",
        "Operationalize within laboratory quality procedures",
      ],
      requiredCapabilities: [
        "Forensic chemists",
        "Chemometrics and data science",
        "Laboratory systems integration",
        "Quality assurance",
      ],
      governance: [
        "Method validation consistent with laboratory accreditation requirements",
        "Documented uncertainty for similarity assessments",
        "Controlled access to seizure intelligence",
      ],
      humanOversight:
        "Similarity results are indicative. Conclusions about common source are drawn and reported by qualified forensic chemists.",
    },
    advisorPrompts: [
      "Which instrument data can be used for profiling?",
      "How are similarity methods validated?",
      "How does profiling support strategic drug intelligence?",
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 02: Traffic & Police Operations
  // ---------------------------------------------------------------------
  {
    slug: "driver-risk-intelligence",
    number: 6,
    domain: "traffic",
    name: "Driver Risk Intelligence",
    valueStatement:
      "Identify patterns of risky driving behavior to support targeted interventions, road safety awareness, and proactive prevention.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "road-risk" },
    overview: {
      challenge:
        "Road safety interventions work best when focused on the behaviors and locations that carry the most risk, yet violation, collision and enforcement data are often analyzed separately.",
      capability:
        "An analytics capability that combines violation, collision and road network data to identify patterns of risky driving behavior and support targeted, preventive interventions.",
      value: [
        "Enforcement and awareness focused on the highest-risk behaviors",
        "Earlier identification of repeat high-risk patterns",
        "An evidence base for road safety campaigns",
        "Measurement of intervention effectiveness",
      ],
    },
    underTheHood: {
      dataSources: [
        "Traffic violation records",
        "Collision and casualty data",
        "Road network, speed limit and camera location data",
        "Licensing data, where lawfully used",
        "Weather and event data",
      ],
      analyticalTechniques: [
        "Risk scoring of behavior patterns",
        "Hotspot and time-pattern analysis",
        "Cohort and trend analysis",
        "Intervention impact evaluation",
      ],
      aiCapabilities: [
        "Predictive models of collision risk by road segment and time",
        "Clustering of behavior profiles",
        "Explainable risk factors for each model output",
      ],
      architecture: [
        "Integration of traffic data sources",
        "Analytical data platform",
        "Risk models and dashboards",
        "Planning interface for road safety teams",
      ],
      integration: [
        "Traffic violation and camera systems",
        "Collision reporting systems",
        "Licensing systems, where permitted",
        "GIS platforms",
      ],
    },
    blueprint: {
      approach: [
        "Define road safety objectives and target outcomes",
        "Integrate and quality-check historical data",
        "Develop and validate explainable risk models",
        "Pilot targeted interventions and measure their impact",
      ],
      requiredCapabilities: [
        "Road safety specialists",
        "Data engineering and data science",
        "GIS expertise",
        "Communications for awareness programs",
      ],
      governance: [
        "Proportionate use of personal data and clear purpose limitation",
        "Fairness testing of risk models",
        "Transparency of the factors used",
      ],
      humanOversight:
        "Risk outputs inform planning and prevention. Any action concerning an individual follows existing legal processes and officer judgment.",
    },
    advisorPrompts: [
      "Which data is needed to identify risky driving patterns?",
      "How can interventions be evaluated?",
      "How is personal data handled proportionately?",
    ],
  },
  {
    slug: "police-operational-readiness",
    number: 7,
    domain: "traffic",
    name: "Police Operational Readiness",
    valueStatement:
      "Assess the readiness of personnel, resources, and operational departments to support effective planning and deployment.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "readiness-dial" },
    overview: {
      challenge:
        "Leaders need a reliable, current picture of whether personnel, equipment, vehicles and units are ready to respond, but readiness information is often scattered and updated manually.",
      capability:
        "A readiness intelligence capability that consolidates personnel, training, equipment and resource data to assess readiness across departments and support planning and deployment decisions.",
      value: [
        "A consolidated, current view of readiness",
        "Early visibility of gaps in skills, equipment or staffing",
        "Better-informed deployment and planning decisions",
        "Consistent readiness measures across departments",
      ],
    },
    underTheHood: {
      dataSources: [
        "Personnel, rostering and attendance data",
        "Training and certification records",
        "Fleet and equipment status",
        "Incident demand and response data",
      ],
      analyticalTechniques: [
        "Readiness indicators and scoring frameworks",
        "Demand and capacity analysis",
        "Scenario and what-if analysis",
        "Trend and exception reporting",
      ],
      aiCapabilities: [
        "Forecasting of demand and resource availability",
        "Optimization of rosters and deployments",
        "Plain-language summaries for leadership briefings",
      ],
      architecture: [
        "Integration with HR, training and asset systems",
        "Readiness data model",
        "Analytics and forecasting services",
        "Leadership and planner dashboards",
      ],
      integration: [
        "HR and rostering systems",
        "Learning management systems",
        "Fleet and asset management",
        "Computer-aided dispatch data",
      ],
    },
    blueprint: {
      approach: [
        "Define readiness indicators with operational leaders",
        "Integrate core data sources",
        "Deliver an initial readiness view for selected departments",
        "Add forecasting and scenario capabilities",
      ],
      requiredCapabilities: [
        "Operational planning expertise",
        "Data integration",
        "Analytics and forecasting",
        "Change management",
      ],
      governance: [
        "Agreed definitions and ownership of readiness measures",
        "Appropriate handling of personnel data",
        "Ongoing data quality monitoring",
      ],
      humanOversight:
        "Readiness assessments inform commanders. Deployment and staffing decisions remain with accountable leaders.",
    },
    advisorPrompts: [
      "How are readiness indicators defined?",
      "Which systems typically feed a readiness view?",
      "How can forecasting support deployment planning?",
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 03: Borders & Immigration
  // ---------------------------------------------------------------------
  {
    slug: "ghost-company-detection",
    number: 8,
    domain: "borders",
    name: "Ghost Company Detection",
    valueStatement:
      "Identify suspicious company activity and potential misuse of employment and visa systems.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "ghost-grid" },
    overview: {
      challenge:
        "Companies that exist mainly on paper can be used to misuse employment and visa systems or obtain permits fraudulently. The indicators are spread across licensing, immigration, labor and financial records.",
      capability:
        "A detection capability that combines company, licensing, labor, immigration and activity data to identify companies whose patterns suggest little genuine activity or potential misuse of employment and visa systems.",
      value: [
        "Earlier identification of high-risk entities",
        "Prioritization of inspections and audits",
        "Protection of the integrity of visa and labor systems",
        "Shared intelligence across authorities",
      ],
    },
    underTheHood: {
      dataSources: [
        "Commercial registration and licensing records",
        "Visa and work permit data",
        "Labor and wage protection data, where available",
        "Address and activity indicators, where lawfully accessible",
        "Inspection and enforcement history",
      ],
      analyticalTechniques: [
        "Entity resolution of companies, owners and addresses",
        "Network analysis of ownership and sponsorship",
        "Anomaly detection in hiring and activity patterns",
        "Risk scoring with explainable indicators",
      ],
      aiCapabilities: [
        "Classification models trained on confirmed inspection outcomes",
        "Graph-based detection of related entity clusters",
        "Explanations of the indicators behind each score",
      ],
      architecture: [
        "Inter-agency data integration",
        "Entity graph and analytical store",
        "Risk scoring services",
        "Case and inspection interface",
      ],
      integration: [
        "Licensing and registry systems",
        "Immigration and labor systems",
        "Inspection management",
        "Investigation platforms",
      ],
    },
    blueprint: {
      approach: [
        "Agree data-sharing and legal arrangements between authorities",
        "Define risk indicators with inspection teams",
        "Pilot risk scoring against historical outcomes",
        "Operationalize with inspection feedback loops",
      ],
      requiredCapabilities: [
        "Immigration and labor inspection expertise",
        "Data engineering and entity resolution",
        "Data science",
        "Legal and inter-agency coordination",
      ],
      governance: [
        "Clear legal basis for combining datasets",
        "Explainable, reviewable risk indicators",
        "Regular accuracy and bias testing",
        "Due process for affected entities",
      ],
      humanOversight:
        "Risk scores prioritize inspections. Findings and enforcement decisions rely on inspection and review by authorized officers.",
    },
    advisorPrompts: [
      "Which indicators can suggest a ghost company?",
      "How can authorities share data for this purpose?",
      "How are risk scores explained to inspectors?",
    ],
  },
  {
    slug: "intelligent-passenger-pre-clearance",
    number: 9,
    domain: "borders",
    name: "Intelligent Passenger Pre-Clearance",
    valueStatement:
      "Support lawful intelligence-led passenger assessment and more efficient border processing with appropriate human oversight.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "gate-lanes" },
    overview: {
      challenge:
        "Border agencies must handle growing passenger volumes while assessing risk accurately and treating travelers fairly. Assessing passengers only on arrival limits the time available for informed decisions.",
      capability:
        "An intelligence-led pre-clearance capability that uses lawfully received advance passenger information to support assessment before arrival and smoother processing for low-risk travelers, with human oversight of all decisions.",
      value: [
        "More time for informed assessment before arrival",
        "Faster processing for the majority of travelers",
        "Attention focused where risk indicators warrant it",
        "Consistent, auditable assessment processes",
      ],
    },
    underTheHood: {
      dataSources: [
        "Advance passenger information and passenger name records, where lawfully received",
        "Visa and immigration records",
        "Alerts available through authorized channels",
        "Historical border outcomes",
      ],
      analyticalTechniques: [
        "Rules-based and targeting assessments",
        "Risk indicator analysis",
        "Identity resolution",
        "Outcome-based performance monitoring",
      ],
      aiCapabilities: [
        "Risk models with documented features and explanations",
        "Anomaly detection on travel patterns",
        "Monitoring of models for drift and bias",
      ],
      architecture: [
        "Secure ingestion of advance passenger data",
        "Assessment and targeting engine",
        "Officer review workspace",
        "Integration with border processing and smart gates",
      ],
      integration: [
        "Airline data gateways",
        "Immigration and visa systems",
        "Border control and smart gate systems",
        "Alerting services",
      ],
    },
    blueprint: {
      approach: [
        "Confirm the legal framework and data protection requirements",
        "Assess current targeting and processing workflows",
        "Pilot on defined routes with full officer review",
        "Scale with performance, fairness and outcome monitoring",
      ],
      requiredCapabilities: [
        "Border targeting and intelligence expertise",
        "Data protection and legal advisory",
        "Data engineering and data science",
        "Systems integration",
      ],
      governance: [
        "Strict adherence to the legal basis for passenger data",
        "No discriminatory criteria, with regular fairness testing",
        "Data retention limits",
        "Independent oversight and audit",
      ],
      humanOversight:
        "The capability supports officers. Decisions about any traveler are made by trained officers in line with law and policy.",
    },
    advisorPrompts: [
      "What legal considerations apply to advance passenger data?",
      "How is fairness monitored in passenger assessment?",
      "How does pre-clearance connect to smart gates?",
    ],
  },
  {
    slug: "passenger-flow-resource-optimization",
    number: 10,
    domain: "borders",
    name: "Passenger Flow & Resource Optimization",
    valueStatement:
      "Forecast passenger volumes and optimize staffing, smart gates, and operational resources.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "flow-streams" },
    overview: {
      challenge:
        "Passenger volumes vary by season, schedule and events. Without accurate forecasts, staffing and smart gate capacity can drift away from demand, causing queues or idle resources.",
      capability:
        "A forecasting and optimization capability that predicts passenger volumes and recommends staffing, smart gate and resource allocation to meet service targets.",
      value: [
        "Staffing aligned more closely to demand",
        "Shorter queues and a better passenger experience",
        "Better use of smart gates and counters",
        "Data-driven planning for peaks and events",
      ],
    },
    underTheHood: {
      dataSources: [
        "Flight schedules and airline forecasts",
        "Historical passenger and processing volumes",
        "Queue and processing time measurements",
        "Staff rosters and smart gate availability",
        "Event and seasonal calendars",
      ],
      analyticalTechniques: [
        "Time-series forecasting",
        "Queue modeling",
        "Capacity and scenario planning",
        "Optimization of staff allocation",
      ],
      aiCapabilities: [
        "Machine learning forecasts at hourly and daily granularity",
        "Optimization models for rostering",
        "In-day adjustment recommendations",
      ],
      architecture: [
        "Integration with airport and border operational data",
        "Forecasting and optimization services",
        "Planner and duty manager dashboards",
      ],
      integration: [
        "Airport operational databases",
        "Border processing and smart gate systems",
        "Rostering systems",
      ],
    },
    blueprint: {
      approach: [
        "Agree service targets and planning processes",
        "Integrate historical data and validate forecasts",
        "Run recommendations alongside current planning",
        "Embed in daily operations with feedback",
      ],
      requiredCapabilities: [
        "Operations planning",
        "Data science and optimization",
        "Systems integration",
        "Change management",
      ],
      governance: [
        "Data-sharing agreements with airport and airline partners",
        "Forecast accuracy monitoring",
        "Clear ownership of planning decisions",
      ],
      humanOversight:
        "Recommendations support duty managers, who keep authority over staffing and operational decisions.",
    },
    advisorPrompts: [
      "Which data improves passenger volume forecasts?",
      "How are staffing recommendations produced?",
      "How does this relate to an airport digital twin?",
    ],
  },
  {
    slug: "open-source-intelligence-immigration",
    number: 11,
    domain: "borders",
    name: "Open Source Intelligence for Immigration",
    valueStatement:
      "Analyze lawfully accessible open-source information to support authorized immigration assessments.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "search-rings" },
    overview: {
      challenge:
        "Publicly available information can be relevant to some immigration assessments, but collecting and reviewing it manually is inconsistent and time-consuming, and it raises important legal and privacy questions.",
      capability:
        "A governed OSINT capability that helps authorized officers collect, organize and analyze lawfully accessible open-source information for specific assessments, within a clear legal and ethical framework.",
      value: [
        "More consistent, documented open-source research",
        "Less manual effort for authorized officers",
        "Better-informed assessments in defined case types",
        "A clear record of what was collected and why",
      ],
    },
    underTheHood: {
      dataSources: [
        "Publicly accessible websites and publications",
        "Public company and registry information",
        "Public social media content, where legally permitted",
        "News and media sources",
      ],
      analyticalTechniques: [
        "Structured collection with recorded justification",
        "Entity resolution and verification",
        "Source reliability assessment",
        "Link and timeline analysis",
      ],
      aiCapabilities: [
        "Translation and summarization of public content",
        "Entity extraction",
        "Relevance ranking for officer review",
      ],
      architecture: [
        "Controlled collection environment",
        "Case-linked evidence store with provenance",
        "Analysis workspace with audit logging",
      ],
      integration: [
        "Immigration case management",
        "Investigation platforms",
        "Records management",
      ],
    },
    blueprint: {
      approach: [
        "Define permitted use cases and the legal framework",
        "Design collection standards and approval workflows",
        "Pilot with trained officers on defined case types",
        "Review outcomes, proportionality and compliance before scaling",
      ],
      requiredCapabilities: [
        "OSINT practitioners",
        "Legal, privacy and ethics advisory",
        "Secure collection infrastructure",
        "Training",
      ],
      governance: [
        "Necessity and proportionality assessed for each case",
        "Collection limited to lawfully accessible information",
        "Full provenance and audit trails",
        "Regular compliance review",
      ],
      humanOversight:
        "Officers decide what is relevant and how it is used. No automated output is treated as a conclusion about an individual.",
    },
    advisorPrompts: [
      "What makes OSINT use lawful and proportionate?",
      "How is provenance recorded?",
      "Where does AI assist officers in OSINT work?",
    ],
  },
  {
    slug: "airport-digital-twin",
    number: 12,
    domain: "borders",
    name: "Airport Digital Twin",
    valueStatement:
      "Simulate passenger movement, smart gate operations, and resource allocation to evaluate operational scenarios before implementation.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "twin-wireframe" },
    overview: {
      challenge:
        "Changes to layouts, procedures, smart gate deployment or staffing are costly to test in a live airport, and their effect on passenger flow is hard to predict.",
      capability:
        "A digital twin that simulates passenger movement, smart gate operations and resource allocation so that operational scenarios can be evaluated before they are implemented.",
      value: [
        "Evaluation of changes before committing resources",
        "Clearer understanding of bottlenecks and capacity",
        "Evidence for investment and design decisions",
        "Preparation for peak periods and events",
      ],
    },
    underTheHood: {
      dataSources: [
        "Terminal layouts and process maps",
        "Passenger flow and processing time data",
        "Flight schedules",
        "Smart gate and counter performance data",
        "Staffing models",
      ],
      analyticalTechniques: [
        "Discrete-event and agent-based simulation",
        "Scenario modeling",
        "Capacity analysis",
        "Calibration against observed operations",
      ],
      aiCapabilities: [
        "Machine learning forecasts as simulation inputs",
        "Optimization of scenario parameters",
        "Automated comparison of scenario outcomes",
      ],
      architecture: [
        "Data integration from airport and border systems",
        "Simulation engine with calibrated models",
        "Scenario management and visualization",
        "High-performance compute for large simulations",
      ],
      integration: [
        "Airport operational databases",
        "Passenger flow and queue measurement systems",
        "Border processing systems",
        "Planning tools",
      ],
    },
    blueprint: {
      approach: [
        "Define the decisions the twin should support",
        "Model priority areas and calibrate with observed data",
        "Validate with operational experts",
        "Use in planning cycles and extend coverage",
      ],
      requiredCapabilities: [
        "Airport and border operations expertise",
        "Simulation modeling",
        "Data integration",
        "Visualization",
      ],
      governance: [
        "Model validation and documented assumptions",
        "Data-sharing agreements",
        "Clear distinction between simulated and observed results",
      ],
      humanOversight:
        "Simulation results inform planners. Operational changes are decided by accountable airport and border leaders.",
    },
    advisorPrompts: [
      "What can a digital twin help evaluate?",
      "How is a simulation calibrated?",
      "What data does an airport digital twin need?",
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 04: Justice & Social Protection
  // ---------------------------------------------------------------------
  {
    slug: "judicial-case-duration-prediction",
    number: 13,
    domain: "justice",
    name: "Judicial Case Duration Prediction",
    valueStatement:
      "Estimate potential judicial case durations to improve workload planning and resource allocation.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "duration-bars" },
    overview: {
      challenge:
        "Courts and judicial bodies plan workloads and resources without reliable estimates of how long cases are likely to take, which makes scheduling and capacity planning difficult.",
      capability:
        "An analytics capability that estimates potential case durations from historical case characteristics to support workload planning and resource allocation, without any role in judicial outcomes.",
      value: [
        "Better workload and capacity planning",
        "Earlier visibility of potential backlogs",
        "Better allocation of judicial and administrative resources",
        "Data-driven planning conversations",
      ],
    },
    underTheHood: {
      dataSources: [
        "Historical case management data",
        "Case type, stage and procedural events",
        "Scheduling and hearing data",
        "Resource and capacity data",
      ],
      analyticalTechniques: [
        "Survival and duration analysis",
        "Workload forecasting",
        "Backlog and queue analysis",
      ],
      aiCapabilities: [
        "Machine learning models that estimate duration ranges",
        "Explanations of the drivers behind estimates",
        "Ongoing monitoring of model accuracy",
      ],
      architecture: [
        "Integration with case management systems",
        "Analytical data store",
        "Estimation services",
        "Planning dashboards",
      ],
      integration: [
        "Court case management systems",
        "Scheduling systems",
        "Resource planning tools",
      ],
    },
    blueprint: {
      approach: [
        "Define planning use cases with judicial administration",
        "Assess historical data quality",
        "Develop and validate estimation models",
        "Pilot within planning processes",
      ],
      requiredCapabilities: [
        "Judicial administration expertise",
        "Data science",
        "Data engineering",
        "Legal and ethics advisory",
      ],
      governance: [
        "Use limited to administration and planning",
        "No use in decisions on the merits of any case",
        "Transparent factors and regular accuracy review",
      ],
      humanOversight:
        "Estimates support administrative planning only. Judicial decisions remain entirely with the judiciary.",
    },
    advisorPrompts: [
      "How are duration estimates produced?",
      "How is this kept separate from judicial decisions?",
      "What historical data is needed?",
    ],
  },
  {
    slug: "child-wellbeing-intelligence",
    number: 14,
    domain: "justice",
    name: "Child Wellbeing Intelligence",
    valueStatement:
      "Identify early indicators of potential health, developmental, and social risks affecting child wellbeing, supporting qualified professional assessment.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "wellbeing-curve" },
    overview: {
      challenge:
        "Early signs that a child may need support are often spread across health, education and social services, and are only seen together once concerns have already escalated.",
      capability:
        "A carefully governed capability that brings together relevant indicators across services to highlight early signs of potential health, developmental and social risks, so that qualified professionals can assess needs and offer support sooner.",
      value: [
        "Earlier, coordinated support for children and families",
        "Better-informed professional assessments",
        "More effective allocation of services",
        "Insight for prevention policy",
      ],
    },
    underTheHood: {
      dataSources: [
        "Health and developmental indicators, where legally shared",
        "Education attendance and engagement data",
        "Social services records",
        "Referrals from authorized professionals",
      ],
      analyticalTechniques: [
        "Indicator frameworks co-designed with practitioners",
        "Cohort and trend analysis",
        "Risk stratification with explanations",
      ],
      aiCapabilities: [
        "Models that highlight cases for professional review",
        "Explanation of contributing indicators",
        "Fairness and bias monitoring",
      ],
      architecture: [
        "Privacy-preserving integration across services",
        "Governed analytical environment",
        "Practitioner interface with role-based access",
      ],
      integration: [
        "Health, education and social services systems",
        "Child services case management",
        "Referral systems",
      ],
    },
    blueprint: {
      approach: [
        "Establish the legal, ethical and consent framework with stakeholders",
        "Co-design indicators with practitioners",
        "Pilot in a limited area with close evaluation",
        "Scale only with demonstrated benefit and safeguards",
      ],
      requiredCapabilities: [
        "Child protection and social work expertise",
        "Health and education partners",
        "Data protection and ethics oversight",
        "Data science and engineering",
      ],
      governance: [
        "Strict legal basis and data minimization",
        "Independent ethics oversight",
        "Regular fairness audits",
        "Public transparency on how data is used",
      ],
      humanOversight:
        "Indicators prompt review by qualified professionals. They do not determine outcomes for any child or family.",
    },
    advisorPrompts: [
      "How can services share data responsibly for child wellbeing?",
      "What role do practitioners play in design?",
      "How is fairness monitored?",
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 05: Government Integrity & Intelligence
  // ---------------------------------------------------------------------
  {
    slug: "procurement-integrity-intelligence",
    number: 15,
    domain: "integrity",
    name: "Procurement Integrity Intelligence",
    valueStatement:
      "Analyze relationships and transactions involving suppliers, vendors, and employees to identify potential fraud, waste, conflicts of interest, and policy violations.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "relationship-triangle" },
    overview: {
      challenge:
        "Fraud, waste, conflicts of interest and policy violations in procurement are often hidden in relationships between suppliers, vendors and employees that span several systems.",
      capability:
        "An integrity analytics capability that analyzes relationships and transactions between suppliers, vendors and employees to surface potential fraud, waste, conflicts of interest and policy violations for audit and integrity teams.",
      value: [
        "Earlier detection of integrity risks",
        "Prioritization of audits and reviews",
        "Protection of public funds",
        "Stronger deterrence and compliance",
      ],
    },
    underTheHood: {
      dataSources: [
        "Procurement and tender records",
        "Vendor master data and payments",
        "Contract data",
        "Employee and organizational data, where permitted",
        "Company registry information",
      ],
      analyticalTechniques: [
        "Entity resolution between vendors and employees",
        "Network analysis of ownership and relationships",
        "Red-flag indicators and rules",
        "Anomaly detection in bids and payments",
      ],
      aiCapabilities: [
        "Risk scoring with explainable indicators",
        "Text analysis of tenders and contracts",
        "Detection of unusual bidding patterns",
      ],
      architecture: [
        "Integration with ERP and procurement systems",
        "Entity graph and analytics store",
        "Risk scoring services",
        "Case management for integrity reviews",
      ],
      integration: [
        "ERP and procurement platforms",
        "Company registries",
        "Audit and case management",
        "HR systems",
      ],
    },
    blueprint: {
      approach: [
        "Agree priority risks with audit and integrity leaders",
        "Integrate procurement and vendor data",
        "Pilot red-flag analysis on historical data",
        "Embed in audit planning with feedback",
      ],
      requiredCapabilities: [
        "Audit and integrity expertise",
        "Procurement process knowledge",
        "Data analytics",
        "Legal and HR advisory",
      ],
      governance: [
        "Proportionate access to employee data",
        "Due process for anyone flagged",
        "Documented, reviewable indicators",
      ],
      humanOversight:
        "Flags are indicators for review. Conclusions and any action follow audit procedures and decisions by authorized personnel.",
    },
    advisorPrompts: [
      "Which red flags are common in procurement?",
      "How are conflicts of interest detected?",
      "How is due process protected?",
    ],
  },
  {
    slug: "ai-knowledge-policy-advisor",
    number: 16,
    domain: "integrity",
    name: "AI Knowledge & Policy Advisor",
    valueStatement:
      "Enable employees to access approved organizational policies, regulations, procedures, and operational knowledge through natural-language interactions.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "knowledge-pages" },
    overview: {
      challenge:
        "Employees spend significant time searching for policies, regulations and procedures across documents and portals, and may act on outdated or inconsistent interpretations.",
      capability:
        "A secure assistant that lets employees ask questions in natural language and receive answers grounded in approved policies, regulations, procedures and operational knowledge, with references to the source.",
      value: [
        "Faster access to approved guidance",
        "More consistent application of policy",
        "Less load on policy and support teams",
        "Easier onboarding of new staff",
      ],
    },
    underTheHood: {
      dataSources: [
        "Approved policies and procedures",
        "Regulations and circulars",
        "Operational manuals and guidance",
        "Frequently asked questions",
      ],
      analyticalTechniques: [
        "Document ingestion with version control",
        "Retrieval-augmented generation",
        "Permission-aware search",
        "Answer quality evaluation",
      ],
      aiCapabilities: [
        "Language models grounded in approved content",
        "Citations to source documents",
        "Question answering in Arabic and English",
        "Declining questions outside the approved scope",
      ],
      architecture: [
        "Content ingestion and approval pipeline",
        "Search and retrieval index",
        "Language model service in a secure environment",
        "Employee interface with access controls and logging",
      ],
      integration: [
        "Document and records management systems",
        "Intranet and collaboration platforms",
        "Identity and access management",
      ],
    },
    blueprint: {
      approach: [
        "Select priority knowledge domains and owners",
        "Establish content approval and update workflows",
        "Pilot with a defined user group and evaluate answer quality",
        "Scale across domains with ongoing evaluation",
      ],
      requiredCapabilities: [
        "Policy and knowledge owners",
        "AI engineering",
        "Information security",
        "Change management and training",
      ],
      governance: [
        "Only approved content is used",
        "Access respects document permissions",
        "Regular evaluation of answer accuracy",
        "Clear guidance that answers do not replace formal advice",
      ],
      humanOversight:
        "Answers cite approved sources so employees can verify them. Formal interpretations and decisions remain with responsible owners.",
    },
    advisorPrompts: [
      "How is the assistant kept to approved content?",
      "How are document permissions respected?",
      "How is answer quality evaluated?",
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 06: Crisis & Emergency Management
  // ---------------------------------------------------------------------
  {
    slug: "disaster-crisis-intelligence",
    number: 17,
    domain: "crisis",
    name: "Disaster & Crisis Intelligence",
    valueStatement:
      "Forecast emerging threats, including floods, assess potential operational impacts, and support proactive emergency response planning.",
    status: "draft",
    basis: "proposed",
    visual: { motif: "flood-contours" },
    overview: {
      challenge:
        "Floods, storms and other emergencies can develop quickly. Responders need early warning of emerging threats and an understanding of potential impacts on people, infrastructure and operations.",
      capability:
        "A crisis intelligence capability that combines forecasts, sensor data and operational information to anticipate emerging threats such as floods, assess potential operational impacts and support proactive response planning.",
      value: [
        "Earlier warning and more time to prepare",
        "Clearer understanding of potential impacts",
        "Coordinated pre-positioning of resources",
        "Better situational awareness during events",
      ],
    },
    underTheHood: {
      dataSources: [
        "Meteorological forecasts and observations",
        "Hydrological and sensor data",
        "Satellite and geospatial data",
        "Infrastructure and population data",
        "Emergency incident and resource data",
      ],
      analyticalTechniques: [
        "Hazard and impact modeling",
        "Geospatial analysis",
        "Scenario planning",
        "Resource allocation analysis",
      ],
      aiCapabilities: [
        "Machine learning flood and hazard forecasting",
        "Impact prediction for infrastructure and services",
        "Satellite image analysis",
        "Briefing summaries for decision makers",
      ],
      architecture: [
        "Integration of external and internal data feeds",
        "Geospatial data platform",
        "Forecasting and impact services",
        "Common operating picture for responders",
      ],
      integration: [
        "Meteorological and hydrological services",
        "Emergency management systems",
        "GIS platforms",
        "Communication and alerting systems",
      ],
    },
    blueprint: {
      approach: [
        "Define priority hazards and decisions with emergency managers",
        "Integrate forecast, sensor and geospatial data",
        "Validate models against past events",
        "Exercise the capability before operational use",
      ],
      requiredCapabilities: [
        "Emergency management expertise",
        "Hydrology and meteorology partners",
        "Geospatial analysis and data science",
        "Systems integration",
      ],
      governance: [
        "Clear communication of forecast uncertainty",
        "Defined roles in warning and response decisions",
        "Resilience and continuity of the platform itself",
      ],
      humanOversight:
        "Forecasts and impact assessments support emergency managers, who decide on warnings and response actions.",
    },
    advisorPrompts: [
      "Which data sources support flood forecasting?",
      "How is forecast uncertainty communicated?",
      "How can the capability be exercised before an event?",
    ],
  },
];

export const solutionBySlug = (slug: string): Solution | undefined =>
  solutions.find((s) => s.slug === slug);

export const solutionsByDomain = (domain: DomainId): Solution[] =>
  solutions.filter((s) => s.domain === domain);

export const solutionCode = (s: Pick<Solution, "number">): string =>
  `S${String(s.number).padStart(2, "0")}`;
