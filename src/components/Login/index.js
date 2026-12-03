import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faGoogle } from '@fortawesome/free-brands-svg-icons'
import { signInWithGoogle } from '../../firebase'
import LogoC from '../../assets/images/logo-c.svg'
import './index.scss'

const Login = () => {
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const handleSignIn = async () => {
    setIsSigningIn(true)
    setErrorMessage('')

    try {
      await signInWithGoogle()
    } catch (error) {
      if (error.code === 'auth/popup-closed-by-user') {
        setErrorMessage('The Google sign-in window was closed before you finished.')
      } else {
        setErrorMessage('Google sign-in could not finish. Close the sign-in window and try again.')
      }
    } finally {
      setIsSigningIn(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand-mark">
          <img src={LogoC} alt="" />
        </div>
        <p className="login-kicker">Portfolio manager</p>
        <h1 id="login-title">Welcome back</h1>
        <p className="login-description">
          Sign in to add projects and update the skills shown on your portfolio.
        </p>

        <div className="login-divider" aria-hidden="true"><span>YOUR WORKSPACE</span></div>

        <button
          className="google-signin-button"
          type="button"
          onClick={handleSignIn}
          disabled={isSigningIn}
        >
          {isSigningIn ? (
            <span className="signin-spinner" aria-hidden="true" />
          ) : (
            <FontAwesomeIcon className="google-icon" icon={faGoogle} aria-hidden="true" />
          )}
          <span>{isSigningIn ? 'Connecting to Google…' : 'Continue with Google'}</span>
        </button>

        {errorMessage && <p className="login-error" role="alert">{errorMessage}</p>}
        <p className="login-footnote">Secure sign-in handled by Google.</p>
      </section>
    </main>
  )
}

export default Login
