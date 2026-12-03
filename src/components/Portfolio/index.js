import { useEffect, useState } from 'react'
import Loader from 'react-loaders'
import { collection, getDocs } from 'firebase/firestore'
import { faGithub, faLinkedin } from '@fortawesome/free-brands-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import AnimatedLetters from '../AnimatedLetters'
import { db } from '../../firebase'
import './index.scss'

const Portfolio = () => {
  const [letterClass, setLetterClass] = useState('text-animate')
  const [projects, setProjects] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setLetterClass('text-animate-hover'), 2500)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    getDocs(collection(db, 'portfolio'))
      .then((snapshot) => setProjects(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))))
      .catch(() => setError('Projects could not be loaded. Check your Firestore connection and rules.'))
  }, [])

  return (
    <main className="container portfolio-page">
      <h1 className="page-title"><AnimatedLetters letterClass={letterClass} strArray={'Projects'.split('')} idx={15} /></h1>
      {error && <p className="portfolio-message">{error}</p>}
      {projects.length === 0 && !error && <p className="portfolio-message">Projects will appear here once they are added from the dashboard.</p>}
      <div className="images-container">
        {projects.map((project) => (
          <article className="image-box" key={project.id}>
            {project.image ? <img src={project.image} className="portfolio-image" alt={`${project.name} project`} /> : <div className="project-image-placeholder">Project</div>}
            <div className="content">
              <h2 className="title">{project.name}</h2>
              {project.description && <p className="description">{project.description}</p>}
              {project.features && <p className="project-detail"><strong>Features:</strong> {project.features}</p>}
              {project.technologies && <p className="project-detail"><strong>Built with:</strong> {project.technologies}</p>}
              <div className="project-links">
                {project.url && <a className="btn" href={project.url} target="_blank" rel="noreferrer">Live project</a>}
                {project.github && <a className="btn icon-btn" href={project.github} target="_blank" rel="noreferrer" aria-label="View project on GitHub"><FontAwesomeIcon icon={faGithub} /> GitHub</a>}
                {project.linkedin && <a className="btn icon-btn" href={project.linkedin} target="_blank" rel="noreferrer" aria-label="View project on LinkedIn"><FontAwesomeIcon icon={faLinkedin} /> LinkedIn</a>}
              </div>
            </div>
          </article>
        ))}
      </div>
      <Loader type="pacman" />
    </main>
  )
}

export default Portfolio
