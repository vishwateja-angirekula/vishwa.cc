# vishwa.cc

Personal bio page, served by a Cloudflare Worker. Each visitor adds a planet they can name, and picks one of three interests.

- `src/index.html`: the page
- `src/worker.js`: serves the page and the visitor API
- `schema.sql`: tables for the visitor database (Cloudflare D1)
- `wrangler.jsonc`: Cloudflare settings

## Run locally

    npx wrangler d1 execute vishwa-bio-visits --local --file schema.sql
    npx wrangler dev

## Deploy

    npx wrangler deploy
