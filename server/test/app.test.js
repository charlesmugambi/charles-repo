const assert = require('node:assert/strict')
const { after, before, beforeEach, test } = require('node:test')
const { once } = require('node:events')
const path = require('node:path')
const { createApp } = require('../app')

let server
let apiUrl
let signedParams
let projects
let deletedAssets
let failAssetDeletion
let failProjectUpdate

const makeProject = (overrides = {}) => ({
  name: 'Existing project',
  description: 'Old description',
  features: '',
  technologies: 'React',
  url: '',
  github: '',
  linkedin: '',
  image: 'https://res.cloudinary.com/portfolio-test-cloud/image/upload/v123/portfolio/existing.jpg',
  imagePublicId: 'portfolio/existing',
  createdAt: 123,
  ...overrides,
})

const resetProjects = () => {
  projects = new Map([['project-1', makeProject()]])
  deletedAssets = []
  failAssetDeletion = false
  failProjectUpdate = false
  signedParams = null
}

const app = createApp({
  clientOrigin: 'http://localhost:3000',
  adminEmail: 'boostke254@gmail.com',
  cloudName: 'portfolio-test-cloud',
  apiKey: 'public-test-api-key',
  verifyIdToken: async (token) => {
    if (token === 'admin-token') {
      return { email: 'boostke254@gmail.com', email_verified: true }
    }
    if (token === 'other-token') {
      return { email: 'other@example.com', email_verified: true }
    }
    if (token === 'unverified-token') {
      return { email: 'boostke254@gmail.com', email_verified: false }
    }
    throw new Error('Invalid token')
  },
  signUploadParams: (params) => {
    signedParams = params
    return 'test-signature'
  },
  getProject: async (id) => projects.has(id) ? { id, ...projects.get(id) } : null,
  updateProject: async (id, fields) => {
    if (failProjectUpdate) throw new Error('Firestore update failed')
    projects.set(id, { ...projects.get(id), ...fields })
  },
  deleteProject: async (id) => { projects.delete(id) },
  deleteCloudinaryImage: async (publicId) => {
    deletedAssets.push(publicId)
    if (failAssetDeletion) throw new Error('Cloudinary delete failed')
    return { result: 'ok' }
  },
  staticDirectory: path.resolve(__dirname, '../../public'),
})

before(async () => {
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  apiUrl = `http://127.0.0.1:${server.address().port}`
})

beforeEach(resetProjects)

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
    server.closeAllConnections?.()
  })
})

const request = (method, path, token, body) => fetch(`${apiUrl}${path}`, {
  method,
  headers: {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(body ? { 'Content-Type': 'application/json' } : {}),
    Connection: 'close',
  },
  ...(body ? { body: JSON.stringify(body) } : {}),
})

test('serves a health check and React routes without swallowing unknown API paths', async () => {
  const healthResponse = await request('GET', '/health')
  assert.equal(healthResponse.status, 200)
  assert.deepEqual(await healthResponse.json(), { status: 'ok' })

  const routeResponse = await request('GET', '/dashboard')
  assert.equal(routeResponse.status, 200)
  assert.match(await routeResponse.text(), /<!doctype html>/i)

  const missingApiResponse = await request('GET', '/api/not-a-route')
  assert.equal(missingApiResponse.status, 404)
  assert.deepEqual(await missingApiResponse.json(), { error: 'API route not found.' })
})

test('requires a Firebase ID token for upload signatures', async () => {
  const response = await request('POST', '/api/cloudinary-signature')
  assert.equal(response.status, 401)
})

test('rejects another account from project edit and delete endpoints', async () => {
  const editResponse = await request('PATCH', '/api/projects/project-1', 'other-token', { name: 'No access' })
  const deleteResponse = await request('DELETE', '/api/projects/project-1', 'other-token')
  assert.equal(editResponse.status, 403)
  assert.equal(deleteResponse.status, 403)
  assert.equal(projects.has('project-1'), true)
})

test('rejects the admin email when the Firebase account is not verified', async () => {
  const response = await request('PATCH', '/api/projects/project-1', 'unverified-token', { name: 'No access' })
  assert.equal(response.status, 403)
})

test('returns an upload signature only to the verified admin account', async () => {
  const response = await request('POST', '/api/cloudinary-signature', 'admin-token')
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.cloudName, 'portfolio-test-cloud')
  assert.equal(body.apiKey, 'public-test-api-key')
  assert.equal(body.folder, 'portfolio')
  assert.equal(body.signature, 'test-signature')
  assert.equal(typeof body.timestamp, 'number')
  assert.equal(Object.hasOwn(body, 'apiSecret'), false)
  assert.deepEqual(signedParams, { folder: 'portfolio', timestamp: body.timestamp })
})

test('admin can edit project fields and old image cleanup runs after saving', async () => {
  const response = await request('PATCH', '/api/projects/project-1', 'admin-token', {
    name: 'Updated project',
    description: 'New details',
    image: 'https://res.cloudinary.com/portfolio-test-cloud/image/upload/v456/portfolio/replacement.png',
    imagePublicId: 'portfolio/replacement',
  })
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.updated, true)
  assert.equal(projects.get('project-1').name, 'Updated project')
  assert.equal(projects.get('project-1').imagePublicId, 'portfolio/replacement')
  assert.deepEqual(deletedAssets, ['portfolio/existing'])
})

test('failed project save removes the unused replacement image', async () => {
  failProjectUpdate = true
  const response = await request('PATCH', '/api/projects/project-1', 'admin-token', {
    name: 'Updated project',
    image: 'https://res.cloudinary.com/portfolio-test-cloud/image/upload/v456/portfolio/replacement.png',
    imagePublicId: 'portfolio/replacement',
  })
  assert.equal(response.status, 500)
  assert.deepEqual(deletedAssets, ['portfolio/replacement'])
  assert.equal(projects.get('project-1').name, 'Existing project')
})

test('image cleanup failure after edit returns the public ID for manual cleanup', async () => {
  failAssetDeletion = true
  const response = await request('PATCH', '/api/projects/project-1', 'admin-token', {
    name: 'Updated project',
    image: 'https://res.cloudinary.com/portfolio-test-cloud/image/upload/v456/portfolio/replacement.png',
    imagePublicId: 'portfolio/replacement',
  })
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.updated, true)
  assert.equal(body.cleanupPublicId, 'portfolio/existing')
  assert.equal(projects.get('project-1').name, 'Updated project')
})

test('admin can delete a project and its Cloudinary image', async () => {
  const response = await request('DELETE', '/api/projects/project-1', 'admin-token')
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.deleted, true)
  assert.equal(projects.has('project-1'), false)
  assert.deepEqual(deletedAssets, ['portfolio/existing'])
})

test('legacy Cloudinary URL can identify an image without a stored public ID', async () => {
  projects.set('legacy-project', makeProject({ imagePublicId: '' }))
  const response = await request('DELETE', '/api/projects/legacy-project', 'admin-token')
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.deleted, true)
  assert.deepEqual(deletedAssets, ['portfolio/existing'])
})

test('delete cleanup failure returns a warning and public ID while removing the project', async () => {
  failAssetDeletion = true
  const response = await request('DELETE', '/api/projects/project-1', 'admin-token')
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.deleted, true)
  assert.match(body.warning, /manually/)
  assert.equal(body.cleanupPublicId, 'portfolio/existing')
  assert.equal(projects.has('project-1'), false)
})
