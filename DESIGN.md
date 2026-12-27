# Design

**Idea:** the home page is a railway timetable for one day. The station clock is the thing people remember.

## Colour (`src/styles/global.css`)

Mist and frost for morning, moss for the afternoon, plum and dusk for evening, night for 22:00. Each section takes its colour from an hour.

Signal red (`#c22e1c`) is for main buttons and the clock's minute hand. In the 3D scene it is also the signal arm. Map stops and markers use moss, plum or blue. Field errors use a darker red.

## Type

- **Cabin**, bold and slightly narrowed: headings, times, buttons, labels. It descends from the lettering tradition of British railway signs.
- **Source Serif 4**: everything you read.
- Times use figures of equal width so the clock doesn't jitter.

## Parts

- `.arm`: the main button, shaped like a signal arm. It lifts on hover.
- `.plain`: the second button. Add `.solid` over a picture.
- `.nameboard`: the enamel sign, used as the logo.
- `.leaf`: one hour's page from the timetable.
- Lines with round stops: the hours, the local guide and the way here.

Corners are gently rounded: `--radius-control` for buttons and fields, `--radius-panel` for panels. Full-width sections and pictures keep straight edges.

Panels over the 3D scene are frosted glass: the hour's colour mixed at 66% over a blurred view, with a thin light rim and a soft shadow. Dark panels also dim what is behind them, so white text always passes AA. People who ask their device for less transparency get solid colour. Everything else sits on solid colour, except the opening title, which has the sky kept clear behind it.

## Motion

Scrolling moves the clock and the camera together, and each hour holds still while its words are on screen. Smoke, mist and birds drift, with a pause button. With reduced motion there is no 3D and nothing animates.
