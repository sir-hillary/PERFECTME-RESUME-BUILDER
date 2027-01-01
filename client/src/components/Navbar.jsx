import {useContext} from 'react'
import {Link,useNavigate} from 'react-router-dom'
import {LogOut, ShieldCheck} from 'lucide-react'
import {toast} from 'react-toastify'
import {AppContext} from '../context/AppContext'

export default function Navbar() {
  const {axios,backendUrl,userData,setUserData,setIsLoggedIn} = useContext(AppContext)
  const navigate = useNavigate()
  async function account(action) {
    try {
      const {data} = await axios.post(backendUrl + '/api/auth/' + action)
      if (!data.success) return toast.error(data.message)
      if (action === 'send-verify-otp') return navigate('/email-verify')
      setUserData(false)
      setIsLoggedIn(false)
      navigate('/')
    } catch { toast.error('Request failed. Please try again.') }
  }
  return <header className="mast"><nav className="wrap">
    <Link to="/"><img width="152" src="/logo.svg" alt="PerfectMe"/></Link>
    {userData ? <>
      <Link to="/app" className="navlink">My resumes</Link>
      {import.meta.env.VITE_EMAIL_ENABLED !== 'false' && !userData.isAccountVerified && <button className="quiet" aria-label="Verify email" onClick={() => account('send-verify-otp')}><ShieldCheck size={17}/><span>Verify email</span></button>}
      <b className="avatar" title={userData.name}>{userData.name.slice(0,1).toUpperCase()}</b>
      <button aria-label="Log out" title="Log out" onClick={() => account('logout')}><LogOut size={19}/></button>
    </> : <><Link to="/login">Log in</Link><Link className="primary" to="/login?state=register">Get started</Link></>}
  </nav></header>
}
