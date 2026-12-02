# The Saco Scoop — website

Ice cream shop at 209 Main St, Saco, ME. Built by [Real Easy Sites](https://getrealeasysites.com).

Node 20 + Express + SQLite (better-sqlite3). One page, rendered on the server so the flavor board is in the HTML (good for Google).

## What's on the site
- **Live flavor board** with gluten-free / no-nuts / sponsor filters, "back soon" state, and dairy-free sorbets
- Scoop sizes, menu (Saco Taco, flights, sandwiches, Family Pack, frappes, boba lemonade, doggie dish), candy counter
- **Local makers market**: featured makers list (managed in the dashboard) + seller application form
- **Birthday parties** ($275) with a date request form
- Flavor sponsor inquiry form
- Banana split record (120 ft 3 in, June 20, 2021), building history timeline
- Live Facebook feed, mailing list signup, map, tap-to-call
- Footer credit "Website by Real Easy Sites" (bottom right)

## Owner dashboard — `/admin`
Password only (`ADMIN_PASSWORD`). Built for a phone:
- **Today**: open/closed-today switch, custom status line, top-of-site banner, hours text
- **Flavors**: in/out switch per flavor, tap a name to edit (name, description, sponsor, GF/nuts/dairy-free, scoop color), up/down to reorder, add, delete, all in / all out
- **Requests**: party, makers market and sponsor requests, with text/call/email buttons, status, delete
- **Makers**: who shows in the Makers Market section + a "Next up" note
- **Mailing list**: list, remove, CSV download
- **Visits**: 30-day visits and call/directions/Facebook taps

## Environment
| Var | What |
|---|---|
| `ADMIN_PASSWORD` | dashboard password (required) |
| `NOTIFY_EMAIL` | where form alerts go (default thesacoscoop@gmail.com) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | optional, turns on email alerts |
| `SITE_URL` | e.g. https://www.thesacoscoop.com (canonical, OG, sitemap) |
| `DATA_DIR` | where `scoop.db` lives. On Render use a disk at `/var/data` so data survives deploys |
| `NODE_ENV` | `production` |

First run seeds the flavor list from `content/seed.js` (taken from their current menu page). After that, the dashboard is the source of truth.

## Run locally
```
npm install
ADMIN_PASSWORD=test node server.js
```
