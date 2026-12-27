import { addDays, check, nights, todayIn, type Enquiry, type Field } from '../lib/enquiry'
import { day } from '../lib/format'

const form = document.querySelector<HTMLFormElement>('[data-form]')!
const settings = JSON.parse(form.dataset.settings!) as { name: string; timezone: string; locale: string; longest: number; whatsapp: string; rooms: { slug: string; name: string; sleeps: number }[] }
const find = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!
const input = (name: string) => form.elements.namedItem(name) as HTMLInputElement
const today = todayIn(settings.timezone)
const rules = { today, longest: settings.longest, rooms: settings.rooms }
const fields: Field[] = ['arrive', 'leave', 'room', 'guests', 'name', 'email', 'message']

function read(): Enquiry {
  const f = new FormData(form), text = (k: string) => String(f.get(k) ?? '')
  return { arrive: text('arrive'), leave: text('leave'), guests: Number(text('guests') || NaN), room: text('room'), name: text('name'), email: text('email'), message: text('message') }
}
const roomName = (slug: string) => settings.rooms.find((r) => r.slug === slug)?.name

/** Shows what is wrong beside each field, or clears it. */
function show(wrong: Partial<Record<Field, string>>, only?: Field) {
  for (const k of only ? [only] : fields) {
    find(`#${k}-wrong`).textContent = wrong[k] ?? ''
    if (wrong[k]) input(k).setAttribute('aria-invalid', 'true')
    else input(k).removeAttribute('aria-invalid')
  }
}

// Coming from a room's page, that room is already chosen.
const asked = new URLSearchParams(location.search).get('room')
if (asked && roomName(asked)) input('room').value = asked
input('arrive').min = addDays(today, 1)
input('leave').min = addDays(today, 2)

form.addEventListener('input', (e) => {
  const name = (e.target as HTMLInputElement).name as Field, now = read()
  if (name === 'arrive' && now.arrive > today) {
    input('leave').min = addDays(now.arrive, 1)
    if (!now.leave || now.leave <= now.arrive) input('leave').value = addDays(now.arrive, 2)
  }
  // Someone fixing a mistake sees it clear at once, but nobody is told off while still typing.
  const wrong = check(read(), rules)
  for (const k of fields) if (input(k).hasAttribute('aria-invalid') && !wrong[k]) show(wrong, k)
  if (!fields.some((k) => input(k).hasAttribute('aria-invalid'))) find('[data-summary]').textContent = ''
  link()
})

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const now = read(), wrong = check(now, rules), first = fields.find((k) => wrong[k])
  show(wrong)
  const n = Object.keys(wrong).length
  find('[data-summary]').textContent = n ? `${n === 1 ? 'One answer needs' : `${n} answers need`} another look.` : ''
  if (first) return input(first).focus()

  const stay = nights(now.arrive, now.leave)
  find('[data-thanks]').textContent = `Thanks, ${now.name.trim().split(/\s+/)[0]}`
  const rows: [string, string][] = [
    ['Arriving', day(now.arrive, settings.locale)], ['Leaving', `${day(now.leave, settings.locale)}, after ${stay} ${stay === 1 ? 'night' : 'nights'}`],
    ['Room', roomName(now.room) ?? 'No preference'], ['Guests', String(now.guests)], ['Reply to', now.email.trim()], ...(now.message.trim() ? [['Message', now.message.trim()] as [string, string]] : []),
  ]
  find('[data-answers]').replaceChildren(...rows.map(([k, v]) => {
    const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd')
    row.className = 'flex gap-4 border-t border-current/35 py-2.5'
    dt.className = 'w-28 shrink-0 font-bold'; dd.className = 'min-w-0 [overflow-wrap:anywhere]'
    dt.textContent = k; dd.textContent = v
    row.append(dt, dd)
    return row
  }))
  swap(true)
  find('[data-thanks]').focus()
})
function swap(done: boolean) {
  find('[data-asking]').hidden = done
  find('[data-asked]').hidden = !done
  scrollTo({ top: 0, behavior: 'instant' })
}
find('[data-again]').addEventListener('click', () => { swap(false); input('arrive').focus() })

/** Keeps the WhatsApp message in step with the form. */
function link() {
  const { arrive, leave, guests, room, name } = read(), when = arrive && leave ? ` from ${day(arrive, settings.locale)} to ${day(leave, settings.locale)}` : ''
  const text = `Hello ${settings.name}. Do you have ${roomName(room) ?? 'a room'} free${when}${guests ? ` for ${guests}` : ''}?${name.trim() ? ` Thanks, ${name.trim()}` : ''}`
  find<HTMLAnchorElement>('[data-whatsapp]').href = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(text)}`
}
link()
