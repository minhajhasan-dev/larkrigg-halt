# Case study: a guesthouse you can see before you book

A portfolio project by Minhajul Hasan. Larkrigg Halt, its rooms and its prices are invented.

[See it live](https://larkrigg-halt.web.app).

## The problem

People choose a small guesthouse for how it feels to be there. Most guesthouse websites show a slideshow and a booking button. The things guests need to know, such as the steps, the smell of bacon or the weak phone signal, come out later.

## What I built

- A landing page set over one day. As you scroll, a station clock moves from 06:40 to 22:00, and a 3D model of the station goes from mist to breakfast, sunset and stars.
- Four rooms, each with its price, its size and an honest "before you choose it" note.
- A local guide drawn as a railway line, nearest place first, with a filter for rainy days.
- An enquiry form that explains mistakes beside the answer, and a WhatsApp message that writes itself.
- One settings file for the name, currency, timezone, clock and distances, so the design could serve a guesthouse in Vermont as well as one in Yorkshire.

## One hard decision

3D pages are often slow, and an owner's customers are on phones. I wanted the scene without the wait.

So the page is complete before any 3D loads: the words, the buttons and a still picture come first. The model is built afterwards, in short bursts that leave room for taps and scrolls. The still pictures come from the same model, so a phone that can't run it shows the same place.

On Google's Lighthouse mobile test, the live home page scores 99 for speed and 100 for accessibility, best practice and search. The other pages score 100 throughout. (27 December 2026)

## What is provisional

- The pictures are drawn, not photographed. A real guesthouse would need photos of its rooms.
- Enquiries aren't sent anywhere. A real site would email the owner.
- There is no live availability or payment.
