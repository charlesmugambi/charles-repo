import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../Sidebar/'
import './index.scss'

const Layout = () => {
  const { pathname } = useLocation()
  const isDashboard = pathname === '/dashboard'

  return (
    <div className={isDashboard ? 'App app-dashboard' : 'App'}>
      <Sidebar />
      <div className={isDashboard ? 'page page-dashboard' : 'page'}>
        {!isDashboard && <span className="tags top-tags">&lt;body&gt;</span>}
        <Outlet />
        {!isDashboard && (
          <span className="tags bottom-tags">
            &lt;/body&gt;
            <br />
            <span className="bottom-tag-html">&lt;/html&gt;</span>
          </span>
        )}
      </div>
    </div>
  )
}

export default Layout
