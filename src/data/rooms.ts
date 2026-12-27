export type Room = {
  slug: string; name: string; sleeps: number; from: number; bed: string; size: number; bath: string
  short: string; about: string; good: string; imageAlt: string
  /** Where it stands in the drawing of the station, as a share of the width. Used to crop it on phones. */
  at: number
}
export const rooms: Room[] = [
  {
    slug: 'signal-box', name: 'The Signal Box', sleeps: 2, from: 165, bed: 'King-size bed', size: 28, bath: 'Shower room downstairs', at: 7,
    short: 'Windows on every side and the old levers still in their frame.',
    about: 'The signalman could see a train coming from two miles off. You get the same view from bed: the viaduct one way, the fell the other. The levers still pull, though they aren’t connected to anything.',
    good: 'Ten outside steps up, then six inside down to the shower. It has no curtains on the valley side, so you wake with the light.',
    imageAlt: 'A bedroom with windows all round looking onto green hills, a king-size bed, a row of coloured signal levers and a plum armchair',
  },
  {
    slug: 'stationmaster', name: 'The Stationmaster’s Room', sleeps: 2, from: 145, bed: 'King-size bed', size: 24, bath: 'Bathroom with a tub', at: 38,
    short: 'Under the roof of the house, with a desk and a deep bath.',
    about: 'The quietest room, up under the slates. The stationmaster wrote his reports at this window. It’s a good place to write something better.',
    good: 'One flight of indoor stairs. The ceiling slopes, so anyone over six foot will learn where to stand.',
    imageAlt: 'An attic bedroom with pale green walls, mustard curtains, a dark bed with a plum blanket and a writing desk under the slope',
  },
  {
    slug: 'booking-office', name: 'The Booking Office', sleeps: 3, from: 155, bed: 'Super-king bed and a single', size: 32, bath: 'Walk-in shower with a seat', at: 55,
    short: 'Step-free, straight off the platform, with the ticket rack over the bed.',
    about: 'Tickets were sold here for ninety years. The pigeonholes, the counter and the big clock stayed. The queue went.',
    good: 'Step-free from the car park to the shower. It’s beside the kitchen, so you may smell bacon from about half past seven.',
    imageAlt: 'A bedroom with a wooden ticket rack and station clock above the bed, plum panelling and a green armchair by a tall window',
  },
  {
    slug: 'carriage', name: 'The Carriage', sleeps: 2, from: 135, bed: 'Double bed', size: 21, bath: 'Shower room at the end', at: 84.7,
    short: 'A 1920s saloon on the last piece of track. It isn’t going anywhere.',
    about: 'Curved ceiling, brass racks and a window seat for the sunset. We’ve kept everything that rattled and fixed it so it doesn’t.',
    good: 'Three steps up and a narrow door. It’s heated and snug, but you’ll hear rain on the roof. Most people ask for that.',
    imageAlt: 'The inside of a railway carriage at sunset, with a curved ribbed ceiling, a green seat by the window and a bed at the far end',
  },
]
