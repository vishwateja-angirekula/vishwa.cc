# vishwa.cc

A personal site with a black hole, a star for every visitor, and games to play with friends.

| Folder | What it is | Cloudflare Worker |
| --- | --- | --- |
| `site/` | [vishwa.cc](https://vishwa.cc): the page, the 3D sky and the visitor API | `vishwa-bio` |
| `play/` | [vishwa.cc/play](https://vishwa.cc/play): the games | `vishwa-play` |
| `tests/` | Rule checks for the games | |

`site` owns the domain and passes `/play` on to `play`.

## Run it on your computer

You need Node 22 or newer. You don't need a Cloudflare account.

    npm install
    npm run setup      # creates a local visitor database, once (run it again after site/schema.sql changes)
    npm run dev        # open the address it prints

`npm run dev:play` runs only the games. `npm test` checks the rules. Local visitors and rooms never touch the live site.

## Where things are

- `site/src/index.html` (the About text is the `#sizes` list), `app.js.txt` (controls), `universe.js.txt` (3D scene), `worker.js` (server)
- `play/src/play.html` (page and styles), `app.js.txt` (all the games), `worker.js` (rooms)

The `.js.txt` files are ordinary browser JavaScript. The ending tells Wrangler to serve them as they are.

## How the games work

A room introduces two browsers to each other, then they talk over WebRTC. If that link is slow or blocked, the room passes moves and comments between them until a direct link works, and never stores them. Calls only ever use WebRTC. In two-player games both browsers check the rules; in Ludo the host's browser runs the game. Anyone extra becomes the audience.

Each player appears as their own star. Its shape, colour and planets come from their visitor number, with the same recipe in `site` and `play` (`tests/stars.test.mjs` keeps the two in step).

## How changes go live

Every change lands through a pull request. When it's merged into `main`, Cloudflare publishes it. See [CONTRIBUTING.md](CONTRIBUTING.md).

The relay for strict networks needs two secrets on `vishwa-play`: `TURN_KEY_ID` and `TURN_KEY_API_TOKEN`. They live only in Cloudflare. Never commit them.
