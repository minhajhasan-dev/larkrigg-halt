/** The enquiry form's rules, kept apart from the page so they can be tested and later reused on a server. */
export type Enquiry = { arrive: string; leave: string; guests: number; room: string; name: string; email: string; message: string }
export type Field = keyof Enquiry
type Room = { slug: string; name: string; sleeps: number }
export type Rules = { today: string; longest: number; rooms: Room[] }

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00Z`)) && new Date(`${v}T00:00Z`).toISOString().startsWith(v)

export const nights = (arrive: string, leave: string) => Math.round((Date.parse(`${leave}T00:00Z`) - Date.parse(`${arrive}T00:00Z`)) / 86_400_000)
export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
/** Today's date where the guesthouse is, whatever the visitor's own clock says. */
export const todayIn = (timezone: string, now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

/** What needs fixing, in words, by field. An empty object means the enquiry is ready. */
export function check(e: Enquiry, { today, longest, rooms }: Rules) {
  const wrong: Partial<Record<Field, string>> = {}
  if (!isDate(e.arrive)) wrong.arrive = 'Choose the day you’d like to arrive.'
  else if (e.arrive <= today) wrong.arrive = 'Choose a day from tomorrow onwards.'
  if (!isDate(e.leave)) wrong.leave = 'Choose the day you’d like to leave.'
  else if (isDate(e.arrive) && e.leave <= e.arrive) wrong.leave = 'Choose a day after you arrive.'
  else if (!wrong.arrive && nights(e.arrive, e.leave) > longest) wrong.leave = `The longest stay is ${longest} nights. Choose an earlier day.`
  const room = rooms.find((r) => r.slug === e.room)
  const most = room?.sleeps ?? rooms.reduce((n, r) => n + r.sleeps, 0)
  if (!Number.isInteger(e.guests) || e.guests < 1) wrong.guests = 'Say how many of you are coming.'
  else if (e.guests > most) wrong.guests = room ? `${room.name} sleeps ${room.sleeps}. Choose fewer guests or another room.` : `We sleep ${most} in all. Choose fewer guests.`
  if (e.room && !room) wrong.room = 'Choose a room from the list.'
  if (!e.name.trim()) wrong.name = 'Tell us your name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.email.trim())) wrong.email = 'Check your email address, like name@example.com.'
  if (e.message.length > 1000) wrong.message = 'Keep your message under 1,000 characters.'
  return wrong
}
