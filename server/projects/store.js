const createProjectStore = (firestore) => ({
  getProject: async (id) => {
    const snapshot = await firestore.collection('portfolio').doc(id).get()
    return snapshot.exists ? { id: snapshot.id, ...snapshot.data() } : null
  },
  updateProject: (id, fields) => firestore.collection('portfolio').doc(id).update(fields),
  deleteProject: (id) => firestore.collection('portfolio').doc(id).delete(),
})

module.exports = { createProjectStore }
