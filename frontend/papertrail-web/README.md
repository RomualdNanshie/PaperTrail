# PaperTrail public website (v2, council / linen)

React 18 + Vite 5 + react-router. Routes: `/`, `/signin`, `/signup`.

    npm install
    npm run dev       # development
    npm run build     # output in dist/

## Photos (action needed)
The Figma tool-call limit and a blocked network route stopped me exporting the design photos automatically, so photo slots show a striped placeholder. Export these from Figma into `public/images/` with these names:

| File | Size | Also used on |
|---|---|---|
| `desk.jpg` | 500x560 | sign-up side panel |
| `hall.jpg` | 460x340 | sign-in side panel |
| `clerk.jpg` | 506x475 | |
| `reception.jpg` | 1280x300 | |

They appear with no code change.

## Motion
Only three things move: scroll reveal (fade and lift), signatures being written left to right, and stamps landing. All are off or static under `prefers-reduced-motion`.

## Notes
- Uses `BrowserRouter`: configure the host to fall back to `index.html`.
- Forms (sign in, sign up, contact, verify) are demos with no backend. Verify accepts `PT-2026-004871` (valid) and `PT-2026-004790` (revoked).
- Four co-founder names and photos, and the contact details, are placeholders.
