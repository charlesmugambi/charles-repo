import { Link } from 'react-router-dom'
import './forbidden.scss'

const Forbidden = ({ onSignOut }) => (
  <main className="forbidden-page">
    <section className="forbidden-card" aria-labelledby="forbidden-title">
      <span className="forbidden-code">403 · RESTRICTED AREA</span>
      <h1 id="forbidden-title">Access forbidden</h1>
      <p>
        This Google account is not authorized to manage the portfolio. Sign out
        and continue with the portfolio owner’s account.
      </p>
      <div className="forbidden-actions">
        <button type="button" onClick={onSignOut}>Sign out</button>
        <Link to="/">Back to the portfolio</Link>
      </div>
    </section>
  </main>
)

export default Forbidden
