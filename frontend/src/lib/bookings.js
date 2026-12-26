export const STATUS = {
  pending: { label: 'Waiting for a reply', tone: 'waiting', step: 0 },
  confirmed: { label: 'Confirmed', tone: 'good', step: 1 },
  completed: { label: 'Done', tone: 'quiet', step: 2 },
  cancelled: { label: 'Cancelled', tone: 'quiet', step: -1 },
}
export const STEPS = ['Request sent', 'Confirmed', 'Done']

export const isOpen = (status) => status === 'pending' || status === 'confirmed'

/** A question from the business matters more than the status, so it replaces the label. */
export function describeStatus({ status, needsReply }) {
  if (needsReply && isOpen(status)) return { label: 'Needs your answer', tone: 'attention' }
  return STATUS[status] ?? { label: status, tone: 'quiet' }
}

/** Shown before booking. MODE_NOTE is the same fact afterwards. */
export const MODE_WARNING = {
  simulated: 'This is a demo. A simulated business will reply, and nobody real is contacted.',
  test: 'This is a test. Messages go to RabbitaAI’s own WhatsApp number, not to the business.',
}
export const MODE_NOTE = {
  simulated: 'This is a demo booking. A simulated business is replying, and nobody real was contacted.',
  test: 'This is a test booking. Messages go to RabbitaAI’s own test phone, not to the business.',
}

/** Who has to answer next. In a test that is the person holding the test phone, so it says so. */
export const waitingText = ({ messagingMode, provider }) =>
  messagingMode === 'test'
    ? 'Waiting for an answer from the test phone. Reply to the message there on WhatsApp.'
    : `Waiting to hear back from ${provider.name}`
