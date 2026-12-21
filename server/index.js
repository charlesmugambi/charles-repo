require('dotenv').config()

const admin = require('firebase-admin')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore } = require('firebase-admin/firestore')
const { v2: cloudinary } = require('cloudinary')
const fs = require('node:fs')
const path = require('node:path')
const { createApp } = require('./app')
const { createProjectStore } = require('./projects/store')
const { createImageStore } = require('./images/store')

const hasServiceAccountJson = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT?.trim())
const hasSplitFirebaseVars = [
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
].every((name) => process.env[name]?.trim())

const requiredEnvironment = [
  'ADMIN_EMAIL',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
]

const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name]?.trim())

if (!hasServiceAccountJson && !hasSplitFirebaseVars) {
  missingEnvironment.push(
    'FIREBASE_SERVICE_ACCOUNT (or FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY)'
  )
}

if (missingEnvironment.length) {
  console.error(`Missing server environment values: ${missingEnvironment.join(', ')}`)
  process.exit(1)
}

let serviceAccount
if (hasServiceAccountJson) {
  try {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  } catch (error) {
    console.error('FIREBASE_SERVICE_ACCOUNT is not valid JSON:', error.message)
    process.exit(1)
  }
} else {
  serviceAccount = {
    project_id: process.env.FIREBASE_PROJECT_ID,
    client_email: process.env.FIREBASE_CLIENT_EMAIL,
    private_key: process.env.FIREBASE_PRIVATE_KEY
      .trim()
      .replace(/^(["'])([\s\S]*)\1$/, '$2')
      .replace(/\\n/g, '\n'),
  }
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: serviceAccount.project_id,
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
  ...createProjectStore(firestore),
  ...createImageStore(cloudinary),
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