/*
 * Everything that changes from one guesthouse to the next.
 * Another owner's site starts here: name, money, clock, distances and how people get in touch.
 */
export const site = {
  name: 'Larkrigg Halt',
  description: 'Four rooms in an old country railway station in the north of England. A concept guesthouse website by Minhajul Hasan.',
  /** Decides how money, dates and numbers are written: en-GB, en-US, en-IE, en-AU, en-CA… */
  locale: 'en-GB',
  currency: 'GBP',
  /** The guesthouse's own clock. "Tomorrow" on the enquiry form means tomorrow here. */
  timezone: 'Europe/London',
  hour12: false,
  distance: 'miles' as 'miles' | 'km',
  /**
   * WhatsApp number, digits only with the country code. Empty because the guesthouse is made up:
   * the visitor then picks who to send the message to.
   */
  whatsapp: '',
  maker: { name: 'Minhajul Hasan', url: 'https://minhajhasan.com' },
  checkIn: '15:00',
  checkOut: '10:30',
  longestStay: 14,
} as const
