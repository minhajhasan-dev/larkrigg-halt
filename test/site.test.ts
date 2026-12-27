import { describe, expect, it } from 'vitest'
import { guide } from '../src/data/guide'
import { rooms } from '../src/data/rooms'
import { addDays, check, nights, todayIn, type Enquiry } from '../src/lib/enquiry'
import { clock, day, distance, money } from '../src/lib/format'

const rules = { today: '2027-03-10', longest: 14, rooms }
const good: Enquiry = { arrive: '2027-03-26', leave: '2027-03-29', guests: 2, room: 'carriage', name: 'Ruth', email: 'ruth@example.com', message: '' }
const wrong = (change: Partial<Enquiry>) => Object.keys(check({ ...good, ...change }, rules))

describe('enquiries', () => {
  it('accepts a good one, with or without a room', () => {
    expect(wrong({})).toEqual([])
    expect(wrong({ room: '', guests: 9 })).toEqual([])
  })
  it('needs dates that exist, from tomorrow, in the right order', () => {
    expect(wrong({ arrive: '' })).toEqual(['arrive'])
    expect(wrong({ arrive: '2027-02-30' })).toEqual(['arrive'])
    expect(wrong({ arrive: '2027-03-10' })).toEqual(['arrive'])
    expect(wrong({ arrive: '2027-03-11' })).toEqual(['leave'])
    expect(wrong({ leave: '2027-03-26' })).toEqual(['leave'])
    expect(wrong({ leave: '2027-04-09' })).toEqual([])
    expect(wrong({ leave: '2027-04-10' })).toEqual(['leave'])
  })
  it('checks guests against the room, or the whole house', () => {
    expect(wrong({ guests: 3 })).toEqual(['guests'])
    expect(wrong({ guests: 3, room: 'booking-office' })).toEqual([])
    expect(wrong({ room: '', guests: 10 })).toEqual(['guests'])
    expect(wrong({ guests: NaN })).toEqual(['guests'])
    expect(wrong({ guests: 1.5 })).toEqual(['guests'])
  })
  it('refuses unknown rooms, blank names, bad emails and very long messages', () => {
    expect(wrong({ room: 'engine-shed' })).toEqual(['room'])
    expect(wrong({ name: '  ' })).toEqual(['name'])
    expect(wrong({ email: 'ruth@example' })).toEqual(['email'])
    expect(wrong({ message: 'a'.repeat(1001) })).toEqual(['message'])
  })
  it('counts nights across a clock change', () => expect(nights('2027-03-27', '2027-03-29')).toBe(2))
  it('adds days across a month end', () => expect(addDays('2027-02-28', 1)).toBe('2027-03-01'))
  it('uses the guesthouse’s date, not the visitor’s', () => {
    const now = new Date('2027-01-05T23:30:00Z')
    expect(todayIn('Europe/London', now)).toBe('2027-01-05')
    expect(todayIn('Australia/Sydney', now)).toBe('2027-01-06')
  })
})

describe('writing things for each market', () => {
  it('times', () => {
    expect(clock('18:30', { locale: 'en-GB', hour12: false })).toBe('18:30')
    expect(clock('18:30', { locale: 'en-US', hour12: true }).replace(/\s/g, ' ')).toBe('6:30 pm')
    expect(clock('00:05', { locale: 'en-US', hour12: true }).replace(/\s/g, ' ')).toBe('12:05 am')
  })
  it('money', () => {
    expect(money(165, { locale: 'en-GB', currency: 'GBP' })).toBe('£165')
    expect(money(165, { locale: 'en-US', currency: 'USD' })).toBe('$165')
  })
  it('distances', () => {
    expect(distance(1)).toBe('1 mile')
    expect(distance(0)).toBe('On site')
    expect(distance(3, 'km')).toBe('4.8 km')
  })
  it('dates have the month as a word', () => expect(day('2027-01-09')).toContain('9 January'))
})

it('the guide runs from nearest to furthest', () => {
  expect(guide.map((p) => p.miles)).toEqual(guide.map((p) => p.miles).toSorted((a, b) => a - b))
})
