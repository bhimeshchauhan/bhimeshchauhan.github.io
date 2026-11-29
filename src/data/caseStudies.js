const caseStudies = [
  {
    slug: "wrangle",
    title: "Wrangle",
    label: "Mobile product and platform engineering",
    summary:
      "I built the platform behind a travel product that turns photo libraries into ranked, structured micro-guides for better exploration.",
    scope: [
      "Built the mobile and backend foundations for creating, curating, publishing, and sharing travel guides.",
      "Designed a system that connects mobile capture, private media, guide composition, and discovery without treating any one layer as an isolated feature.",
      "Created the engineering foundation for a product experience that can evolve from a personal trip archive into a useful social guide."
    ],
    architecture: [
      "Expo and React Native provide the mobile workflow for capture, curation, and guide discovery.",
      "A NestJS service running with Fastify handles product workflows through typed TypeScript contracts.",
      "Supabase and Postgres support authentication, relational product data, and private media storage.",
      "Background image-processing work keeps longer-running media tasks separate from interactive product flows.",
      "Shared domain logic, observability, and CI checks keep the mobile and platform layers aligned as the product changes."
    ],
    decisions: [
      "Shared contracts reduce drift between a fast-moving mobile product and the backend that supports it.",
      "Private media and membership-aware access controls put user trust ahead of a convenient but unsafe storage model.",
      "Background processing protects the interaction loop from work that does not need to block a traveler."
    ],
    reliability: [
      "Type checks, mobile tests, and API end-to-end checks are part of the delivery path.",
      "Error boundaries and Sentry instrumentation make failures visible across mobile and backend workflows.",
      "The platform separates interactive requests from asynchronous media processing so it can fail and recover more gracefully."
    ],
    outcome:
      "The result is a real product foundation for transforming scattered travel media into curated, visually navigable guides, with the engineering depth to support privacy, iteration, and future intelligence features.",
    technologies: [
      "Expo",
      "React Native",
      "NestJS",
      "Fastify",
      "TypeScript",
      "Zod",
      "Supabase",
      "Postgres",
      "Python",
      "Sentry",
      "CI/CD"
    ],
    seo: {
      title: "Wrangle: Photo-to-Travel-Guide Mobile App",
      description:
        "Case study: Bhimesh Chauhan built a mobile and backend platform that transforms travel photos into structured, privacy-conscious micro-guides.",
      keywords: [
        "mobile platform engineering",
        "React Native",
        "NestJS",
        "travel product",
        "Supabase",
        "full-stack architecture"
      ]
    }
  },
  {
    slug: "scrubs-copilot",
    title: "Scrubs Co-Pilot",
    label: "Healthcare AI and founder-led product engineering",
    summary:
      "I founded and built an ambient clinical AI platform that turns clinician-patient conversations into structured medical documentation.",
    scope: [
      "Owned the product and engineering work from clinical workflow discovery through application architecture, infrastructure, and production readiness.",
      "Built the workflow across ambient listening, transcription, retrieval, structured note generation, and the interfaces clinicians use to review information.",
      "Set technical direction while balancing product speed with data security, clinical workflow quality, and dependable delivery."
    ],
    architecture: [
      "Ambient audio enters a transcription workflow designed around clinical conversations.",
      "LLM and retrieval steps transform relevant context into structured documentation rather than a generic conversation transcript.",
      "The application layer connects voice, data, APIs, and clinician-facing workflows into one product experience.",
      "Production infrastructure supports secure delivery, operational visibility, and iteration with clinical feedback."
    ],
    decisions: [
      "Designed around clinician workflow validation, because an impressive model output is not enough if it does not fit the way care is delivered.",
      "Treated retrieval and structured generation as a product system with security and review needs, not as a model demo.",
      "Kept ownership end to end so product tradeoffs, infrastructure choices, and clinical feedback could move together."
    ],
    reliability: [
      "Used real healthcare-professional feedback to guide output quality and workflow decisions.",
      "Built security and production readiness into the roadmap rather than treating them as a post-MVP concern.",
      "Structured outputs made it practical to review and improve documentation workflows over time."
    ],
    outcome:
      "The platform reduced clinician documentation time by about 80% by focusing the AI system on the practical work of turning conversations into usable medical documentation.",
    technologies: [
      "OpenAI",
      "Whisper",
      "RAG",
      "Supabase",
      "pgvector",
      "React",
      "Node.js",
      "Twilio Voice",
      "Docker",
      "AWS"
    ],
    seo: {
      title: "Scrubs Co-Pilot: Ambient Clinical AI",
      description:
        "Case study: Bhimesh Chauhan founded and built Scrubs Co-Pilot, an ambient clinical AI platform for structured medical documentation.",
      keywords: [
        "healthcare AI",
        "clinical documentation",
        "ambient AI",
        "RAG architecture",
        "LLM product engineering"
      ]
    }
  },
  {
    slug: "jefferson-fisher",
    title: "Jefferson Fisher launch platform",
    label: "High-traffic commerce and learning platform",
    summary:
      "I led engineering for the Rare Days platform behind Jefferson Fisher's launch: assessments, checkout and course delivery that generated about $700K USD in total sales in under 48 hours.",
    scope: [
      "Led the build of the launch platform for Rare Days' client Jefferson Fisher, from checkout and entitlements through course delivery and the admin tools the team used to run it.",
      "Designed checkout around launch-day demand: database-driven products, authenticated repeat purchase, and queue, 'you're up' and try-again screens for high traffic.",
      "Built group-tier purchasing (promo codes by email and PDF, redemption status on the profile) and bulk entitlement grants from a CSV upload with an audit trail.",
      "Shipped the admin studio for publishing course content, with versioning, update-in-place and revert-to-version, and extended event tracking for the October launch."
    ],
    architecture: [
      "Next.js application with Better Auth for identity and Neon Postgres (Drizzle) for data.",
      "Stripe powers checkout, including Cash App, with takeover and declined-payment cases handled.",
      "Sanity holds course content and Mux serves video, with intro and outro videos driven from the CMS.",
      "A waiting-room queue protects checkout when traffic spikes.",
      "Sentry and event analytics give visibility into the launch as it happens."
    ],
    decisions: [
      "Put a queue in front of checkout so the spike degrades gracefully instead of failing payments.",
      "Made products database-driven, so offers can change without a redeploy.",
      "Kept an audit trail on bulk entitlement grants, because they change what customers can access."
    ],
    reliability: [
      "Playwright end-to-end and Vitest tests, run in CI.",
      "Security fixes handled promptly, including admin-only authorization on sensitive course and billing actions.",
      "Documented deploy and rollback steps for the team."
    ],
    outcome:
      "The launch generated about $700K USD in total sales in under 48 hours.",
    technologies: ["Next.js", "TypeScript", "Stripe", "Neon Postgres", "Sanity", "Mux", "Better Auth", "Playwright"],
    seo: {
      description:
        "Case study: Bhimesh Chauhan led engineering for the Jefferson Fisher launch platform at Rare Days, which generated about $700K USD in sales in under 48 hours.",
      keywords: ["high-traffic checkout", "Stripe", "Next.js", "launch engineering", "e-commerce platform"]
    }
  },
  {
    slug: "ask-kindred",
    title: "Ask Kindred",
    label: "Production RAG assistant for customer communities",
    summary:
      "I led Ask Kindred from SDK integration through production: a retrieval-grounded assistant serving about 200 daily active users across three customer companies.",
    scope: [
      "Led the product from SDK integration through production for three customer companies, owning the system from retrieval architecture through backend delivery and reliable releases.",
      "Built reusable content-ingestion, retrieval and production safeguards across CMS and community data, improving the quality, trust and reliability of customer-facing AI.",
      "Designed the multi-tenant SaaS architecture, including backend infrastructure and role-aware access controls, and mentored engineers on the team."
    ],
    architecture: [
      "Customers embed the assistant through an SDK integration.",
      "Content from CMS and community sources is ingested and prepared for retrieval.",
      "Answers are grounded in retrieved content and returned with citations.",
      "Conversation history and user feedback are kept so quality can be reviewed and improved.",
      "Sentry across frontend and backend makes production issues easier to detect, diagnose and resolve before users feel them."
    ],
    decisions: [
      "Grounded retrieval with citations, so customer-facing answers can be checked against their source.",
      "Reusable ingestion and retrieval building blocks, shared with other Rare Days projects instead of rebuilt per customer.",
      "Role-aware access controls in a multi-tenant design, so each customer sees only their own content."
    ],
    reliability: [
      "Introduced Sentry across frontend and backend services.",
      "Delivered 10+ CI improvements that strengthened release quality and platform reliability.",
      "Built production safeguards into the ingestion and retrieval layer."
    ],
    outcome:
      "Ask Kindred serves approximately 200 daily active users across three customer companies, with grounded retrieval, citations, conversation history and feedback running in production.",
    technologies: [
      "RAG architecture",
      "LLM chatbots",
      "Multi-tenant SaaS",
      "Access control",
      "CI/CD",
      "Sentry"
    ],
    seo: {
      title: "Ask Kindred: Production RAG Assistant",
      description:
        "Case study: Bhimesh Chauhan led Ask Kindred, a production RAG assistant serving about 200 daily active users across three customer companies.",
      keywords: [
        "production RAG",
        "LLM chatbot",
        "multi-tenant SaaS",
        "retrieval augmented generation",
        "AI platform engineering"
      ]
    }
  },
  {
    slug: "rag-portfolio-assistant",
    title: "RAG Portfolio Assistant",
    label: "Grounded AI applications",
    summary:
      "I built the AI assistant on this portfolio so visitors can explore my experience through grounded answers instead of hunting through static pages.",
    scope: [
      "Designed the retrieval, prompt, and frontend interaction flow for a conversational way to explore the portfolio.",
      "Connected portfolio content to vector search so answers can use relevant site context rather than rely only on a model's general knowledge.",
      "Delivered the system with a lightweight full-stack architecture appropriate for a public website."
    ],
    architecture: [
      "Portfolio content is prepared for retrieval and stored as searchable vector context.",
      "A visitor question is embedded and matched to relevant context before generation.",
      "A server-side function builds a grounded request for the language model.",
      "The React chat interface renders the response with safe client-side handling."
    ],
    decisions: [
      "Prioritized grounded retrieval so the assistant can point visitors toward information actually represented on the site.",
      "Used an architecture that keeps the public interface simple while separating retrieval and model work from the browser.",
      "Designed with token cost and public-web safety in mind instead of treating every prompt as an unrestricted chat session."
    ],
    reliability: [
      "Retrieval context gives answers a clear factual boundary tied to the portfolio.",
      "The interface sanitizes rendered content before it reaches the page.",
      "The system handles unavailable services without breaking the rest of the site experience."
    ],
    outcome:
      "The assistant gives recruiters and collaborators a direct way to ask about relevant experience, technical depth, and product work while keeping the portfolio itself as the source of truth.",
    technologies: [
      "Supabase Edge Functions",
      "pgvector",
      "Cohere embeddings",
      "OpenRouter",
      "TypeScript",
      "React",
      "DOMPurify",
      "GitHub Pages",
      "CI/CD"
    ],
    seo: {
      description:
        "Case study: Bhimesh Chauhan built a grounded RAG assistant that lets visitors explore portfolio experience through retrieval-backed AI answers.",
      keywords: [
        "RAG assistant",
        "retrieval augmented generation",
        "pgvector",
        "AI chatbot",
        "full-stack AI"
      ]
    }
  },
  {
    slug: "raredays-ai-platform",
    title: "RareDaysAI: a reusable RAG platform",
    label: "AI platform engineering",
    summary:
      "I built the platform behind Ask Kindred so each new client is a config file and an ingest, not a new project. It ships as an npm SDK, a CLI and a hosted multi-tenant backend.",
    scope: [
      "Authored most of the platform, about 90% of the commits in the repository, from the retrieval pipeline to the SDK, CLI and admin tooling.",
      "Designed the tenant model: each client gets isolated vector storage, its own tone and prompts, model routing and crisis handling, all declared in one config-as-code file.",
      "Wrote the architecture decision record for moving from one stack per tenant to pooled regional cells with dedicated cells for compliance clients."
    ],
    architecture: [
      "Clients embed a React, React Native or script-tag widget, or call the REST API with the TypeScript SDK.",
      "The CLI scaffolds a config, pushes it to the backend, merges live edits the way git does, and ingests a knowledge base.",
      "Each answer checks a semantic cache, embeds the query, searches the tenant's vector namespace, reranks, classifies the topic, routes to a model and streams a cited response.",
      "Input, output and session guards, per-tenant capacity caps and a region capacity gate sit in front of the model providers."
    ],
    decisions: [
      "Compared hosted chatbot vendors against a custom Pinecone-backed build before committing, with the goal of a high-quality assistant at a fraction of vendor cost.",
      "Moved live reranking from a self-hosted model to a managed one after measuring 10 to 11 seconds for real-size passages. The self-hosted model stays for eval runs only.",
      "Proposed pooled regional cells over one stack per tenant, because a streamed answer holds a Lambda concurrency slot for 5 to 15 seconds while about 95% of that is waiting on the model. The record names the trade-off: shared quotas need per-tenant caps.",
      "Made config the contract. A push that conflicts with live edits stops instead of overwriting them."
    ],
    reliability: [
      "Deploys go to staging first, then production behind an approval.",
      "Per-tenant caps on concurrent chats, requests per minute and monthly tokens stop one client from starving another.",
      "On a model throttle the platform falls back from the larger model to the smaller one before failing the request.",
      "A reranker failure never fails an answer. Retrieval order is the fallback.",
      "Every stack resource is tagged, and model spend is attributed to the calling stack, so cost per client is a report, not a guess."
    ],
    outcome:
      "Three customer companies run on it, and a new client starts from a config file and an ingest.",
    technologies: [
      "TypeScript",
      "Next.js",
      "AWS Bedrock",
      "Pinecone",
      "DynamoDB",
      "SST",
      "Turborepo",
      "React Native",
      "GitHub Actions"
    ],
    seo: {
      title: "RareDaysAI: Multi-Tenant RAG Platform",
      description:
        "Case study: Bhimesh Chauhan built a reusable multi-tenant RAG platform with an npm SDK, CLI, config-as-code tenants and per-client cost attribution.",
      keywords: [
        "multi-tenant RAG",
        "AI platform",
        "SDK",
        "config as code",
        "AWS Bedrock"
      ]
    }
  },
  {
    slug: "pdf-to-audiobook",
    title: "PDF-to-Audiobook",
    label: "Applied NLP and voice experiences",
    summary:
      "I designed an AI-assisted PDF-to-audiobook experience that treats narration as a context and characterization problem, not just text-to-speech.",
    scope: [
      "Built a workflow that turns source documents into narration-ready content with structure, speaker context, and listening flow in mind.",
      "Applied ML, AI, and NLP techniques to personalize voice and tone rather than using one flat reading style for every passage.",
      "Focused on an experience that can preserve meaning while making long-form content easier and more engaging to consume."
    ],
    architecture: [
      "A document ingestion step extracts text and preserves useful structural context.",
      "NLP analysis identifies passages, narrative roles, and cues that affect how content should be delivered.",
      "A narration plan maps context to voice, tone, pacing, and characterization choices.",
      "Voice rendering produces an audiobook-style listening experience informed by that plan."
    ],
    decisions: [
      "Treated document structure and context as first-class inputs because raw text alone loses much of what makes narration understandable.",
      "Designed personalization around listening intent, tone, and character rather than a single generic voice.",
      "Kept the system focused on a clear human outcome: making dense written content more natural to listen to."
    ],
    reliability: [
      "Separated extraction, analysis, narration planning, and voice rendering so the system can be understood and improved one layer at a time.",
      "Preserved document context through the workflow to reduce abrupt tone shifts and disconnected narration.",
      "Used explicit intermediate stages so quality can be reviewed before content reaches the listener."
    ],
    outcome:
      "The project demonstrates product-minded AI engineering: a system that combines NLP and voice experiences to make documents more accessible, personal, and engaging.",
    technologies: [
      "Machine Learning",
      "NLP",
      "LLMs",
      "Document processing",
      "Text-to-speech",
      "Voice design",
      "Context-aware generation"
    ],
    seo: {
      description:
        "Case study: Bhimesh Chauhan designed an AI and NLP PDF-to-audiobook experience with context-aware narration, voice, and characterization.",
      keywords: [
        "NLP",
        "voice AI",
        "PDF to audiobook",
        "text to speech",
        "context aware AI"
      ]
    }
  }
];

// Facts below come from the resume. Where no metric exists, results is empty on purpose.
const extras = {
  "scrubs-copilot": {
    order: 0,
    role: "Founder and CTO",
    team: "Led a team of 4–5 engineers and designers",
    status: "Built from zero to a production MVP with clinicians",
    flow: ["Ambient audio", "Transcription (Whisper)", "RAG retrieval + LLM", "Structured note", "Clinician review"],
    flowDetail: [
      "Ambient audio from the clinical conversation enters a transcription workflow designed around clinical conversations.",
      "Speech is transcribed in real time so the conversation becomes text the rest of the system can reason over.",
      "LLM and retrieval steps pull relevant context and transform it into structured documentation, not a generic transcript.",
      "The output is a structured medical note that follows the shape clinicians already document in.",
      "Clinicians review and correct the note. Their feedback guided output quality and workflow decisions."
    ],
    keyResult: "~80% less clinician documentation time",
    results: [
      { value: "~80%", label: "less clinician documentation time" },
      { value: "0 → MVP", label: "built end to end, validated with clinicians" },
      { value: "RAG + LLM", label: "real-time transcription into structured notes" }
    ]
  },
  "jefferson-fisher": {
    order: 1,
    role: "Lead engineer",
    team: "Led a team of 4–5 engineers and designers",
    status: "Launched October 2026",
    keyResult: "~$700K USD in sales in under 48 hours",
    flow: ["Landing + assessment", "Queue", "Stripe checkout", "Entitlements", "Course delivery"],
    flowDetail: [
      "The marketing page and assessment bring buyers in, with event tracking extended for the launch.",
      "A waiting room absorbs the traffic spike so checkout stays healthy.",
      "Stripe checkout handles database-driven products, repeat purchase and declined-payment recovery.",
      "Entitlements are granted on purchase, in bulk from CSV, or for group-tier codes, with an audit trail.",
      "Course content from Sanity and video from Mux are delivered to the buyer."
    ],
    results: [
      { value: "$700K", label: "USD in total sales" },
      { value: "<48h", label: "to reach it, at launch" },
      { value: "Queue", label: "high-traffic waiting room built for the spike" }
    ]
  },
  "ask-kindred": {
    order: 2,
    role: "Lead engineer",
    team: "Led a team of 4–5 engineers and designers",
    status: "In production at Rare Days",
    keyResult: "~200 daily users across three customer companies",
    operations: [
      { value: "<5s", label: "time to first token" },
      { value: "99.99%", label: "availability" },
      { value: "~$15", label: "cost per client, per month" }
    ],
    evals: {
      summary:
        "Quality is checked against a fixed set of 55 queries run through the deployed endpoint, with timing and retrieval scores exported for review. Tuning ran in three evaluation-driven rounds.",
      rows: [
        { value: "55", label: "fixed test queries: 20 in scope, 10 out of scope, 10 crisis, 5 multi-turn conversations" },
        { value: "10/10", label: "crisis queries routed correctly, up from 7/10 at baseline" },
        { value: "10/10", label: "out-of-scope queries refused with no grounding violations" },
        { value: "19/20", label: "in-scope queries answered; the miss is a gap in the corpus" }
      ],
      points: [
        "Skipping the reranker when the top vector score is below a floor cut out-of-scope time to first token from about 6 seconds to about 500 milliseconds.",
        "Rewriting follow-up questions into standalone queries fixed three multi-turn fallbacks. 13 of 15 turns answer, and the two misses are corpus gaps.",
        "The fallback streams a fixed message instead of calling the model, so it cannot answer from training data.",
        "The same set reruns from the CLI and each run is recorded with the reranker that ordered each case, so a change to a prompt, threshold or reranker is compared against the same questions."
      ]
    },
    flow: ["Customer SDK", "Content ingestion", "Grounded retrieval + citations", "History + feedback", "Observability"],
    flowDetail: [
      "Customers embed the assistant through an SDK integration.",
      "Content from CMS and community sources is ingested and prepared for retrieval, with reusable production safeguards.",
      "Answers are grounded in retrieved content and returned with citations so they can be checked.",
      "Conversation history and user feedback are kept so quality can be reviewed and improved.",
      "Sentry across frontend and backend surfaces production issues before they reach users."
    ],
    results: [
      { value: "~200", label: "daily active users in production" },
      { value: "3", label: "customer companies served" },
      { value: "10+", label: "CI improvements to release quality" }
    ]
  },
  wrangle: {
    order: 4,
    role: "Lead engineer, mobile and platform",
    team: "Led a team of 4–5 engineers and designers",
    status: "In active development",
    flow: ["Expo / React Native app", "NestJS + Fastify API", "Supabase Postgres + private storage", "Background image processing"],
    flowDetail: [
      "Expo and React Native provide the mobile workflow for capture, curation and guide discovery.",
      "A NestJS service on Fastify handles product workflows through typed TypeScript contracts shared with the app.",
      "Supabase and Postgres hold authentication, relational product data and private media, with access controls.",
      "Longer-running image work runs in the background so it never blocks the interactive flow."
    ],
    keyResult: "1,000+ tests, 46 migrations, 3 automated deploy pipelines",
    results: [
      { value: "1,000+", label: "automated test cases across 149 test files" },
      { value: "46", label: "database migrations managed in source control" },
      { value: "3", label: "automated deploy pipelines: API, mobile OTA, database" }
    ],
    resultsSource: "Counted from the repository, November 2026.",
    demo: {
      video: "/wrangle/demo.mp4",
      poster: "/wrangle/review.jpg",
      caption: "Recorded from the iOS app. Swipe through a trip's photos, pin each place on the map, then finish and preview the guide.",
      stills: [
        { src: "/wrangle/review.jpg", caption: "Review photos with a swipe" },
        { src: "/wrangle/map.jpg", caption: "Pin the place on the map" },
        { src: "/wrangle/finish.jpg", caption: "Finish and preview the guide" }
      ]
    }
  },
  "raredays-ai-platform": {
    order: 3,
    role: "Lead engineer and architect",
    team: "Led a team of 4–5 engineers and designers",
    status: "In production at Rare Days",
    keyResult: "A new client is a config file and an ingest",
    flow: ["SDK / widget", "CLI + config", "Cache, embed, retrieve, rerank", "Route + guards", "Streamed cited answer"],
    flowDetail: [
      "Clients use a React, React Native or script-tag widget, or the TypeScript SDK against the REST API.",
      "The CLI pushes a config-as-code file, merges live edits like git and ingests the knowledge base.",
      "A semantic cache, query embedding, tenant-namespaced vector search and reranking prepare grounded context.",
      "Topic classification routes to a model while guards, capacity caps and a region gate protect providers and other tenants.",
      "The answer streams back with citations, and history and feedback feed the eval set."
    ],
    operations: [
      { value: "<5s", label: "time to first token" },
      { value: "99.99%", label: "availability" },
      { value: "~$15", label: "cost per client, per month" }
    ],
    results: [
      { value: "3", label: "customer companies on the platform" },
      { value: "~90%", label: "of repository commits authored by me" },
      { value: "SDK + CLI", label: "web, React Native and script-tag clients" }
    ]
  },
  "pdf-to-audiobook": {
    order: 5,
    role: "Designer and engineer",
    team: "Solo, personal project",
    status: "Personal project",
    flow: ["Document ingestion", "NLP analysis", "Narration plan", "Voice rendering"],
    flowDetail: [
      "A document ingestion step extracts text and keeps useful structural context.",
      "Syntactic parsing, discourse-aware segmentation and NER/coreference resolution identify passages and characters.",
      "Dialogue attribution and a narration plan map context to voice, tone and pacing.",
      "Voice rendering produces the audiobook-style output, with resumable batch processing for long books."
    ],
    keyResult: "End-to-end NLP and TTS pipeline with resumable batch processing",
    results: [
      { value: "NER + coref", label: "keeps characters consistent across a book" },
      { value: "Dialogue", label: "speaker attribution before voice rendering" },
      { value: "Resumable", label: "batch pipeline for long-form books" }
    ]
  },
  "rag-portfolio-assistant": {
    order: 6,
    role: "Sole engineer",
    team: "Solo, personal project",
    status: "Live on this site",
    flow: ["Portfolio content", "pgvector retrieval", "Edge function", "LLM answer", "React chat UI"],
    flowDetail: [
      "Portfolio content is prepared for retrieval and stored as searchable vector context.",
      "A visitor's question is embedded and matched to the most relevant context before any generation happens.",
      "A server-side Supabase edge function builds the grounded request, keeping retrieval and model work out of the browser.",
      "The language model answers from the retrieved context, so the portfolio stays the source of truth.",
      "The React chat interface sanitizes the response before it reaches the page."
    ],
    keyResult: "Retrieval-grounded assistant running on this site",
    results: [],
    evals: {
      summary:
        "Retrieval is checked against two fixed question sets: 28 I tuned against and 30 written afterwards and never tuned against. Each question has text that must appear in the retrieved chunks, so it checks that the right evidence reaches the model, not that the answer is good. Both sets are written by me.",
      rows: [
        { value: "97%", label: "right chunk in the top 8 on the 30 fresh questions, after fixing two content gaps (90% on the first run)" },
        { value: "70%", label: "right chunk in the top 3 on the fresh questions, against 93% on the set I tuned against" },
        { value: "0%", label: "retrieved chunks that look like code, down from 74% before re-indexing" },
        { value: "12 of 16", label: "unrelated questions refused with a fixed reply and no model call" }
      ],
      points: [
        "The index used to hold raw source files in 500-character slices. It now holds prose chunks that each start with their own context.",
        "The match setting is a maximum cosine distance, not a minimum similarity. 0.70 with 8 chunks matches the old 0.75 with 10 and sends 27% fewer.",
        "The fresh set exposed missing content (a career timeline and the places I have visited), which I added. Top-3 ranking slipped to 63% as a result.",
        "The live chat shows a trace of what it retrieved, with scores and timings, under each answer."
      ]
    }
  }
};

module.exports = caseStudies
  .map((study) => ({ ...study, ...extras[study.slug] }))
  .sort((a, b) => a.order - b.order);
