import { Street } from './Street'

/** For pages with nothing to show. `children` are the buttons that lead somewhere useful. */
export const Empty = ({ heading: Heading = 'h1', title, text, children }) => (
  <div className="empty">
    <div className="empty-text">
      <Heading>{title}</Heading>
      <p>{text}</p>
      <div className="button-row">{children}</div>
    </div>
    <Street />
  </div>
)
