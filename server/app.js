const cors = require('cors')
const express = require('express')
const path = require('node:path')

const UPLOAD_FOLDER = 'portfolio'
const PROJECT_TEXT_FIELDS = [
  'name',
  'description',
  'features',
  'technologies',
  'url',
  'github',
  'linkedin',
]

const isPortfolioAdmin = (decodedToken, adminEmail) => (
  decodedToken?.email_verified === true &&
  typeof decodedToken.email === 'string' &&
  decodedToken.email.trim().toLowerCase() === adminEmail.trim().toLowerCase()
)

const getLegacyCloudinaryPublicId = (imageUrl, cloudName) => {
  if (typeof imageUrl !== 'string' || !imageUrl) return null

  try {
    const image = new URL(imageUrl)
    const path = image.pathname.split('/').filter(Boolean)
    if (
      image.protocol !== 'https:' ||
      image.hostname !== 'res.cloudinary.com' ||
      path[0] !== cloudName ||
      path[1] !== 'image' ||
      path[2] !== 'upload'
    ) {
      return null
    }

    const uploadPath = path.slice(3)
    const folderIndex = uploadPath.indexOf(UPLOAD_FOLDER)
    if (folderIndex < 0) return null

    const publicIdParts = uploadPath.slice(folderIndex)
    const lastPart = publicIdParts[publicIdParts.length - 1]
    publicIdParts[publicIdParts.length - 1] = lastPart.replace(/\.[a-z0-9]+$/i, '')
    const publicId = publicIdParts.join('/')

    return publicId.startsWith(`${UPLOAD_FOLDER}/`) && publicId.length > UPLOAD_FOLDER.length + 1
      ? publicId
      : null
  } catch (error) {
    return null
  }
}

const createApp = ({
  clientOrigin,
  adminEmail,
  cloudName,
  apiKey,
  verifyIdToken,
  signUploadParams,
  getProject,
  updateProject,
  deleteProject,
  deleteCloudinaryImage,
  staticDirectory,
}) => {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '32kb' }))
  if (clientOrigin) {
    app.use(cors({
      origin: clientOrigin,
      methods: ['POST', 'PATCH', 'DELETE'],
      allowedHeaders: ['Authorization', 'Content-Type'],
      optionsSuccessStatus: 204,
    }))
  }

  const healthCheck = (request, response) => response.json({ status: 'ok' })
  app.get('/health', healthCheck)
  app.get('/api/health', healthCheck)

  const authorizeAdmin = async (request, response) => {
    const authorization = request.get('authorization') || ''
    const tokenMatch = authorization.match(/^Bearer\s+(\S+)$/i)
    if (!tokenMatch) {
      response.status(401).json({ error: 'Sign in before managing portfolio projects.' })
      return false
    }

    let decodedToken
    try {
      decodedToken = await verifyIdToken(tokenMatch[1])
    } catch (error) {
      response.status(401).json({ error: 'Your sign-in session is invalid or expired.' })
      return false
    }

    if (!isPortfolioAdmin(decodedToken, adminEmail)) {
      response.status(403).json({ error: 'This account is not allowed to manage portfolio projects.' })
      return false
    }

    return true
  }

  const getProjectId = (request, response) => {
    const id = request.params.id
    if (!id || id.length > 150 || id.includes('/')) {
      response.status(400).json({ error: 'A valid project ID is required.' })
      return null
    }
    return id
  }

  app.post('/api/cloudinary-signature', async (request, response) => {
    response.set('Cache-Control', 'no-store')
    if (!(await authorizeAdmin(request, response))) return

    try {
      const timestamp = Math.floor(Date.now() / 1000)
      const signedParams = { folder: UPLOAD_FOLDER, timestamp }
      const signature = signUploadParams(signedParams)

      return response.json({
        apiKey,
        cloudName,
        folder: UPLOAD_FOLDER,
        timestamp,
        signature,
      })
    } catch (error) {
      return response.status(500).json({ error: 'Could not create a secure image upload signature.' })
    }
  })

  app.patch('/api/projects/:id', async (request, response) => {
    response.set('Cache-Control', 'no-store')
    if (!(await authorizeAdmin(request, response))) return

    const id = getProjectId(request, response)
    if (!id) return

    try {
      const existing = await getProject(id)
      if (!existing) return response.status(404).json({ error: 'Project not found.' })

      const body = request.body
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return response.status(400).json({ error: 'Project details are required.' })
      }

      const patch = {}
      for (const field of PROJECT_TEXT_FIELDS) {
        if (!Object.hasOwn(body, field)) continue
        if (typeof body[field] !== 'string') {
          return response.status(400).json({ error: `Project field ${field} must be text.` })
        }
        const maxLength = field === 'name' ? 100 : 5000
        const value = body[field].trim()
        if (value.length > maxLength) {
          return response.status(400).json({ error: `Project field ${field} is too long.` })
        }
        patch[field] = value
      }

      const includesImage = Object.hasOwn(body, 'image')
      const includesImagePublicId = Object.hasOwn(body, 'imagePublicId')
      if (includesImage !== includesImagePublicId) {
        return response.status(400).json({ error: 'Image URL and Cloudinary public ID must be sent together.' })
      }

      if (includesImage) {
        if (typeof body.image !== 'string' || typeof body.imagePublicId !== 'string') {
          return response.status(400).json({ error: 'Image details must be text.' })
        }
        if (body.image && body.imagePublicId) {
          let imageUrl
          try {
            imageUrl = new URL(body.image)
          } catch (error) {
            return response.status(400).json({ error: 'A valid Cloudinary image URL is required.' })
          }
          if (
            imageUrl.protocol !== 'https:' ||
            imageUrl.hostname !== 'res.cloudinary.com' ||
            !imageUrl.pathname.startsWith(`/${cloudName}/image/upload/`) ||
            !body.imagePublicId.startsWith(`${UPLOAD_FOLDER}/`)
          ) {
            return response.status(400).json({ error: 'The image must belong to this portfolio Cloudinary folder.' })
          }
        } else if (body.image || body.imagePublicId) {
          return response.status(400).json({ error: 'Image URL and Cloudinary public ID must both be present.' })
        }

        patch.image = body.image
        patch.imagePublicId = body.imagePublicId
      }

      if (!Object.keys(patch).length) {
        return response.status(400).json({ error: 'No project fields were provided.' })
      }

      const replacingImage = includesImage && patch.imagePublicId !== (existing.imagePublicId || '')
      const oldPublicId = existing.imagePublicId || getLegacyCloudinaryPublicId(existing.image, cloudName)

      try {
        await updateProject(id, patch)
      } catch (error) {
        if (replacingImage && patch.imagePublicId) {
          try {
            await deleteCloudinaryImage(patch.imagePublicId)
          } catch (cleanupError) {
            return response.status(500).json({
              error: 'The project could not be saved, and the unused replacement image could not be removed.',
              warning: 'Delete this unused image manually from Cloudinary.',
              cleanupPublicId: patch.imagePublicId,
            })
          }
        }
        return response.status(500).json({ error: 'The project could not be saved.' })
      }

      if (replacingImage && oldPublicId && oldPublicId !== patch.imagePublicId) {
        if (!oldPublicId.startsWith(`${UPLOAD_FOLDER}/`)) {
          return response.json({
            updated: true,
            warning: 'Project updated, but the previous image ID is outside the portfolio folder. Remove it manually if needed.',
            cleanupPublicId: oldPublicId,
          })
        }
        try {
          await deleteCloudinaryImage(oldPublicId)
        } catch (error) {
          return response.json({
            updated: true,
            warning: 'Project updated, but its previous image could not be removed. Delete it manually from Cloudinary.',
            cleanupPublicId: oldPublicId,
          })
        }
      } else if (replacingImage && existing.image && !oldPublicId) {
        return response.json({
          updated: true,
          warning: 'Project updated, but the previous image has no Cloudinary public ID. Find it by its saved URL and remove it manually if it is still stored there.',
          cleanupImageUrl: existing.image,
        })
      }

      return response.json({ updated: true })
    } catch (error) {
      return response.status(500).json({ error: 'Could not load the project for editing.' })
    }
  })

  app.delete('/api/projects/:id', async (request, response) => {
    response.set('Cache-Control', 'no-store')
    if (!(await authorizeAdmin(request, response))) return

    const id = getProjectId(request, response)
    if (!id) return

    let existing
    try {
      existing = await getProject(id)
    } catch (error) {
      return response.status(500).json({ error: 'Could not load the project before deletion.' })
    }
    if (!existing) return response.status(404).json({ error: 'Project not found.' })

    try {
      await deleteProject(id)
    } catch (error) {
      return response.status(500).json({ error: 'The project could not be deleted.' })
    }

    const publicId = existing.imagePublicId || getLegacyCloudinaryPublicId(existing.image, cloudName)
    if (publicId) {
      if (!publicId.startsWith(`${UPLOAD_FOLDER}/`)) {
        return response.json({
          deleted: true,
          warning: 'Project deleted, but its image ID is outside the portfolio folder. Remove it manually if needed.',
          cleanupPublicId: publicId,
        })
      }

      try {
        await deleteCloudinaryImage(publicId)
        return response.json({ deleted: true })
      } catch (error) {
        return response.json({
          deleted: true,
          warning: 'Project deleted, but its image could not be removed. Delete it manually from Cloudinary.',
          cleanupPublicId: publicId,
        })
      }
    }

    if (existing.image) {
      return response.json({
        deleted: true,
        warning: 'Project deleted, but no Cloudinary public ID was available. Remove the image manually from its host if needed.',
        cleanupImageUrl: existing.image,
      })
    }

    return response.json({ deleted: true })
  })

  app.use('/api', (request, response) => (
    response.status(404).json({ error: 'API route not found.' })
  ))

  if (staticDirectory) {
    app.use(express.static(staticDirectory))
    app.use((request, response, next) => {
      if (request.method !== 'GET') return next()
      if (path.extname(request.path)) return next()

      return response.sendFile(path.join(staticDirectory, 'index.html'), (error) => {
        if (error) next(error)
      })
    })
  }

  return app
}

module.exports = { createApp, getLegacyCloudinaryPublicId, isPortfolioAdmin }
