/**
 * Building the model takes a few hundred milliseconds on a phone. Long loops call this as they go,
 * so the page gets a turn to answer taps and scrolls every few milliseconds.
 */
const share = 6
let since = 0
export async function takeTurns() {
  if (performance.now() - since < share) return
  await new Promise<void>((ok) => setTimeout(ok))
  since = performance.now()
}
