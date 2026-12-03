# Remote Rights

Movie night with friends, without the fight over who holds the remote.

## How a movie night works

1. **Fill your watchlist.** Import your IMDb watchlist or a list as CSV, or search for movies. Star the ones you can't wait to see.
2. **Plan a night.** Invite a friend to a session on Friday, Saturday, or both. The app knows whose turn it is to pick.
3. **Deal three.** The picker deals 3 movies from their watchlist, either hand-picked or drawn at random.
4. **Play the Joker, or don't.** The other person picks one. If none of them work, they lay their one Joker on the worst movie, it gets swapped, and then they have to choose.
5. **Watch it.** The movie leaves both watchlists and goes into both people's history, and next time the turn passes to the other person.

Movies only for now. It runs as an installable web app with push notifications, and you host it yourself.

## Run it locally

Needs Node 24 and pnpm.

```sh
cp .env.example .env   # set BETTER_AUTH_SECRET and OWNER_EMAIL
pnpm install
pnpm dev
```

`TMDB_TOKEN=fixtures` serves a few built-in movies, so it works offline without a TMDB key. Sign in at http://localhost:5173 with your `OWNER_EMAIL`. Without SMTP settings, the sign-in link is printed in the console and saved in `data/outbox/`.

To try a movie night without the invite flow, run `pnpm seed`. It adds a second account, `friend@example.com` (Jarka), links it to your `OWNER_EMAIL`, and fills both watchlists. Sign in as each one in a separate browser profile, for example a normal window and a private one.

`pnpm check`, `pnpm test` and `pnpm build` are what CI runs.

## Self-hosting

The production setup is a small VPS running Docker Compose (`compose.yaml`):

- **app**: the image GitHub Actions builds and pushes to GHCR on every push to `main`.
- **cloudflared**: a Cloudflare Tunnel, so the VPS publishes no ports. Point the tunnel's public hostname at `http://app:3000`.
- **litestream**: continuous SQLite backup to Cloudflare R2. On a fresh server, `litestream-restore` pulls the database back before the app starts.

To set it up:

1. On the VPS, put `compose.yaml`, `litestream.yml` and a filled-in `.env` (from `.env.example`) in one folder, then run `docker compose up -d`.
2. Sign in with `OWNER_EMAIL`. Everyone else joins through an invite link.
3. For deploys on push, add these repository secrets: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_FINGERPRINT`, and optionally `VPS_PORT` and `DEPLOY_PATH`. Without `VPS_HOST` the deploy step is skipped.

Magic-link email goes over SMTP (Resend's free tier works). Push notifications need a VAPID key pair (`pnpm dlx web-push generate-vapid-keys`).

## License

[MIT](LICENSE)

Movie data and images come from [TMDB](https://www.themoviedb.org/). Streaming availability comes from [JustWatch](https://www.justwatch.com/). This product uses the TMDB API but is not endorsed or certified by TMDB.
