# Larkrigg Halt

A website for a four-room guesthouse in an old country station. The landing page is a 3D model of the place, and scrolling takes you through one day there, from misty morning to starlight.

**Live:** [larkrigg-halt.web.app](https://larkrigg-halt.web.app)

Built by [Minhajul Hasan](https://minhajhasan.com). A concept project: the guesthouse, its rooms and the places nearby are made up.

![The landing page at 06:40: a stone station in the mist, with a clock and the hours of the day down the side](docs/home-dawn.jpg)

| Night, at the end of the page | Breakfast, on a phone |
|---|---|
| ![The station at 22:00 with its windows lit under the stars](docs/home-night.jpg) | <img src="docs/home-phone.jpg" width="260" alt="Tables laid under the station canopy, with the breakfast times below"> |

## Run it

Needs Node.js 22. There are no accounts, keys or `.env` file.

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Tests dates, prices, clocks and the enquiry rules |
| `npm run build` | Checks types and builds the site |
| `npm run preview` | Serves the built site at http://localhost:4321 |
| `npm run test:browser` | Uses the built site like a visitor: form, filter, keyboard, accessibility, and the versions without 3D. Start `preview` first |
| `npm run render` | Redraws the still pictures from the 3D model |
| `npm run deploy` | Tests, builds and publishes to Firebase Hosting |

The browser tests and `render` use the copy of Chrome on your computer. Set `CHROME_PATH` if it isn't in the usual place on a Mac.

## Where things are

| Path | What it holds |
|---|---|
| `src/config/site.ts` | Name, currency, timezone, 12 or 24-hour clock, miles or km, WhatsApp number |
| `src/data/` | The words: hours of the day, rooms, local guide |
| `src/scene/` | The 3D model: station, land, light for each hour |
| `src/scripts/` | The scrolling day and the enquiry form |
| `tools/render/` | Draws the stills and the four bedrooms |

## Key decisions

- **One model, two uses.** The same code draws the live scene and the still pictures. If a device has no 3D, asks for less motion or data, or can't keep up, it gets the stills, and they match.
- **The page never waits for 3D.** The first picture and all the words arrive first. The model loads afterwards and is built in short bursts, so taps and scrolls still get an answer. That change took blocking time on the home page from 490 ms to 60 ms.
- **The enquiry form is honest.** It checks every answer, then says nothing was sent. WhatsApp opens with the message written and no recipient, because there is no real number.
- **Bedrooms are pictures, not live 3D.** Each blends 72 passes of soft light, which would be too slow in a visitor's browser.

## Built with

Astro, Tailwind CSS, Three.js and TypeScript, hosted on Firebase's free plan. Astro is pinned to 7.4.1 because newer versions refuse to run on Node 22.23.3.

`npm audit` lists warnings for `svgo` and packages it uses. They come with Astro and run only while building, on this project's own files. Nothing from them reaches the site.

## Pictures and fonts

- Every picture is drawn from the 3D model in this repository, and every texture is drawn in code. There are no stock or AI-generated images.
- [Cabin](https://fonts.google.com/specimen/Cabin) and [Source Serif 4](https://fonts.google.com/specimen/Source+Serif+4), both under the SIL Open Font License, served from the site itself.
