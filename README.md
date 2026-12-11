<!-- rblvince showcase README: the "film sheet". Same sections, same order, in every project. -->
<p align="center">
  <img src="docs/brand/banner.png" alt="Shot Atlas: every camera shot, and the feeling it tells" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-3446c4" alt="React 19">
  <img src="https://img.shields.io/badge/Vite-Bootstrap_5-3446c4" alt="Vite and Bootstrap 5">
  <img src="https://img.shields.io/badge/Auth0-login-3446c4" alt="Auth0">
  <img src="https://img.shields.io/badge/tests-146_passing-1e7a4f" alt="146 tests passing">
  <img src="https://img.shields.io/badge/photos-CC0-3a4166" alt="Photos CC0">
</p>

> **Logline.** A catalogue of 50 film shots, from the extreme long shot to the dolly zoom, for anyone with a phone who wants to film like a director: each one comes with its frame, the feeling it gives and how to shoot it without a crew.

## On screen

The frontend of *Atlante delle inquadrature* (the UI is in Italian). The backend lives in [webapp-express](../webapp-express).

![Viewfinder: a shot full screen, with the OSD, the family dial and the focus ring](docs/screens/mirino-1440.jpg)
*The viewfinder: home and detail are one full-screen camera. Turn the ring to pass from shot to shot; the URL follows the shot in focus.*

![Provini: the contact sheet of a family, the current frame circled in yellow](docs/screens/provini-1440.jpg)
*Provini (G): the contact sheet of the family in view, the current frame circled like a grease-pencil mark.*

![Owner menu: a camera-style menu sliding in from the right](docs/screens/menu-1440.jpg)
*The owner's MENU (M): edit, delete or add a shot from a camera menu. Visitors never see it.*

<p align="center"><img src="docs/screens/mirino-390.jpg" alt="The viewfinder on a phone, in the 9:16 format" width="300"></p>

*On a phone the viewfinder keeps its controls within reach of the thumb.*

![Catalogue: shot cards with real photos, filters by family and equipment](docs/screens/shots-foto.jpg)
*Catalogue: filter by family, by equipment or by text, 12 shots per page.*

### At the controls

| Key | Does |
|---|---|
| ← → | turn the focus ring to the previous or next shot |
| ↑ ↓ | turn the family dial |
| 1–5 | jump straight to a family |
| F | change the format: 2.39:1, 16:9, 9:16 |
| G | open or close the contact sheet |
| M | open or close the owner's menu (owner only) |
| Esc | close a panel |

Keys are ignored while typing in a field and behind an open panel. On layouts where digits need Shift (AZERTY), use the dial instead of 1–5. With reduced motion on, the power-on and the rack-focus transitions are skipped.

## Cast

| Role | Technology |
|---|---|
| Frontend | React 19, Vite, React Router 7, Bootstrap 5, react-toastify |
| Look | «Mirino» design: Big Shoulders Display + DM Mono, viewfinder corners and OSD |
| Auth | Auth0 (`@auth0/auth0-react`): only the owner can create, edit or delete |
| Backend | Express 5 REST API, see [webapp-express](../webapp-express) |
| Tests | Vitest + Testing Library, oxlint |

## Behind the scenes

- **The page is the camera.** No click-through to a detail page: the home is a full-screen viewfinder that powers on, and a ring and a dial move from shot to shot with a rack-focus transition, so the interface teaches the subject as you browse it.
- **Panels behave like dialogs.** The contact sheet and the menu trap focus, close on Esc, give focus back to what opened them and make the viewfinder behind them inert.
- **Filters live in the URL.** Family, equipment, search and page are query parameters, so a filtered catalogue can be bookmarked, shared and reloaded.
- **Reading is public, writing is not.** Anyone can browse; the forms ask for an Auth0 login and send the access token, and the API checks that it belongs to the owner.
- **Errors are shown, never swallowed.** Every request has a loading, an error and an empty state; failed writes surface as toasts with the API's message.
- **Real photos, with credits.** The 50 frames are CC0 photos from StockSnap and rawpixel (found through Openverse), and each detail page credits its photo.

## Shoot it yourself

```sh
pnpm install
cp .env.example .env   # then fill in the four values
pnpm dev               # http://localhost:5173
```

Needs Node and pnpm, and the [backend](../webapp-express) running. `.env.example` lists `VITE_API_URL` (the API origin) and the three values of an Auth0 Single Page Application: `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`, `VITE_AUTH0_AUDIENCE`. They are checked at startup, and a missing one stops the app with its name.

## Dailies

```sh
pnpm test    # Vitest: 146 tests in 9 files
pnpm lint    # oxlint
```

The tests walk the app's routes (catalogue filters and pagination from the URL, detail, delete with confirmation, 404, what a visitor and the owner can see), the viewfinder's keys and panels, plus the shot form, the filters, the viewfinder, the Auth0 config and the API client.

## Credits

Written and directed by **Vincent** ([@rblvince](https://github.com/rblvince)), built with Claude Code as an AI pair programmer.
Final project of the Boolean full-stack course. Frame photos are CC0; no license has been chosen for the code yet.

<p align="center"><img src="docs/brand/logo.png" alt="rblvince clapperboard mark" width="32"></p>
