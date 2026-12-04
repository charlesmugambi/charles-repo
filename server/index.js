require('dotenv').config()

const admin = require('firebase-admin')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore } = require('firebase-admin/firestore')
const { v2: cloudinary } = require('cloudinary')
const fs = require('node:fs')
const path = require('node:path')
const { createApp } = require('./app')

const requiredEnvironment = [
  'ADMIN_EMAIL',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
]
const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name]?.trim())

if (missingEnvironment.length) {
  console.error(`Missing server environment values: ${missingEnvironment.join(', ')}`)
  process.exit(1)
}

const firebasePrivateKey = process.env.FIREBASE_PRIVATE_KEY
  .trim()
  .replace(/^(["'])([\s\S]*)\1$/, '$2')
  .replace(/\\n/g, '\n')
admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: firebasePrivateKey,
  }),
  projectId: process.env.FIREBASE_PROJECT_ID,
})
const firestore = getFirestore()
const staticDirectory = path.resolve(__dirname, '../build')

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
})

const app = createApp({
  clientOrigin: process.env.CLIENT_ORIGIN || undefined,
  adminEmail: process.env.ADMIN_EMAIL,
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  verifyIdToken: (idToken) => getAuth().verifyIdToken(idToken, true),
  getProject: async (id) => {
    const snapshot = await firestore.collection('portfolio').doc(id).get()
    return snapshot.exists ? { id: snapshot.id, ...snapshot.data() } : null
  },
  updateProject: (id, fields) => firestore.collection('portfolio').doc(id).update(fields),
  deleteProject: (id) => firestore.collection('portfolio').doc(id).delete(),
  deleteCloudinaryImage: async (publicId) => {
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
    if (!['ok', 'not found'].includes(result.result)) {
      throw new Error('Cloudinary did not confirm asset deletion.')
    }
    return result
  },
  staticDirectory: fs.existsSync(path.join(staticDirectory, 'index.html'))
    ? staticDirectory
    : undefined,
  signUploadParams: (params) => cloudinary.utils.api_sign_request(
    params,
    process.env.CLOUDINARY_API_SECRET
  ),
})

const port = Number(process.env.PORT || 5000)
const host = process.env.HOST || '0.0.0.0'
app.listen(port, host, () => {
  console.log(`Portfolio API listening on http://${host}:${port}`)
})
