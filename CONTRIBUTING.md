# Contributing

1. Make a branch: `git checkout -b my-change`
2. Run `npm run dev` and try it at phone size. For a game, open the link in two different browsers.
3. Run `npm test`.
4. Push and open a pull request against `main`.

Merging into `main` publishes to vishwa.cc, so only merge what's ready for visitors.

## House rules

- Never show players how they're connected (no "connected through Cloudflare" text).
- Buttons, menus, dialogs, tabs and inputs come from [Base UI](https://base-ui.com), not hand-made or browser defaults.
- Pool shots are worked out separately in each browser and must match exactly. The physics may only use `+ - * /` and `Math.sqrt`, never `sin`, `cos` or random numbers.
- In two-player games the audience writes comments and the players don't chat. Players can turn on voice and video, which start off, send nothing until the other player joins, and are never sent to the audience. The one exception is a player's own stream page (for OBS), which needs a secret key and shows each player's camera and voice only if that player agreed.
- Everything has to work on a 320px wide phone.
- Show the loading screen until a page is ready.
- The विश्व logo stays in Rozha One.

## Adding a two-player board game

Write a rule engine with the same shape as `checkers()` in `play/src/app.js.txt` (`turn`, `get`, `moves`, `move`, `winner`). Add its name to `BOARDS`, `GAMES` and the `Home` screen, and test the rules in `tests/`.
