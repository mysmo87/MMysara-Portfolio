# Content governance

This is a personal, independent advisory website. Public content and the AI Advisor knowledge
base require explicit approval before publication.

## Approval workflow

1. Every content item in `src/content/` has `status: "draft"` until reviewed.
2. Review the wording against the rules below.
3. Change `status` to `"approved"`. Approved items lose their "Draft for approval" label and
   become available to the AI Advisor.
4. Once everything intended for launch is approved, set `brand.showDraftLabels` to `false`
   (optional) and, only after deployment is authorized, `SITE_INDEXABLE=true`.

Solutions also carry `basis`: `"proposed"` for advisory capabilities and potential implementation
approaches, `"demonstrated"` only for experience that has been verified and approved for
publication.

## Never include

- Customer names, customer logos or confidential project information
- Proprietary employer materials, internal architectures or customer datasets
- Names of implementation partners or individual domain experts, or partner contact details
- Office locations that do not exist, or any promise of resource availability
- Unverified claims about previous projects
- Claims of official technology partnerships, reseller agreements, certifications or endorsements
- Implementation timelines, project costs, customer references, performance statistics or
  complexity ratings for solutions

## Before approving

- Solutions are framed as proposed capabilities, not products or completed engagements.
- Technology descriptions match current, publicly available vendor information
  (set `verified: true` once checked).
- Vendor logos appear only where brand guidelines permit.
- News sources: the feed URL is official and the terms permit showing headlines with links.
- Imagery is licensed and free of insignia, government logos, landmarks and country-specific
  identities.
- Nothing in `src/content/` is confidential: the AI Advisor can use anything that is approved.

## Knowledge base documents (version 1.1)

Documents uploaded to the administration portal follow a stricter workflow, because they start
from material that may be confidential.

**Before uploading**

- Upload only documents you have the legal right and authorization to use. Anonymization alone
  does not make confidential or proprietary material suitable for public use.
- Never upload documents containing confidential customer information you are not permitted to
  share, even with the intention of sanitizing them.
- Add every customer, partner, person, project and system name you know of to the confidential
  dictionary first.

**Review**

1. Decide every flagged term (one decision covers all its occurrences). Undecided terms are redacted
   by default. Use "Always allow" only for terms that are public and never identifying.
2. Read every sanitized section in full. Check filenames, headings, tables, captions, speaker
   notes and OCR text, not just body paragraphs.
3. Reject sections that describe operational procedures, investigative techniques, commercial
   terms, pricing, credentials or internal infrastructure, even after sanitization.
4. Set the evidence type honestly. Use "verified outcome" only when the result is verified and
   approved for publication; otherwise the advisor presents content as proposed or expected.
5. Approve, index, and test in the playground with the "indexed" scope.
6. Publish only after the playground and regression suite show nothing identifying.

**Separation of duties.** Reviewers can approve; only administrators can publish or delete.
Where possible, the person who publishes should not be the person who uploaded the document.

**Withdrawal.** Archive a document to remove it from the public advisor immediately, or delete it
to remove its chunks, embeddings, fingerprints and stored files.
