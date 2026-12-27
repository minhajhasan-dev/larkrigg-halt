export type Hour = { id: string; time: string; still: 'dawn' | 'breakfast' | 'walk' | 'fire' | 'night'; alt: string; title: string; text: string; rows: [time: string, what: string][] }
export const day: Hour[] = [
  { id: 'first-light', time: '06:40', still: 'dawn', alt: 'A small stone railway station at first light, with mist on the fells behind it', title: 'Larkrigg Halt', text: '', rows: [] },
  {
    id: 'breakfast', time: '08:30', still: 'breakfast', alt: 'Tables laid for breakfast under the station canopy', title: 'Breakfast on the platform',
    text: 'Tables go out under the canopy when it’s dry, and by the stove when it isn’t. Eggs come from the farm up the lane.',
    rows: [['07:30', 'Kettle on'], ['08:00', 'Breakfast starts'], ['10:00', 'Last toast']],
  },
  {
    id: 'walk', time: '14:00', still: 'walk', alt: 'The old railway line running past the signal box towards a stone viaduct', title: 'Follow the old line',
    text: 'The rails stop at the signal box. The path carries on across the viaduct, flat all the way, to a pub with a fire.',
    rows: [['14:00', 'Leave the platform'], ['14:15', 'Over the viaduct'], ['15:20', 'The Drovers, Thornby Bridge']],
  },
  {
    id: 'fire', time: '18:30', still: 'fire', alt: 'The station at sunset with every window lit and smoke from the chimney', title: 'The fire’s lit',
    text: 'Boots off in the porch. There’s a shelf of maps, a cupboard of games and an honesty bar in the old lamp room.',
    rows: [['17:00', 'Stove lit'], ['18:30', 'Soup and bread, if you’d like it'], ['21:30', 'Help yourself']],
  },
  {
    id: 'night', time: '22:00', still: 'night', alt: 'The station at night under a sky full of stars', title: 'Lamps down, stars out',
    text: 'The nearest street light is six miles away. We turn the platform lamps down at ten, and on a clear night you can see why.',
    rows: [['22:00', 'Lamps down'], ['22:10', 'Eyes adjust'], ['06:40', 'Do it all again']],
  },
]
