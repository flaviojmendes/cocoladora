# Frontend


## Pré Requisitos

Para executar esse projeto, você precisa ter instalado em sua máquina:

- [Node.js](https://nodejs.org/en/)
- [Yarn](https://yarnpkg.com/)

## Configurações

Esse boilerplate possui o Google Analytics e Auth0 pré configurados. Basta atualizar as seguintes variáveis do arquivo `.env`:

```
VITE_GOOGLE_ANALYTICS_ID=<GOOGLE_ANALYTICS_TAG_GA4>
VITE_AUTH0_DOMAIN=<SEU_DOMINIO_DO AUTH0>
VITE_AUTH0_CLIENT_ID=<CLIENT_ID>
VITE_AUTH0_AUDIENCE=<AUDIENCE>
```

## Personalização


## Como rodar

Primeiro, instale as dependências:

```bash
yarn
```

Depois, rode o servidor em modo de desenvolvimento:

```bash
yarn dev
```

## Como rodar com Docker

## Pagamentos dos pixels

A porta de pixels usa Stripe Checkout. Configure estas variáveis na Vercel:

```bash
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

No Stripe, crie um webhook apontando para:

```text
https://cocoladora.com/api/stripe-webhook
```

Eventos necessários:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`

Para testar localmente:

```bash
vercel dev
stripe listen --forward-to localhost:3000/api/stripe-webhook
```

O lance é recebido pela Cocoladora. Ao cobrir uma área, o dono anterior perde os pixels e não
recebe repasse.

## Toilet radar

Open **Find a toilet** on localhost or HTTPS. The dialog requests high-accuracy GPS
and a screen wake lock while visible. Closing it releases both. It uses absolute
compass readings when available, then GPS course while moving, then north up.
The radar overlays the live position and destination on OpenStreetMap
tiles, rotating and zooming to keep both visible. The dashed line shows
straight-line displacement within 3 km. The walking button
passes the selected destination to Google Maps for street routing.

Search sends a neighbourhood centre rounded to two decimal degrees to
[Overpass](https://overpass.private.coffee/) and falls back to
[Photon](https://photon.komoot.io/) if the request fails. Both use
[OpenStreetMap](https://www.openstreetmap.org/copyright). To use your own
CORS-enabled Overpass interpreter, set VITE_OVERPASS_URL at build time.
Successful full searches are cached in memory for five minutes. The app also
uses community-rated places and a December 2026 snapshot of the
[Dublin City Council directory](https://www.dublincity.ie/find/public-toilet).
The snapshot includes names, coordinates and detail links, omitting a conflicting
Finglas Library pin. Check the directory periodically for changes.
Missing fees and access remain unknown. Published hours do not confirm live availability.

Run the geometry, classification and navigation tests with
`node --test tests/radar.test.mjs` (Node 22.18+).
