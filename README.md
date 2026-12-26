# solarkitcentral.com

Source of truth for solarkitcentral.com. Every push to `main` deploys to Netlify
from GitHub, the same way elitepropx.com does.

Live site: https://solarkitcentral.com/

## Layout

- `public/` — the published site. Netlify serves this folder directly.
- `tools/mirror.js` — re-pulls the live site into `public/` (only needed if the
  repo ever drifts from production).

## Making a change

Edit files in `public/` and push. Netlify builds nothing and publishes `public/`
as-is, so what is committed is what goes live.

## Notes

- Pretty URLs are on at the site level, so `/products` serves `public/products.html`.
- Pages reference `css/style.css?v=YYYY-MM-DD` and `js/*.js?v=YYYY-MM-DD`. Bump the
  date when you change those files so browsers pick the new version up.
