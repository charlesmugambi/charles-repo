import { auth } from './firebase'

const defaultApiUrl = process.env.NODE_ENV === 'production'
  ? 'same-origin'
  : 'http://localhost:5000'
const configuredApiUrl = process.env.REACT_APP_API_URL || defaultApiUrl
const apiBaseUrl = configuredApiUrl === 'same-origin'
  ? ''
  : configuredApiUrl.replace(/\/+$/, '')

const readJson = async (response, fallbackMessage) => {
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(result.error || `${fallbackMessage} (HTTP ${response.status})`)
    Object.assign(error, result)
    throw error
  }
  return result
}

const requestPortfolioApi = async (path, { method = 'GET', body } = {}) => {
  const user = auth.currentUser
  if (!user) {
    throw new Error('Sign in with the portfolio admin account before managing projects.')
  }

  const idToken = await user.getIdToken()
  const headers = { Authorization: `Bearer ${idToken}` }
  const request = { method, headers }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    request.body = JSON.stringify(body)
  }

  const response = await fetch(`${apiBaseUrl}${path}`, request)
  return readJson(response, 'The portfolio API could not complete this request.')
}

export const uploadPortfolioImage = async (file) => {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Choose a valid image file.')
  }

  const signatureData = await requestPortfolioApi('/api/cloudinary-signature', { method: 'POST' })
  const uploadData = new FormData()
  uploadData.append('file', file)
  uploadData.append('api_key', signatureData.apiKey)
  uploadData.append('timestamp', String(signatureData.timestamp))
  uploadData.append('signature', signatureData.signature)
  uploadData.append('folder', signatureData.folder)

  const cloudinaryResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signatureData.cloudName)}/image/upload`,
    { method: 'POST', body: uploadData }
  )
  const uploadedImage = await readJson(cloudinaryResponse, 'Cloudinary could not upload this image.')

  if (!uploadedImage.secure_url || !uploadedImage.public_id) {
    throw new Error('Cloudinary did not return the image URL and public ID.')
  }

  return { url: uploadedImage.secure_url, publicId: uploadedImage.public_id }
}

export const updatePortfolioProject = (id, fields) => requestPortfolioApi(
  `/api/projects/${encodeURIComponent(id)}`,
  { method: 'PATCH', body: fields }
)

export const deletePortfolioProject = (id) => requestPortfolioApi(
  `/api/projects/${encodeURIComponent(id)}`,
  { method: 'DELETE' }
)
