import { useEffect, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { auth } from '../../firebase'
import Home from './home'
import Login from '../Login'
import Forbidden from './Forbidden'
import { isAdminUser } from './adminAccess'

const Dashboard = () => {
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setAuthReady(true)
    })

    return unsubscribe
  }, [])

  if (!authReady) {
    return <main className="dashboard-loading" role="status">Checking access…</main>
  }

  if (!user) return <Login />
  if (!isAdminUser(user)) return <Forbidden onSignOut={() => signOut(auth)} />

  return <Home />
}

export default Dashboard
