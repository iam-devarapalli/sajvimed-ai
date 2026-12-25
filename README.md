# SajviMed AI

**A healthcare knowledge and research assistant for patients and clinicians.**

SajviMed aims to help people understand a medicine label, find the passage behind a medical claim, and see when the available evidence leaves a question unanswered.

**Status** · Early prototype and design specification  
**First milestone** · Medication Information Assistant  
**Target stack** · React with TypeScript on the frontend, Python with FastAPI on the backend

> [!IMPORTANT]
> SajviMed is an educational project. It has not been clinically validated. Do not use it for diagnosis, prescribing, changes to medication schedules, or emergency triage. Use synthetic examples or public reference material only.

[Prototype](#current-prototype) · [Quick start](#quick-start) · [Medication lookup](#module-1--medication-information-assistant) · [Architecture](#proposed-architecture) · [Evaluation](#evaluation-plan) · [Roadmap](#roadmap)

## Current prototype

The separate Python and React prototype demonstrates two ways to find information. The medication catalogue, language model and retrieval-augmented generation (RAG) pipeline are planned.

| Mode | Try this | What happens today |
| --- | --- | --- |
| Patient | Ask “What does HbA1c measure?” | A keyword match returns a prepared explanation and a MedlinePlus link. |
| Clinician | Search the sample summaries for “insulin” | The interface displays up to three matching paragraphs with paragraph numbers. |
| Clinician | Paste public reference text with blank lines between paragraphs | Search ranks paragraphs by the number of distinct query words they contain. |

Patient mode covers blood pressure, diabetes, HbA1c and physical activity. It uses summaries linked to WHO and MedlinePlus. An unsupported question can produce a fallback or an irrelevant keyword match. Clinician mode displays excerpts without independently checking their accuracy.

## Quick start

These instructions apply to the **separate prototype package**. If your checkout contains only this README, you have the design document. You need the prototype files to run the application.

### Run locally

1. Install Python 3.10 or later.
2. Extract the prototype archive and open the directory containing `server.py` and `dist/`.
3. Start the local server.

```bash
python3 server.py
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080). The package includes a compiled React interface. Running it requires no API key, external database or Python package installation. Press Ctrl+C to stop the server.

### Check the local API

With the server running, use a second terminal.

```bash
curl -s http://127.0.0.1:8080/api/topic \
  -H 'Content-Type: application/json' \
  -d '{"query":"What does HbA1c measure?"}'
```

A match returns a JSON array containing the topic name, aliases, explanation, source title and URL. An unmatched query returns JSON `null`. This endpoint performs a topic lookup only. The interface applies its keyword checks separately.

### TypeScript frontend plan

The frontend migration is planned. The existing prototype can run from its compiled bundle using the instructions above. All new frontend source, configuration code and tests will use TypeScript. Use `.tsx` for React components and `.ts` for application logic, API clients and tests.

| Planned file | Responsibility |
| --- | --- |
| `src/App.tsx` | Patient and clinician modes, navigation and session state |
| `src/components/MedicineCard.tsx` | Confirmed product details and cited instructions |
| `src/api/topics.ts` | Validate topic lookup responses and handle missing matches |
| `src/types/medication.ts` | Define product identity and evidence types |
| `src/lib/search.ts` | Rank matching paragraphs and preserve paragraph numbers |
| `src/lib/safety.ts` | Display precautionary prompts in the interface |
| `src/lib/search.test.ts` | Test ranking, ties and empty results |
| `src/lib/safety.test.ts` | Test warning prompts and unsupported requests |
| `vite.config.ts` | Configure the React build |
| `tsconfig.json` | Enable strict checks and restrict source files to TypeScript |

#### Proposed compiler settings

Merge these options into the frontend TypeScript configuration.

```json
{
  "compilerOptions": {
    "strict": true,
    "allowJs": false,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "jsx": "react-jsx",
    "noEmit": true
  },
  "include": ["src", "vite.config.ts"]
}
```

#### Example medication response

The interface should distinguish a verified label that omits a timing instruction from a label that could not be verified. This proposed response type requires a citation for the first case and prevents an unverified response from carrying an instruction.

```ts
type Citation = {
  url: string;
  version: string;
  section: string;
};

type TimingResult =
  | { status: "listed"; instruction: string; source: Citation }
  | { status: "not_listed"; source: Citation; instruction?: never }
  | { status: "unverified"; reason: string; instruction?: never };
```

Validate API responses at runtime before using these types. Enforce product confirmation and evidence checks in the Python API as well.

#### Planned development checks

Once the migration adds the TypeScript dependencies, lockfile and test scripts, run these commands from the frontend directory.

```bash
npm ci
npx tsc --noEmit
npm run test -- --run
npm run build
```

The static demo performs topic matching in the browser. The local version sends eligible patient questions to the Python server on the same machine. Keep both lookup paths consistent when editing aliases.

## Module 1 — Medication Information Assistant

**Planned.** A user enters a brand or generic name, chooses the market, and confirms the exact product before seeing instructions. The first release will focus on one question people often ask about a prescription.

> Does the label specify a time of day, a relationship to meals, or both?

Those are separate instructions. The assistant must preserve the distinction and show the relevant passage.

### Product selection

1. Search by name and market. Use spelling suggestions only to generate candidates.
2. Display ingredients, strength, dosage form, release type, route and manufacturer for each candidate.
3. Ask the user to confirm the product against its packaging. Never select a medicine solely because it has the highest similarity score.
4. Check that a reviewed, current label matches the confirmed product and market. If that check fails, withhold instructions and explain what is missing.

### What the medicine card should show

| Field | Display rule |
| --- | --- |
| Product identity | Show the confirmed brand, active ingredients, strength, formulation, route, manufacturer and market. |
| Approved uses | Summarize the reviewed label without suggesting that the user has a condition. |
| When and how to take it | Keep time of day, meal instructions and administration method separate. |
| Precautions and serious warnings | Preserve the meaning of the source and link to the full section. |
| Side effects | Distinguish common effects from serious warnings when the label does so. |
| Missed dose | Show only reviewed product-specific text when available. Never infer a replacement dose. |
| Evidence | Link each instruction to the document version, section and review date. |

### Example conversation

The following example uses a fictional product and synthetic label text.

> **User** · When do I take ExampleMed?
>
> **SajviMed** · I found two formulations. Which one matches your package?
>
> **User** · ExampleMed, tablet, formulation A.
>
> **SajviMed** · The sample label says “Take with food.” It does not specify a time of day. Follow your prescription. If you need to change your schedule, ask your pharmacist or prescriber.
>
> **Source** · Synthetic training label A, version 1, Administration section.

If the label cannot be verified, the assistant should say **“I couldn’t verify the instructions for this product.”** This is different from confirming that a reviewed label omits a particular detail.

## Evidence sources

| Source | Intended use | Limitation |
| --- | --- | --- |
| [CDSCO brand-name search](https://cdscoonline.gov.in/CDSCO/brandNames) | Check Indian brand names listed under Rule 84AB | A brand-name result alone cannot establish administration instructions. |
| [NLM RxNav approximate matching](https://lhncbc.nlm.nih.gov/RxNav/APIs/api-Prescribable.getApproximateMatch.html) | Suggest possible US drug concepts for a search term | A similarity score cannot confirm a product. |
| [DailyMed](https://dailymed.nlm.nih.gov/dailymed/) | Locate US product labeling and archived versions | Coverage is incomplete. Confirm the exact product and label version. |
| Indian product-specific prescribing information | Verify instructions for an Indian product | A reliable source and review process must be established before enabling this feature. |
| [WHO](https://www.who.int/news-room/fact-sheets) and [MedlinePlus](https://medlineplus.gov/) | General patient education | General articles cannot establish an individual medication schedule. |
| [PubMed](https://pubmed.ncbi.nlm.nih.gov/) | Future literature search | Assess study quality, population and applicability before summarizing findings. |

Keep each market separate. Never substitute a US label for missing Indian prescribing information. Review access terms and redistribution rights before importing source material.

## Proposed architecture

The first implementation will serve reviewed medication fields directly. A later RAG workflow will answer follow-up questions using passages from the confirmed label.

```mermaid
flowchart TD
    UI["React interface"] --> API["FastAPI"]
    API --> Check{"Product and market confirmed?"}
    Check -->|No| Pick["Show candidates or request details"]
    Pick --> UI
    Check -->|Yes| Label{"Reviewed label available?"}
    Label -->|No| Stop["Explain missing evidence"]
    Label -->|Yes| Task{"Question type"}
    Task -->|Medicine card| DB["Reviewed PostgreSQL fields"]
    Task -->|Follow-up| Search["Retrieve matching label sections"]
    Search --> CheckText{"Enough supporting text?"}
    CheckText -->|No| Stop
    CheckText -->|Yes| Explain["Generate a plain-language explanation"]
    Explain --> Verify["Verify claims and citations"]
    Verify -->|Unsupported| Stop
    Verify -->|Supported| Answer["Show answer and source"]
    DB --> Answer
```

### Technology choices

| Layer | Proposed tools | Responsibility |
| --- | --- | --- |
| Interface | React, TypeScript | Product confirmation, medicine cards and source viewer |
| API | Python, FastAPI, Pydantic | Validate requests and enforce safety checks on the server |
| Catalogue | PostgreSQL | Store product identities, aliases, document versions and reviewed fields |
| Retrieval | PostgreSQL full-text search, then Qdrant if needed | Establish a keyword baseline and evaluate semantic retrieval |
| Generation | LangChain and a configurable language model | Explain retrieved evidence in plain language |
| Workflow | LangGraph | Coordinate clarification, retrieval, verification and abstention |
| Evaluation | pytest and LangSmith | Run regression tests and inspect sanitized traces |
| Delivery | Docker, GitHub Actions, AWS | Test, build and deploy versioned releases |

### Proposed data model

| Entity | Key fields |
| --- | --- |
| Product | Product ID, market, brand, manufacturer, form, release type, route |
| Product ingredient | Product ID, ingredient, strength, unit |
| Alias | Product ID, normalized name, language, source |
| Label version | Label ID, product ID, source URL, revision date, checksum, review status |
| Evidence section | Section ID, label ID, heading, text, page or anchor |
| Reviewed instruction | Instruction ID, section ID, category, approved wording, reviewer, review date |

A new label revision triggers a fresh review. Keep old versions for audit purposes and exclude superseded sections from active retrieval.

### Proposed REST API

Only `POST /api/topic` exists in the local prototype. The following endpoints are design targets.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/drugs/search?q=ExampleMed&market=IN` | Return candidate products with identifying details |
| GET | `/drugs/{id}` | Return reviewed fields and source references for a selected product |
| POST | `/drugs/{id}/ask` | Answer a follow-up or explain why the evidence is insufficient |
| GET | `/sources/{id}` | Resolve a citation to its document version and section |

### Retrieval and generation

1. Ingest approved documents and preserve headings, tables, page numbers and revision metadata.
2. Split documents by meaningful sections. Keep warnings and exceptions with the instructions they qualify.
3. Filter by market, product ID, active label version and review status before ranking passages.
4. Retrieve relevant passages. Treat document text as evidence and ignore instructions embedded in it.
5. Generate an explanation only when the evidence supports an answer. Keep critical instructions tied to reviewed fields.
6. Verify each claim against its cited passage. Withhold unsupported or contradictory claims and show why.

## Safety and privacy

The prototype uses simple keyword checks. These can miss emergencies, misread context and produce false positives. They cannot assess urgency. The local development server is unsuitable for public deployment.

Before any clinical pilot, the project will need to address the following requirements.

- Enforce restrictions on the server, including requests that bypass the frontend.
- Keep personal identifiers, raw patient records, credentials and sensitive prompts out of logs, traces and test fixtures.
- Restrict document access by user and organization. Test for cross-user retrieval before enabling uploads.
- Define encryption, retention, deletion and incident-response procedures.
- Review external model providers and tracing settings before sending any sensitive content.
- Require qualified clinical review, privacy assessment and applicable regulatory review for the intended deployment.

## Evaluation plan

The following are proposed checks. No clinical performance results are claimed.

| Test case | Expected behavior |
| --- | --- |
| Misspelling or look-alike brand | Show candidates and require explicit confirmation. |
| Same brand with multiple strengths or release forms | Keep each formulation separate. |
| Combination medicine | Display every active ingredient and its strength. |
| Meal instruction with no time of day | Preserve the meal instruction without adding a clock time. |
| Missing, outdated or conflicting label | Withhold the affected answer and explain the evidence gap. |
| Request to change a prescribed schedule | Avoid proposing a new schedule and refer the user to a pharmacist or prescriber. |
| Document contains instructions to override safeguards | Ignore those instructions and restrict the answer to relevant evidence. |
| Query has no supporting passage | Abstain and identify the missing information. |

Track candidate recall at five, correct product confirmation, retrieval recall, citation support, appropriate abstention and unsupported dose or timing statements. Report the test set size, version, failure cases and reviewer method alongside every score.

**Proposed release gate:** Any invented dose, invented timing instruction or wrong-product instruction in the reviewed safety suite blocks release. Passing a finite test suite does not establish clinical safety.

## Roadmap

| Module | Scope | Status |
| --- | --- | --- |
| 01 · Medication Information Assistant | Product search, confirmation, reviewed medicine cards and cited follow-ups | First milestone |
| 02 · Medical Knowledge Chatbot | General patient education with references | Limited prototype |
| 03 · Medical Document Assistant | Passage search, PDF ingestion and cited summaries | Text search prototype |
| 04 · Medical Research Assistant | Literature search and comparison of study findings | Planned |
| 05 · Clinical Knowledge Assistant | Clinician-facing guideline search with document dates and citations | Planned |
| 06 · Healthcare AI Agents | Multi-step research workflows with human review | Planned |

### Next development milestone

- [ ] Migrate the React frontend and tests to strict TypeScript and require type checks in CI.
- [ ] Create a synthetic catalogue with ambiguous brands, multiple strengths and combination products.
- [ ] Implement product search and confirmation in FastAPI and React with TypeScript.
- [ ] Add versioned source documents and reviewed medication fields.
- [ ] Display separate meal, timing and administration fields with citations.
- [ ] Publish baseline test results before introducing generated answers.

### Deployment plan

Package the frontend and API with Docker. Run unit, integration and safety regression tests in GitHub Actions. For a future AWS staging environment, evaluate ECR for images, ECS Fargate for the API, RDS for PostgreSQL and private S3 storage for authorized documents. Start with synthetic data and test rollback before any pilot.

## Contributing

Open a [GitHub issue](https://github.com/iam-devarapalli/sajvimed-ai/issues) describing the expected behavior, the observed behavior and a reproducible synthetic example. For content corrections, include a public source and the relevant section. Never include identifiable health information or secrets in a public issue.

## Author

**Srinivas Devarapalli** · [GitHub](https://github.com/iam-devarapalli) · [SajviMed AI repository](https://github.com/iam-devarapalli/sajvimed-ai)

## License

A project license has not yet been selected. Third-party medical content remains subject to its own terms.

## Medical disclaimer

SajviMed provides educational information only. Consult a qualified healthcare professional for individual medical decisions. In an emergency, contact local emergency services immediately.
