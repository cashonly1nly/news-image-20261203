# Thursday, 3 December 2026 — in one image

A code-drawn newspaper front page summing up the world's news of
Thursday 3 December 2026. `main.ts` (Node 22, standard library only)
draws a 1024×1024 PNG with a software rasterizer and a built-in
bitmap font — no network, no randomness, no system fonts — and writes
it to `/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR/entry.png`).
Two runs write byte-identical files.

## Stories covered

- **Lead — Beijing:** Kim Jong Un heads home after his first state
  visit to China, pledging closer ties with Xi Jinping.
- **Hong Kong:** the death toll in the Wang Fuk Court tower fire
  reaches 159, the city's worst blaze in decades.
- **Washington:** the Senate unanimously passes the Epstein Files
  Transparency Act II, sending it to President Trump.
- **Washington / Damascus:** Trump authorises US military aid to
  Syria, the latest step toward normalising ties.
- **Middle East:** Lebanon and Israel hold their first direct talks
  in decades.
- **Also in brief:** the US halts immigration applications for 19
  nations; Ukraine seeks air defences as 60 Patriots await U.S.
  approval; the US Supreme Court is
  split over assault-weapons bans; OpenAI and SpaceX agree to bring
  OpenAI models to Grok Build; the dollar hits a 21-month high.

Sources are listed in `NEWS_SOURCES.md`.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## make.fun

[![make.fun · news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/cashonly1nly/news-image-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/cashonly1nly/news-image-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)

Bounty: https://make.fun/bounty/news-image-20261203
