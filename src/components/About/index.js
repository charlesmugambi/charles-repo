import { useEffect, useState } from 'react'
import {
  faGitAlt,
  faJava,
  faJsSquare,
  faNodeJs,
  faPython,
  faReact,
} from '@fortawesome/free-brands-svg-icons'
import { faDatabase } from '@fortawesome/free-solid-svg-icons'
import Loader from 'react-loaders'
import AnimatedLetters from '../AnimatedLetters'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import './index.scss'

const About = () => {
  const [letterClass, setLetterClass] = useState('text-animate')

  useEffect(() => {
    const timer = setTimeout(() => {
      setLetterClass('text-animate-hover')
    }, 3000)

    return () => clearTimeout(timer)
  }, [])

  return (
    <>
      <div className="container about-page">
        <div className="text-zone">
          <h1>
            <AnimatedLetters
              letterClass={letterClass}
              strArray={['A', 'b', 'o', 'u', 't', ' ', 'm', 'e']}
              idx={15}
            />
          </h1>
          <p>
            I’m Charles Micheni, a Nairobi-based fullstack developer who builds
            reliable web applications from database and API design through to
            responsive user interfaces. I work with Python, Django, Node.js,
            Java, Spring Boot, React, and Next.js.
          </p>
          <p>
            Recently, I’ve worked on an offline-ready clinical management SaaS
            and a museum catalog platform. My experience also includes
            e-commerce systems, REST APIs, payment integrations, workflow
            automation, and performance optimization.
          </p>
          <p>
            I hold a BSc in Computer Science from Meru University of Science
            and Technology and a Web Development certificate from Moringa
            School. I enjoy collaborating across teams and turning practical
            problems into maintainable software.
          </p>
          <p className="about-contact">
            <a href="mailto:charlesmugambi100@gmail.com">Get in touch</a>
            {' · '}
            <a
              href="https://www.linkedin.com/in/charles-micheni"
              target="_blank"
              rel="noreferrer"
            >
              LinkedIn
            </a>
          </p>
        </div>

        <div className="stage-cube-cont">
          <div className="cubespinner">
            <div className="face1">
              <FontAwesomeIcon icon={faJava} color="#f89820" />
            </div>
            <div className="face2">
              <FontAwesomeIcon icon={faPython} color="#3776ab" />
            </div>
            <div className="face3">
              <FontAwesomeIcon icon={faDatabase} color="#40c0e7" />
            </div>
            <div className="face4">
              <FontAwesomeIcon icon={faReact} color="#5ED4F4" />
            </div>
            <div className="face5">
              <FontAwesomeIcon icon={faNodeJs} color="#68a063" />
            </div>
            <div className="face6">
              <FontAwesomeIcon icon={faGitAlt} color="#f05032" />
            </div>
          </div>
        </div>
      </div>
      <Loader type="pacman" />
    </>
  )
}

export default About
