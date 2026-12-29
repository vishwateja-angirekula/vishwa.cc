# vishwa.cc

Personal bio page, served by a Cloudflare Worker. Each visitor can name a star on a zoomable map, and picks one of three interests. A cookie remembers returning visitors. (Stars are stored in the `planets` table.)

- `src/index.html`: the page
- `src/universe.js.txt`: the 3D simulation (three.js), served as `/universe.js`
- `src/worker.js`: serves the page and the visitor API
- `schema.sql`: tables for the visitor database (Cloudflare D1)
- `wrangler.jsonc`: Cloudflare settings

## Run locally

    npx wrangler d1 execute vishwa-bio-visits --local --file schema.sql
    npx wrangler dev

## Deploy

    npx wrangler deploy
