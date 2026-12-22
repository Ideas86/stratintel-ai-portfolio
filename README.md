# StratIntel AI

**Strategic Intelligence & Decision Support System**

A working, AI-assisted prototype that converts supplied market intelligence into research findings, strategic recommendations and evidence-reviewed executive briefings, with human oversight.

**Status:** Functional portfolio prototype, not a production-ready platform. This public repository is a sanitized source snapshot, not a deployed application.

## Portfolio demonstration


https://github.com/user-attachments/assets/a0676ad8-1112-4854-ac48-976f03358eb2


The 1-minute, 55-second silent demonstration uses actual prototype screenshots and recorded application interactions. It illustrates the submission form, seven-module automation, dashboard, strategic analysis, AI quality review and human oversight. The demonstration does not require access to the live application or spreadsheet.

- [Watch or download the demonstration video](portfolio/StratIntel-AI-Demo.mp4)
- [Executive dashboard](portfolio/01-executive-dashboard.webp)
- [Intelligence library](portfolio/02-intelligence-library.webp)
- [Intelligence submission](portfolio/03-intelligence-submission.webp)
- [Seven-module Make workflow](portfolio/04-automation-workflow.webp)
- [Sanitized workflow and setup guide](workflow/README.md)

![StratIntel AI executive dashboard](portfolio/01-executive-dashboard.webp)

## Case Studies & Experimentation

**[One Source, Three Business Decisions: Testing StratIntel AI](case-studies/01-strategic-context-experiment.md)** — December 6, 2026

An exploratory experiment using the same UpClear announcement across vendor evaluation, competitive intelligence and investment analysis. The results revealed the importance of decision-maker context, exposed limitations in automated quality review and informed the proposed Strategic Context feature for version 1.1.

**[When AI QA Passes a Report: A GTM Evidence Validation Experiment](case-studies/02-gtm-intelligence-validation.md)** — December 22, 2026

An actual public-source Salesforce intelligence run using Gemini 3.6 Flash. The automated quality reviewer gave the report 96/100 (PASS), but a separate AI-assisted source check found two assertions requiring revision. The evidence record, original reports and a separate synthetic cadence-validation exercise are available in the [interactive HTML lab](portfolio/StratIntel_GTM_Cadence_Validation_Lab.html) (download the file and open it locally). Human approval was pending at capture; no sales pilot or CRM execution was performed.

## Business problem

Business leaders need to understand which market developments matter, what actions they should consider and how much confidence to place in the evidence. Collecting information, analyzing it and checking recommendations across disconnected tools can create unnecessary manual work. AI can accelerate these tasks, but unverified claims and incomplete outputs can undermine decisions.

StratIntel AI explores a repeatable workflow that separates research, strategy and evidence review before a human makes the final decision.

## How it works

```mermaid
flowchart TD
    A[Web application: submit source material] --> B[Google Sheets: Raw_Intelligence]
    B --> C[Make: Watch New Rows]
    C --> D[Gemini: Research Analyst]
    D --> E[Google Sheets: save research report]
    E --> F[Gemini: Business Strategist]
    F --> G[Google Sheets: update strategic report]
    G --> H[Gemini: Quality Reviewer]
    H --> I[Google Sheets: save quality review]
    I --> J[Web application: refresh reports]
    J --> K[Human review: approve, reject or request revision]
    K --> L[Google Sheets: persist decision and feedback]
```

The three AI roles use separate instructions and receive the evidence relevant to their tasks. The strategist receives original source material and research findings; the quality reviewer receives the original source and both reports. They are sequential model calls, not independently trained models.

The seven-module Make scenario is the processing engine. The web application reads and writes the spreadsheet through authorized Google APIs. The prototype currently uses manual Make execution and a dashboard refresh after processing.

## Capabilities

- Executive dashboard with live record counts and pipeline status.
- Intelligence library with searchable records and identification of synthetic test data.
- Source submission, automatic intelligence IDs and persistent storage.
- Separate research, strategy and quality reports with model provenance.
- AI quality scoring, evidence assessment and corrected briefing.
- Independent human decisions and written feedback.
- Archive and restore records without deleting their associated reports.

## Technology

| Layer | Technology |
| --- | --- |
| Interface | React, TypeScript, Vite, Tailwind CSS |
| Application backend | Express, TypeScript |
| Authentication | Firebase and Google sign-in |
| Data | Google Sheets API and Google Drive metadata access |
| Workflow orchestration | Make.com |
| AI processing | Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) in earlier development runs; Gemini 3.6 Flash (`gemini-3.6-flash`) in later recorded runs, including Case Study #2 |
| AI-assisted development | Google AI Studio and ChatGPT |
| Version control | GitHub |

## Testing and iteration

The five original development records below span industrial robotics and enterprise software: two public-company announcement summaries and three synthetic test submissions, including a controlled retest. Later experiments use public-source business intelligence and are documented in the case studies above.

| Test | What was evaluated | Observed outcome |
| --- | --- | --- |
| Augmentus | Funding announcement extraction and report storage | Research report generated and saved |
| ABB Robotics | Research-to-strategy handoff and regulatory-risk analysis | Strategic report generated; unsupported assumptions identified |
| NovaForge (fictional) | Unverified vendor claims and evidence discipline | Reviewer flagged unverified claims but over-scored report quality |
| Meridian Analytics (fictional) | Web submission and full pipeline execution | All seven modules ran; incomplete report detected by reviewer |
| Meridian retest | Corrected response mapping | Complete strategy and quality reports received; scoring and source-interpretation limitations remain |

### Troubleshooting example

The first Meridian strategy report appeared to end mid-sentence. Execution logs showed a normal `STOP` finish reason, 1,014 generated tokens and two response content parts. Inspection confirmed that the second part contained the missing text.

The workflow's convenience `Result` mapping had captured only the first part in that run. The mapping was revised to collect and concatenate the response text parts using Make's array functions:

```text
{{join(map(4.candidates[1].content.parts; "text"); emptystring)}}
```

Equivalent mappings were applied to the other relevant report inputs and outputs. The subsequent retest displayed complete strategy and quality reports. This illustrates the value of inspecting execution data instead of assuming a model or token-limit failure.

One observed seven-module manual execution took 20 seconds and consumed seven Make credits. This is a single observed run, not a performance benchmark or a demonstrated ROI figure.

Human feedback write-back and archive/restore functionality were also tested successfully during development.

## Quality control and limitations

The quality reviewer uses a 100-point rubric covering factual accuracy (30), evidence integrity (25), assumption management (20), strategic relevance (15) and actionability (10). It assigns PASS, NEEDS REVISION or REJECT. Human decisions are recorded separately.

- AI-generated scores are not independent accuracy measurements. The reviewer has awarded perfect scores despite identifying corrections. In the demonstration, the UI does not extract the standalone score and verdict for one report format; the full report remains available.
- Reports can contain unsupported assumptions or misinterpret timelines. Human verification is required.
- Research is based on supplied source material, not autonomous web discovery or independent source verification.
- Automatic retries, robust completion validation, idempotent reprocessing and production-grade access controls have not been established.
- The test sample is small and does not establish general reliability, time savings or commercial ROI.
- Running the application outside AI Studio requires appropriate Google/Firebase configuration, an authorized spreadsheet and a separately configured Make scenario. Standalone deployment has not been validated.

## My contribution

I designed this project from a business strategy and intelligence perspective: defining the problem, structuring the data and workflow, designing AI analyst instructions and evidence standards, configuring no-code automation, directing AI-assisted application development, testing outputs, troubleshooting integration issues and incorporating human feedback.

The application code was generated with AI assistance. The project demonstrates applied AI strategy, workflow design, analytical judgment and solution validation rather than hand-written software engineering expertise.

## Repository scope

This public repository contains a sanitized snapshot of the web application source and workflow. The original application, development history, live spreadsheet and authenticated accounts remain private. `firebase-applet-config.json` contains placeholders, not live project credentials. To reproduce the application, configure your own Firebase project and Google OAuth access, an authorized spreadsheet, and the separately documented Make scenario. Do not commit your locally configured project values. This sanitized snapshot has not been independently built or deployed.

The sanitized Make blueprint and its setup guide are included in `workflow/`. Portfolio media is separate from the live system.
