const createImageStore = (cloudinary) => ({
  deleteCloudinaryImage: async (publicId) => {
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
    if (!['ok', 'not found'].includes(result.result)) {
      throw new Error('Cloudinary did not confirm asset deletion.')
    }
    return result
  },
})

module.exports = { createImageStore }
