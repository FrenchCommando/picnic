# Pixel Picnic

A single-file canvas game, live at https://picnic.http.nyc. Plain HTML with one inline `<style>` and one inline `<script>`, no build step, no backend.

## Layout

```
site/index.html         the whole game
deploy/Dockerfile       nginx:alpine serving site/
deploy/nginx.conf       inner nginx: CSP, caching, /healthz
deploy/edge-picnic.conf host nginx server block for picnic.http.nyc
test/csp.test.mjs       checks the CSP hashes match the inline blocks
```

## CSP hashes

`deploy/nginx.conf` allows the inline script and style by sha256 hash. After editing either block in `site/index.html`, run `npm test`: a failure names the hash to put in `script-src` or `style-src`. CI runs the same test before deploying, so a stale hash blocks the deploy instead of blanking the page.

## Develop

```sh
npm test          # Node 22+
npm run serve     # http://localhost:8080 (no CSP locally)
```

## Deploy

Push to `main` (or run the "Deploy app to Pi" workflow in pi-deploy with `picnic`). CI runs the tests, then sends a `repository_dispatch` to `FrenchCommando/pi-deploy`; its runner on the Pi pulls `/home/frenchcommando/picnic`, runs `docker compose build && up -d`, and checks `picnic.http.nyc` answers 200. The container publishes `127.0.0.1:3060`; the host nginx (`deploy/edge-picnic.conf`) terminates TLS and proxies to it.

Manual fallback on the Pi:

```sh
cd ~/picnic && git pull && docker compose up -d --build
```
