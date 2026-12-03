import { useEffect, useRef, useState } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../../firebase'
import AnimatedLetters from '../AnimatedLetters'
import './index.scss'

const defaultSkills = [
  'HTML5',
  'CSS3',
  'JavaScript',
  'Python',
  'Node.js',
  'React',
  'Vue.js',
  'Angular',
  'Svelte',
  'Tailwind',
  'Bootstrap',
  'Laravel',
  'MySQL',
  'Git',
  'Docker',
  'Figma',
  'REST API',
  'Django REST Framework',
  'Jenkins CI/CD',
  'AWS',
  'PostgreSQL',
  'MongoDB',
]

const uniqueSkills = (items) => {
  const seenNames = new Set()

  return items.filter((skill) => {
    const normalizedName = String(skill.name ?? '').trim().toLowerCase()
    if (!normalizedName || seenNames.has(normalizedName)) return false
    seenNames.add(normalizedName)
    return true
  })
}

let tagCloudScriptPromise

const loadTagCloud = () => {
  if (typeof window.TagCloud === 'function') return Promise.resolve(window.TagCloud)

  if (!tagCloudScriptPromise) {
    tagCloudScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://cdn.jsdelivr.net/npm/TagCloud@2.2.0/dist/TagCloud.min.js'
      script.async = true
      script.onload = () => {
        if (typeof window.TagCloud === 'function') resolve(window.TagCloud)
        else reject(new Error('TagCloud did not initialize'))
      }
      script.onerror = () => reject(new Error('TagCloud failed to load'))
      document.head.appendChild(script)
    })
  }

  return tagCloudScriptPromise
}

const tagCloudOptions = {
  radius: 300,
  maxSpeed: 'normal',
  initSpeed: 'normal',
  direction: 135,
  keep: false,
}

const Skills = () => {
  const [skills, setSkills] = useState(() => uniqueSkills(defaultSkills.map((name, id) => ({ id, name }))))
  const [letterClass, setLetterClass] = useState('text-animate')
  const [tagCloudUnavailable, setTagCloudUnavailable] = useState(false)
  const tagCloudRef = useRef(null)

  useEffect(() => {
    const timer = setTimeout(() => setLetterClass('text-animate-hover'), 2500)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    let cancelled = false
    let instance

    loadTagCloud()
      .then((TagCloud) => {
        if (cancelled || !tagCloudRef.current) return
        setTagCloudUnavailable(false)
        instance = TagCloud(
          tagCloudRef.current,
          skills.map((skill) => skill.name),
          tagCloudOptions
        )
      })
      .catch(() => {
        if (!cancelled) setTagCloudUnavailable(true)
      })

    return () => {
      cancelled = true
      instance?.destroy?.()
    }
  }, [skills])

  useEffect(() => {
    getDocs(collection(db, 'skills'))
      .then((snapshot) => {
        if (snapshot.docs.length) {
          setSkills(uniqueSkills(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))))
        }
      })
      .catch(() => setSkills(uniqueSkills(defaultSkills.map((name, id) => ({ id, name })))))
  }, [])

  return (
    <main className="container skills-page">
      <section className="skills-copy">
        <h1>
          <AnimatedLetters
            letterClass={letterClass}
            strArray={'Skills &'.split('')}
            idx={15}
          />
          <br />
          <AnimatedLetters
            letterClass={letterClass}
            strArray={'Experience'.split('')}
            idx={23}
          />
        </h1>
        <p>
          Fullstack developer building production-ready applications with
          Python, Django, Node.js, Java, React, and Next.js. I work across
          backend services, APIs, data, and responsive user interfaces.
        </p>
        <p>
          Recent work includes an offline-first clinical management SaaS and a
          museum catalog platform, along with e-commerce systems and payment
          integrations for Stripe and M-Pesa.
        </p>
        <p>
          Explore my <a href="https://www.linkedin.com/in/charles-micheni" target="_blank" rel="noreferrer">LinkedIn</a>
          {' '}profile, or <a href="mailto:charlesmugambi100@gmail.com">get in touch</a> about a project.
        </p>
      </section>

      <div className="tagcloud-wrapper">
        <div
          className="tagcloud"
          ref={tagCloudRef}
          role="group"
          aria-label="Interactive 3D cloud of development skills"
        />
        {tagCloudUnavailable && (
          <ul className="tagcloud-fallback">
            {skills.map((skill) => <li key={skill.id}>{skill.name}</li>)}
          </ul>
        )}
        {/* TagCloud provides mouse-following rotation for each skill tag. */}
      </div>
    </main>
  )
}

export default Skills
