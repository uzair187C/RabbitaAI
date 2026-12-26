/** Which picture (components/ServiceArt.jsx) and which --tint colour goes with a kind of service. */
const SERVICES = [
  // "AC repair" would otherwise count as a repair, and "car mechanic" too.
  ['cooling', 'sky', /\bac\b|air.?con|cooling/i],
  ['car', 'pink', /mechanic|\bcar\b|tyre|tire/i],
  ['plumbing', 'sky', /plumb/i],
  ['electrical', 'lilac', /electric/i],
  ['repair', 'peach', /repair|handyman|carpent/i],
  ['cleaning', 'sun', /clean|maid|laundry/i],
  ['pizza', 'peach', /pizza/i],
  ['food', 'pink', /food|burger|restaurant|biryani|cafe|coffee|bakery/i],
  ['barber', 'leaf', /barber|salon|hair|beauty/i],
  ['pharmacy', 'leaf', /pharmac|medic/i],
  ['groceries', 'peach', /grocer|supermarket/i],
]

export function describeService(service) {
  const [picture, tint] = SERVICES.find(([, , pattern]) => pattern.test(service)) ?? ['shop', 'peach']
  return { picture, tint }
}
