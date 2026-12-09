<!-- rblvince showcase README: the "film sheet". Same sections, same order, in every project. -->
<p align="center">
  <img src="docs/brand/banner.png" alt="Shot Atlas: every camera shot, and the feeling it tells" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-3446c4" alt="React 19">
  <img src="https://img.shields.io/badge/Vite-Bootstrap_5-3446c4" alt="Vite and Bootstrap 5">
  <img src="https://img.shields.io/badge/Auth0-login-3446c4" alt="Auth0">
  <img src="https://img.shields.io/badge/tests-109_passing-1e7a4f" alt="109 tests passing">
  <img src="https://img.shields.io/badge/photos-CC0-3a4166" alt="Photos CC0">
</p>

> **Logline.** A catalogue of 50 film shots, from the extreme long shot to the dolly zoom, for anyone with a phone who wants to film like a director: each one comes with its frame, the feeling it gives and how to shoot it without a crew.

## On screen

The frontend of *Atlante delle inquadrature* (the UI is in Italian). The backend lives in [webapp-express](../webapp-express).

![Home: the hero framed like a camera viewfinder, with the five shot families below](docs/screens/home-1440.jpg)
*Home: the page is a camera viewfinder. The five families, from framing to light, lead into the catalogue.*

![Catalogue: shot cards with real photos, filters by family and equipment](docs/screens/shots-foto.jpg)
*Catalogue: filter by family, by equipment or by text, 12 shots per page.*

![Shot detail: the frame inside a viewfinder with 2.39, 16:9 and 9:16 formats](docs/screens/detail-foto.jpg)
*Detail: switch the frame between 2.39:1, 16:9 and 9:16, read the feeling and the phone tip.*

## Cast

| Role | Technology |
|---|---|
| Frontend | React 19, Vite, React Router 7, Bootstrap 5, react-toastify |
| Look | «Mirino» design: Big Shoulders Display + DM Mono, viewfinder corners and OSD |
| Auth | Auth0 (`@auth0/auth0-react`): only the owner can create, edit or delete |
| Backend | Express 5 REST API, see [webapp-express](../webapp-express) |
| Tests | Vitest + Testing Library, oxlint |

## Behind the scenes

- **The page is the camera.** The «Mirino» look borrows a viewfinder's corners, REC light and focus point, so the interface teaches the subject as you browse it.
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
pnpm test    # Vitest: 109 tests in 8 files
pnpm lint    # oxlint
```

The tests walk the app's routes (catalogue filters and pagination from the URL, detail, delete with confirmation, 404, what a visitor and the owner can see), plus the shot form, the filters, the viewfinder, the Auth0 config and the API client.

## Credits

Written and directed by **Vincent** ([@rblvince](https://github.com/rblvince)), built with Claude Code as an AI pair programmer.
Final project of the Boolean full-stack course. Frame photos are CC0; no license has been chosen for the code yet.

<p align="center"><img src="docs/brand/logo.png" alt="rblvince clapperboard mark" width="32"></p>
