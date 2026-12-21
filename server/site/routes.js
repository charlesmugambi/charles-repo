// Routes for health checks and the built site.
const express = require('express')
const path = require('node:path')
const { registerRoute } = require('../routes')

const registerHealthRoutes = (app) => {
  const healthCheck = (request, response) => response.json({ status: 'ok' })
  registerRoute(app, 'health', healthCheck)
  registerRoute(app, 'apiHealth', healthCheck)
}

const registerSiteRoutes = (app, staticDirectory) => {
  if (!staticDirectory) return

  app.use(express.static(staticDirectory))
  app.use((request, response, next) => {
    if (request.method !== 'GET') return next()
    if (path.extname(request.path)) return next()

    return response.sendFile(path.join(staticDirectory, 'index.html'), (error) => {
      if (error) next(error)
    })
  })
}

module.exports = { registerHealthRoutes, registerSiteRoutes }
