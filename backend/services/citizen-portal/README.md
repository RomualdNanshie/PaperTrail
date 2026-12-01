# M1 Citizen Portal and Document Wallet

The current citizen portal UI lives in `frontend/papertrail-web`. It supports registration,
sign-in, the four starter services, document submission, request tracking, and replies
to requests for more information.

The current local prototype stores citizen, request, document metadata, and timeline
records through `backend/services/api-gateway`; it is not yet a separately deployed bounded
context or database. See `docs/setup/development.md` for local setup.
