# Make.com workflow

This directory contains a sanitized export of the seven-module StratIntel AI scenario. Account connection IDs, personal connection labels, the live spreadsheet ID, account-specific validation metadata and the Make zone were removed. The three system prompts, module order, model configuration and response mappings are retained from the supplied export. The sanitized file is valid JSON but has not been re-imported or executed in a separate Make account.

## Setup

1. Create a Google spreadsheet named `StratIntel AI - Intelligence Database` with the worksheets and headers below.
2. Import `stratintel-ai.sanitized.blueprint.json` into a new Make scenario.
3. Configure your own Google Sheets and Gemini connections. Replace the spreadsheet placeholder with your own spreadsheet by selecting it in modules 1, 3, 5 and 7. Check all column mappings and select an available Gemini model if necessary.
4. Use a new test record and manual Run once execution. Confirm that all seven modules complete and that report and review rows match by Intelligence_ID. Do not reset the trigger or replay records indiscriminately: the scenario appends rows and has no idempotent retry mechanism.
5. Connect the web application to your authorized spreadsheet. Refresh after processing. Human decisions are saved from the application; they do not automatically retrain Gemini or trigger regeneration.

## Spreadsheet schema

- `Raw_Intelligence`: Intelligence_ID, Date_Added, Industry, Company, Source_Title, Source_URL, Source_Text, Record_Status (optional for Make, used by the application; blank means Active).
- `AI_Analysis`: Intelligence_ID, Company, Source_URL, AI_Model, Research_Report, Strategy_Model, Strategic_Report.
- `Quality_Review`: Intelligence_ID, Company, Review_Model, Quality_Report, Human_Review_Status, Human_Feedback.

## Module order

| Module | Function |
| --- | --- |
| 1 | Google Sheets: Watch New Rows (one record per run) |
| 2 | Gemini: Research Analyst |
| 3 | Google Sheets: Add research row |
| 4 | Gemini: Business Strategist |
| 5 | Google Sheets: Update analysis row using module 3 row number |
| 6 | Gemini: Quality Reviewer |
| 7 | Google Sheets: Add quality review row, Pending Review |

## Implementation notes

The exported write modules (3, 5, 7) use `USER_ENTERED` rather than `RAW`. This is retained for fidelity to the actual tested workflow. Before accepting untrusted input, use RAW writes and test that formula-like input is stored literally, not evaluated. This is a recommended hardening step, not a tested change.

The response assembly uses `join(map(...; "text"); emptystring)` to combine candidate content parts. A retest resolved the observed truncated-report issue, but production use should additionally validate finish reasons, expected report sections and exclude any non-answer/thought parts if returned by a model.

The scenario uses supplied source text; it does not enable independent web search or URL retrieval. Human verification remains necessary. The exported blueprint does not include live credentials or spreadsheet records. Reconnection, deployment and testing in a new environment are required.
