/** Which drawing (components/ServiceArt.jsx) and which --tint colour goes with a kind of service. */
const SERVICES = [
  // "AC repair" would otherwise count as a repair.
  ['cooling', 'sky', /\bac\b|air.?con|cooling/i],
  ['tap', 'sky', /plumb|repair|handyman|carpent/i],
  ['bulb', 'sun', /electric/i],
  ['bucket', 'pink', /clean|maid|laundry/i],
  ['pizza', 'peach', /pizza/i],
  ['bowl', 'peach', /food|burger|restaurant|biryani|cafe|coffee|bakery/i],
  ['scissors', 'lilac', /barber|salon|hair|beauty/i],
  ['car', 'pink', /mechanic|\bcar\b|tyre|tire/i],
  ['medicine', 'leaf', /pharmac|medic/i],
  ['basket', 'leaf', /grocer|supermarket/i],
]

export function describeService(service) {
  const [drawing, tint] = SERVICES.find(([, , pattern]) => pattern.test(service)) ?? ['shop', 'peach']
  return { drawing, tint }
}
