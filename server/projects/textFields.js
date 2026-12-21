// Text fields from the project form.
const PROJECT_TEXT_FIELDS = [
  'name',
  'description',
  'features',
  'technologies',
  'url',
  'github',
  'linkedin',
]

const readProjectTextFields = (body) => {
  const patch = {}

  for (const field of PROJECT_TEXT_FIELDS) {
    if (!Object.hasOwn(body, field)) continue
    if (typeof body[field] !== 'string') {
      return { error: `Project field ${field} must be text.` }
    }
    const maxLength = field === 'name' ? 100 : 5000
    const value = body[field].trim()
    if (value.length > maxLength) {
      return { error: `Project field ${field} is too long.` }
    }
    patch[field] = value
  }

  return { patch }
}

module.exports = { readProjectTextFields }
