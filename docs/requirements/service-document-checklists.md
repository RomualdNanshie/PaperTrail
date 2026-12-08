# Service Document Checklists (Starter Guidance)

The portal provides a reusable applicant profile, a per-service upload checklist, and an application workflow in which a human agent chooses the responsible office or offices after submission. Citizens do not choose the destination office. **These lists are not legal advice or a statement of current official requirements.** Document rules can vary by application type, council, region, late registration, first application, replacement, and the receiving office. An authorized office must confirm each checklist before real applicants rely on it.

The project is set in Cameroon. A live web lookup during implementation did not return verifiable official checklists for all four services. The Ministry of Housing and Urban Development site was reachable, but the reviewed pages did not establish the requested permit checklist; the DGSN page path attempted was unavailable, and MINCAF/MINJUSTICE could not be reached. The source definitions therefore remain explicitly marked as office-confirmation guidance in `backend/services/api-gateway/src/services.js`.

| Service | Required starter uploads | Conditional/optional uploads |
|---|---|---|
| National identity card | Birth certificate/certified extract; recent passport-style photo | Existing card or loss declaration for replacement; additional nationality evidence if requested. Biometric capture is expected to require an in-person authorized process; the prototype does not replace it. |
| Birth certificate | Birth notification/existing extract when available; parent/applicant identity document; recent applicant photo | Family/marriage record; court judgment for late declaration |
| Land title / land paper | Applicant identity document; parcel location/plan/cadastral reference; available ownership evidence; recent applicant photo | Survey/boundary plan; tax/fee receipt; notarial/transaction document |
| Shop/building location permit | Applicant identity document; land title/lease/owner authorization; site plan and location; recent applicant photo | Building plans for construction; business documents for shop; technical/environmental clearance if requested |

## Safer and easier intake

- Capture the applicant profile once and prefill future forms.
- Ask for only the checklist relevant to the selected service.
- Let the applicant submit to the human-agent queue; the agent selects eligible office/site assignments after intake.
- Accept PDF, JPEG, and PNG, up to 12 MB per upload.
- Keep optional and conditional documents separate from mandatory checklist items.
- Clearly mark unapproved starter checklists as provisional. Submission validation follows the configured checklist, and an office may request additional information during review.
- Require agent/office review before treating any uploaded document or profile detail as verified.
- Do not add OCR, facial matching, or AI decisions without an approved privacy/legal basis and human review.

## Official reference points to verify before launch

- Cameroon National Security Directorate (DGSN): <https://www.dgsn.cm/>
- Ministry of Housing and Urban Development (MINHDU): <https://www.minhdu.gov.cm/>
- The responsible council, civil-status registry, and land-conservation office for the selected municipality should provide the current procedure-specific checklist and fee schedule.

An administrator should maintain the checklist only after receiving confirmation from the responsible authority. This prototype does not scrape, verify, or automatically update government requirements.
