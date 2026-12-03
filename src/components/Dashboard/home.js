import { useEffect, useState } from 'react'
import { addDoc, collection, getDocs } from 'firebase/firestore'
import { auth, db } from '../../firebase'
import { deletePortfolioProject, uploadPortfolioImage, updatePortfolioProject } from '../../cloudinary'
import './home.scss'

const cleanupDetails = (result) => {
  if (!result?.warning) return ''
  const reference = result.cleanupPublicId
    ? ` Cloudinary public ID: ${result.cleanupPublicId}.`
    : result.cleanupImageUrl
      ? ` Image URL: ${result.cleanupImageUrl}`
      : ''
  return ` Warning: ${result.warning}${reference}`
}

const Home = () => {
  const [projectStatus, setProjectStatus] = useState('')
  const [skillStatus, setSkillStatus] = useState('')
  const [savingProject, setSavingProject] = useState(false)
  const [editingProject, setEditingProject] = useState(null)
  const [projects, setProjects] = useState([])
  const [projectsLoading, setProjectsLoading] = useState(true)
  const [projectsError, setProjectsError] = useState('')
  const [deletingProjectId, setDeletingProjectId] = useState('')

  useEffect(() => {
    let active = true
    getDocs(collection(db, 'portfolio'))
      .then((snapshot) => {
        if (active) {
          setProjects(snapshot.docs.map((project) => ({ id: project.id, ...project.data() })))
        }
      })
      .catch(() => {
        if (active) setProjectsError('Projects could not be loaded. Check your Firestore connection and rules.')
      })
      .finally(() => {
        if (active) setProjectsLoading(false)
      })

    return () => { active = false }
  }, [])

  const submitProject = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const image = data.get('image')
    let uploadedImage = null
    setSavingProject(true)
    setProjectStatus(editingProject ? 'Saving project changes…' : 'Publishing project…')

    const fields = {
      name: data.get('name').trim(),
      description: data.get('description').trim(),
      features: data.get('features').trim(),
      technologies: data.get('technologies').trim(),
      url: data.get('url').trim(),
      github: data.get('github').trim(),
      linkedin: data.get('linkedin').trim(),
    }

    try {
      if (image && image.size) uploadedImage = await uploadPortfolioImage(image)

      if (editingProject) {
        if (uploadedImage) {
          fields.image = uploadedImage.url
          fields.imagePublicId = uploadedImage.publicId
        }
        const result = await updatePortfolioProject(editingProject.id, fields)
        setProjects((current) => current.map((project) => (
          project.id === editingProject.id ? { ...project, ...fields } : project
        )))
        setProjectStatus(`Project updated.${cleanupDetails(result)}`)
      } else {
        const newProject = {
          ...fields,
          image: uploadedImage?.url || '',
          imagePublicId: uploadedImage?.publicId || '',
          createdAt: Date.now(),
        }
        const reference = await addDoc(collection(db, 'portfolio'), newProject)
        setProjects((current) => [{ id: reference.id, ...newProject }, ...current])
        setProjectStatus(`Project saved. It will now appear on the Projects page.${cleanupDetails(null)}`)
      }

      form.reset()
      setEditingProject(null)
    } catch (error) {
      const manualCleanup = error.cleanupPublicId
        ? ` Delete the unused Cloudinary image manually with public ID: ${error.cleanupPublicId}.`
        : !editingProject && uploadedImage
          ? ` The project was not saved; remove the unused Cloudinary image manually with public ID: ${uploadedImage.publicId}.`
          : ''
      setProjectStatus(`Could not save project: ${error.message}.${manualCleanup}`)
    } finally {
      setSavingProject(false)
    }
  }

  const editProject = (project) => {
    setEditingProject(project)
    setProjectStatus('')
  }

  const removeProject = async (project) => {
    if (!window.confirm(`Delete “${project.name}” from the portfolio?`)) return

    setDeletingProjectId(project.id)
    setProjectStatus('Deleting project…')
    try {
      const result = await deletePortfolioProject(project.id)
      setProjects((current) => current.filter((item) => item.id !== project.id))
      if (editingProject?.id === project.id) setEditingProject(null)
      setProjectStatus(`Project deleted.${cleanupDetails(result)}`)
    } catch (error) {
      const reference = error.cleanupPublicId
        ? ` Cloudinary public ID: ${error.cleanupPublicId}.`
        : error.cleanupImageUrl
          ? ` Image URL: ${error.cleanupImageUrl}`
          : ''
      setProjectStatus(`Could not delete project: ${error.message}.${reference}`)
    } finally {
      setDeletingProjectId('')
    }
  }

  const submitSkill = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    try {
      await addDoc(collection(db, 'skills'), {
        name: data.get('skillName').trim(),
        category: data.get('category').trim() || 'Other',
        createdAt: Date.now(),
      })
      form.reset()
      setSkillStatus('Skill saved. It will appear on the Skills page.')
    } catch (error) {
      setSkillStatus(`Could not save skill: ${error.message}`)
    }
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-heading">
        <div><span className="dashboard-kicker">Portfolio manager</span><h1>Update your work</h1></div>
        <button className="dashboard-signout" type="button" onClick={() => auth.signOut()}>Sign out</button>
      </header>
      <div className="dashboard-panels">
        <section className="dashboard-panel">
          <h2>{editingProject ? 'Edit project' : 'Add a project'}</h2>
          <p>{editingProject ? 'Update the project details. Select an image only to replace the current one.' : 'Enter the project details and links. The image is optional.'}</p>
          <form key={editingProject?.id || 'new-project'} onSubmit={submitProject} className="manager-form">
            <label>Project name<input name="name" required maxLength="100" defaultValue={editingProject?.name || ''} /></label>
            <label>Short description<textarea name="description" rows="2" placeholder="What does this project do?" defaultValue={editingProject?.description || ''} /></label>
            <label>Features<textarea name="features" rows="3" placeholder="Describe the main features" defaultValue={editingProject?.features || ''} /></label>
            <label>Technologies<input name="technologies" placeholder="React, Firebase, CSS" defaultValue={editingProject?.technologies || ''} /></label>
            {editingProject?.image && <p className="current-image-note">Current image is saved. Leave this field empty to keep it.</p>}
            <label>Project image<input name="image" type="file" accept="image/*" /></label>
            <label>Live project URL<input name="url" type="url" placeholder="https://…" defaultValue={editingProject?.url || ''} /></label>
            <label>GitHub URL<input name="github" type="url" placeholder="https://github.com/…" defaultValue={editingProject?.github || ''} /></label>
            <label>LinkedIn URL<input name="linkedin" type="url" placeholder="https://www.linkedin.com/…" defaultValue={editingProject?.linkedin || ''} /></label>
            <div className="project-form-actions">
              <button type="submit" disabled={savingProject}>{savingProject ? 'Saving…' : editingProject ? 'Save changes' : 'Publish project'}</button>
              {editingProject && <button className="secondary-action" type="button" disabled={savingProject} onClick={() => { setEditingProject(null); setProjectStatus('Editing cancelled.') }}>Cancel edit</button>}
            </div>
            {projectStatus && <p className="form-status" role="status">{projectStatus}</p>}
          </form>
        </section>
        <section className="dashboard-panel skill-editor">
          <h2>Add a skill</h2>
          <p>Skills are grouped by category on the public Skills page.</p>
          <form onSubmit={submitSkill} className="manager-form">
            <label>Skill name<input name="skillName" required maxLength="60" placeholder="e.g. React" /></label>
            <label>Category<input name="category" maxLength="60" placeholder="e.g. Front end" /></label>
            <button type="submit">Add skill</button>
            {skillStatus && <p className="form-status" role="status">{skillStatus}</p>}
          </form>
        </section>
        <section className="dashboard-panel project-list-panel">
          <h2>Manage projects</h2>
          <p>Edit project details or remove a project from the public portfolio.</p>
          {projectsLoading && <p className="project-list-message" role="status">Loading projects…</p>}
          {projectsError && <p className="project-list-message project-error" role="alert">{projectsError}</p>}
          {!projectsLoading && !projectsError && projects.length === 0 && <p className="project-list-message">No projects have been published yet.</p>}
          {projects.length > 0 && (
            <div className="project-list">
              {projects.map((project) => (
                <article className="project-row" key={project.id}>
                  {project.image
                    ? <img className="project-thumb" src={project.image} alt="" />
                    : <div className="project-thumb project-thumb-empty">No image</div>}
                  <div className="project-row-details">
                    <h3>{project.name || 'Untitled project'}</h3>
                    <p>{project.description || project.technologies || 'No description provided.'}</p>
                  </div>
                  <div className="project-row-actions">
                    <button type="button" className="secondary-action" onClick={() => editProject(project)}>Edit</button>
                    <button type="button" className="danger-action" disabled={deletingProjectId === project.id} onClick={() => removeProject(project)}>{deletingProjectId === project.id ? 'Deleting…' : 'Delete'}</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default Home
