export type Kind = 'walk' | 'food' | 'rain'
export const kinds: Record<Kind, string> = { walk: 'Walks', food: 'Food and drink', rain: 'Rainy days' }
export type Place = { name: string; miles: number; kind: Kind; how: string; text: string; tip?: string }
/** Every place here is made up, like the guesthouse. */
const places: Place[] = [
  { name: 'The lamp room', miles: 0, kind: 'rain', how: 'Off the platform', text: 'Maps, board games and an honesty bar in the room where the signal lamps were filled.', tip: 'The jigsaw has all its pieces. We counted.' },
  { name: 'Larkrigg Viaduct', miles: 0.8, kind: 'walk', how: '15 minutes on foot, flat', text: 'Eight arches over the beck. The path across is wide and railed, and fine for a pushchair.', tip: 'Best an hour before sunset, looking west.' },
  { name: 'High Larkrigg Farm', miles: 1.2, kind: 'food', how: '25 minutes on foot, uphill', text: 'A table at the farm gate with eggs, damson jam and a tin for the money.', tip: 'Bring coins. The tin doesn’t take cards.' },
  { name: 'The Drovers, Thornby Bridge', miles: 3, kind: 'food', how: '1 hour 20 minutes along the old line', text: 'Pies, a fire and dogs asleep in the way. The last mile follows the river.', tip: 'Book on a Friday. The kitchen shuts at half past eight.' },
  { name: 'Hollin Fell', miles: 4.5, kind: 'walk', how: '3 hours there and back, steep', text: 'Straight up behind the station, then a mile of easy ridge with the whole valley below.', tip: 'Take a paper map. There’s no signal past the second wall.' },
  { name: 'Thornby Bridge Bakery', miles: 5, kind: 'food', how: '12 minutes by car', text: 'Sourdough, curd tarts and the only proper coffee for miles.', tip: 'Gone by eleven on Saturdays.' },
  { name: 'Weaver’s Mill', miles: 7, kind: 'rain', how: '15 minutes by car', text: 'A working water mill with looms you can try and a warm tea room upstairs.', tip: 'The looms run at eleven and two.' },
  { name: 'Sallow Tarn', miles: 8, kind: 'walk', how: '20 minutes by car, then 40 on foot', text: 'A round, dark tarn with a path all the way round. Cold enough to talk about for years.', tip: 'Swim from the shingle, not the reeds.' },
  { name: 'The Regal, Harrowdale', miles: 14, kind: 'rain', how: '35 minutes by car', text: 'A one-screen cinema from 1934 with velvet seats and an interval.', tip: 'The balcony costs a little more and is worth it.' },
]
export const guide = places.sort((a, b) => a.miles - b.miles)
