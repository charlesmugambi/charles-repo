import { useEffect, useState } from 'react'
import Loader from 'react-loaders'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import { useRef } from 'react'
import emailjs from '@emailjs/browser'
import AnimatedLetters from '../AnimatedLetters'
import './index.scss'

const CONTACT_EMAIL = 'charlesmugambi100@gmail.com'
const emailServiceId = process.env.REACT_APP_EMAILJS_SERVICE_ID
const emailTemplateId = process.env.REACT_APP_EMAILJS_TEMPLATE_ID
const emailPublicKey = process.env.REACT_APP_EMAILJS_PUBLIC_KEY

const Contact = () => {
  const [letterClass, setLetterClass] = useState('text-animate')
  const [isSending, setIsSending] = useState(false)
  const [submissionStatus, setSubmissionStatus] = useState('')
  const [emailFallback, setEmailFallback] = useState('')
  const form = useRef()

  useEffect(() => {
    const timer = setTimeout(() => {
      setLetterClass('text-animate-hover')
    }, 3000)

    return () => clearTimeout(timer)
  }, [])

  const sendEmail = async (e) => {
    e.preventDefault()
    setEmailFallback('')
    setSubmissionStatus('')

    const formData = new FormData(form.current)
    const subject = formData.get('subject') || 'Portfolio contact'
    const body = [
      `Name: ${formData.get('name') || ''}`,
      `Email: ${formData.get('email') || ''}`,
      '',
      formData.get('message') || '',
    ].join('\n')
    const fallback = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

    if (!emailServiceId || !emailTemplateId || !emailPublicKey) {
      setEmailFallback(fallback)
      setSubmissionStatus('Email delivery is not configured yet. Use the direct email option below to send this message.')
      return
    }

    setIsSending(true)
    try {
      await emailjs.sendForm(emailServiceId, emailTemplateId, form.current, emailPublicKey)
      setSubmissionStatus('Message sent successfully. Thank you for reaching out.')
      form.current.reset()
    } catch {
      setEmailFallback(fallback)
      setSubmissionStatus('The message could not be sent through the contact service. Use the direct email option below or try again.')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <>
      <div className="container contact-page">
        <div className="text-zone">
          <h1>
            <AnimatedLetters
              letterClass={letterClass}
              strArray={['C', 'o', 'n', 't', 'a', 'c', 't', ' ', 'm', 'e']}
              idx={15}
            />
          </h1>
          <p>
            I am interested in freelance opportunities - especially on ambitious
            or large projects. However, if you have any other requests or
            questions, don't hesitate to contact me using below form either.
          </p>
          <div className="contact-form">
          <form ref={form} onSubmit={sendEmail}>
              <ul>
                <li className="half">
                  <input placeholder="Name" type="text" name="name" autoComplete="name" required />
                </li>
                <li className="half">
                  <input
                    placeholder="Email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                  />
                </li>
                <li>
                  <input
                    placeholder="Subject"
                    type="text"
                    name="subject"
                    required
                  />
                </li>
                <li>
                  <textarea
                    placeholder="Message"
                    name="message"
                    required
                  ></textarea>
                </li>
                <li>
                  <button type="submit" className="flat-button" disabled={isSending}>
                    {isSending ? 'SENDING…' : 'SEND'}
                  </button>
                </li>
              </ul>
            {submissionStatus && (
              <p className="submission-status" role="status" aria-live="polite">
                {submissionStatus}{' '}
                {emailFallback && <a href={emailFallback}>Open email app</a>}
              </p>
            )}
            </form>
          </div>
        </div>
        <div className="info-map">
          Charles Micheni,
          <br />
          Nairobi, Kenya,
          <br />
          <br />
          +254 717 070 795 <br />
          <br />
          <span>{CONTACT_EMAIL}</span>
        </div>
        <div className="map-wrap">
          <MapContainer center={[ -1.286389, 36.817223 ]} zoom={13}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Marker position={[-1.286389, 36.817223]}>
              <Popup>Nairobi, Kenya</Popup>
            </Marker>
          </MapContainer>
        </div>
      </div>
      <Loader type="pacman" />
    </>
  )
}

export default Contact
