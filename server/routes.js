const API_PREFIX = '/api'

const routes = {
  health: { method: 'get', path: '/health' },
  apiHealth: { method: 'get', path: `${API_PREFIX}/health` },
  cloudinarySignature: { method: 'post', path: `${API_PREFIX}/cloudinary-signature` },
  updateProject: { method: 'patch', path: `${API_PREFIX}/projects/:id` },
  deleteProject: { method: 'delete', path: `${API_PREFIX}/projects/:id` },
}

const registerRoute = (app, name, handler) => {
  const { method, path } = routes[name]
  app[method](path, handler)
}

module.exports = { API_PREFIX, registerRoute, routes }
