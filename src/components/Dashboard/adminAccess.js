export const ADMIN_EMAIL = 'boostke254@gmail.com'

export const isAdminUser = (user) => (
  Boolean(
    user?.emailVerified &&
    user.email?.trim().toLowerCase() === ADMIN_EMAIL
  )
)
