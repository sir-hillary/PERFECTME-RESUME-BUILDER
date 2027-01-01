import jwt from 'jsonwebtoken'
import User from '../models/userModel.js'

export default async function userAuth(req, res, next) {
  const reject = () => res.status(req.path === '/is-auth' ? 200 : 401)
    .json({success:false, message:'Please sign in again.'})
  let session
  try {
    session = jwt.verify(req.cookies.token, process.env.JWT_SECRET)
  } catch {
    return reject()
  }
  const user = await User.findById(session.id).select('sessionVersion name email isAccountVerified')
  if (!user || user.sessionVersion !== (session.version ?? 0)) return reject()
  req.userId = session.id
  req.account = user
  next()
}
