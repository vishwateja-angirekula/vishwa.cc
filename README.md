# vishwa.cc

Personal bio page, served by a Cloudflare Worker. Each visitor can name a star on a zoomable map, and picks one of three interests. A cookie remembers returning visitors. (Stars are stored in the `planets` table.)

- `src/index.html`: the page
- `src/app.js.txt`: its controls (React and Base UI), served as `/app.js`
- `src/universe.js.txt`: the 3D simulation (three.js), served as `/universe.js`
- `src/worker.js`: serves the page and the visitor API
- `schema.sql`: tables for the visitor database (Cloudflare D1)
- `wrangler.jsonc`: Cloudflare settings

## Run locally

    npx wrangler d1 execute vishwa-bio-visits --local --file schema.sql
    npx wrangler dev

## Deploy

    npx wrangler deploy

## Games

`play/` is a separate Worker for vishwa.cc/play: tic-tac-toe and Sudoku (race a friend or solo). A room introduces two browsers, then they play each other over WebRTC, with a TURN relay as backup. Games are kept in each player's browser. The relay needs two secrets, `TURN_KEY_ID` and `TURN_KEY_API_TOKEN`. Deploy with `npx wrangler deploy` inside `play/`.

## House rules

- Never show how players are connected (no "connected through Cloudflare" text).
- Buttons, menus, dialogs, tabs and inputs come from Base UI, not hand-made or browser defaults.
- Show the loading screen until the page is ready; the flat drawing is only for devices without 3D.
