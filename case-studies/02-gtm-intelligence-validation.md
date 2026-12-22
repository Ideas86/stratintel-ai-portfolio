# When AI QA Passes a Report: A GTM Evidence Validation Experiment

**Applied AI strategy & go-to-market enablement**  
By Miesha Lowery | December 22, 2026  
*Case study and source-check notes prepared with AI assistance.*

## Business question

Can an AI-enabled intelligence workflow turn an actual product development into a useful go-to-market recommendation — while detecting claims that go beyond the evidence?

Salesforce's December 15, 2026 announcement of the general availability of Salesforce in Claude, together with its Winter '27 release-note listing of conversational cadence creation as a beta feature, provided a relevant test. As sales teams increasingly work with AI-assisted tools, enablement leaders need to evaluate proposed workflows, understand permission and licensing prerequisites, and define review procedures before activating outreach.

## Experiment design

I used the existing StratIntel AI prototype, rather than creating a separate analysis in a chat window.

| Field | Actual run |
|---|---|
| Intelligence ID | `SI-20261222-GTM1` |
| Input | Public Salesforce announcement, release notes and sales skills documentation, summarized with source links |
| Execution | Manual Make.com run, using the existing Google Sheets-backed pipeline |
| Research / strategy / QA model | Gemini 3.6 Flash (`gemini-3.6-flash`), as recorded in the reports |
| Outputs | Research report, strategic report, quality review |
| Context | No explicit business decision-maker or objective supplied |
| Human-review status | Pending Review at the time of capture |

The original reports were stored in the intelligence database. The accompanying [HTML validation lab](../portfolio/StratIntel_GTM_Cadence_Validation_Lab.html) includes the source input and actual reports, preserving the evidence and AI-generated verdict. It also includes a separate, fictional cadence validation exercise.

## Observed results

The research report accurately identified the broader integration's general availability, distinguished cadence creation as beta, and noted that Sales Engagement access is required. It identified missing evidence about cadence-specific effectiveness and conversion performance.

The strategy report proposed three actions:

1. Conduct a controlled pilot that compares AI-assisted and manual cadence creation.
2. Require human review before activation or prospect enrollment.
3. Evaluate licensing, permissions and total cost of ownership.

The automated quality reviewer assigned a **96/100 — PASS**.

| AI review criterion | Score |
|---|---:|
| Factual accuracy | 30/30 |
| Evidence integrity | 24/25 |
| Assumption management | 19/20 |
| Strategic relevance | 14/15 |
| Actionability | 9/10 |
| **Total** | **96/100** |

The score is the automated reviewer's assessment of the research and strategy outputs. It is not an external accuracy benchmark or an observed sales result.

## Where the automated reviewer fell short

A separate AI-assisted source check compared the reports with Salesforce's public product documentation. Although the automated reviewer reported no required corrections, the source check identified two claims that should be tightened before human approval.

| Original strategy assertion | Source-check finding | Revision |
|---|---|---|
| AI assistance is bound directly to specific higher-tier licensing models. | Sales Engagement is a prerequisite, but entitlement may be included in some Salesforce editions or available as an add-on. Exact eligibility and cost depend on the customer's configuration. | Verify existing licenses, permissions and incremental costs before the pilot. |
| Non-technical users can create and iterate workflows without dedicated Salesforce administrative intervention. | The source supports conversational draft creation, but does not establish that configuration, permission management or administrative oversight is unnecessary. | Once configured and authorized, the feature may reduce manual cadence-building work. Validate the actual administrative effort in the pilot. |

**Recommended disposition: revise before human approval.** The original 96/100 PASS remains intact as recorded evidence. No revised score or completed human-review decision is claimed.

This result reinforces the central lesson from [Case Study #1](01-strategic-context-experiment.md): a high AI quality score does not make a report automatically useful or decision-ready. In this run, the lack of a specific decision-maker also limited the strategy report's specificity.

## From intelligence to GTM enablement

The analysis suggests a practical pilot for a GTM enablement or Revenue Operations team:

| Proposed pilot metric | Measurement method |
|---|---|
| Cadence setup time | Compare time to create and review equivalent manual and AI-assisted drafts. |
| Review correction rate | Track generated cadence steps requiring factual, logic or messaging corrections. |
| Evidence integrity | Confirm every substantive account claim has a supporting source. |
| Critical rule compliance | Test that disallowed actions, such as outreach to suppressed accounts, are blocked. |
| Human oversight | Record a designated owner's review decision before activation. |

The [interactive HTML lab](../portfolio/StratIntel_GTM_Cadence_Validation_Lab.html) contains four synthetic rule-based test scenarios, including a high-scoring draft that is rejected because an outreach-suppression rule is triggered. All four expected decisions matched in the programmed test suite. The exercise illustrates validation requirements rather than Salesforce's actual product behavior. It does not connect to a CRM, send outreach, or use live customer data.

To explore the lab, open the linked HTML file, use GitHub's download/raw control to save it, and then open the downloaded file in a browser. It is a standalone, recorded portfolio artifact, not a deployed or automatically refreshing application.

## Next iteration

- Retry this same public-source case with a defined decision-maker (e.g., an enterprise GTM enablement lead evaluating a draft-only pilot).
- Test whether the strategist produces more actionable requirements and whether the QA reviewer catches the two previously missed assertions.
- Preserve the original and follow-up results side by side instead of overwriting history.
- Require human approval before treating any conclusion as deployment-ready.

## What this proves — and what it does not

This run demonstrates an existing workflow processing genuine public business intelligence, storing separate research and strategy outputs, producing a model-generated QA assessment, and identifying a reason to challenge that assessment through a separate source check.

It does not prove improved sales outcomes, accuracy across an entire market, model independence, or production readiness. The proposed pilot was not executed. Neither Salesforce nor Claude was deployed or tested directly; only public documentation was analyzed. The public repository contains sanitized artifacts, not employer CRM records, live spreadsheet access or system credentials.

## Sources

- [Salesforce in Claude announcement, December 15, 2026](https://www.salesforce.com/news/stories/salesforce-in-claude-ga-announcement/)
- [Salesforce Winter '27 Sales release notes](https://help.salesforce.com/s/articleView?id=release-notes.rn_sales.htm&language=en_US&release=226&type=5)
- [Salesforce in Claude: Sales skills reference](https://help.salesforce.com/s/articleView?id=sales.skills_ref.htm&language=en_US&type=5)
- [Sales Engagement cadence considerations (licensing context)](https://help.salesforce.com/s/articleView?id=sf.hvs_considerations_sales_cadences.htm&language=en_US&type=5)

Source material and output snapshots were captured on December 22, 2026. Vendor-reported feature descriptions are not independently measured performance outcomes.
