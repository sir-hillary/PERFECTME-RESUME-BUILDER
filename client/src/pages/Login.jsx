import {useContext,useState} from 'react'
import {Link,useNavigate,useSearchParams} from 'react-router-dom'
import {ArrowRight,Eye,EyeOff,LockKeyhole,Mail,UserRound} from 'lucide-react'
import {AppContext} from '../context/AppContext'
import {collection,example} from '../components/collection'
import ResumePreview from '../components/ResumePreview'

export default function Login(){
  const {backendUrl,axios,getUserData} = useContext(AppContext)
  const [params,setParams] = useSearchParams()
  const navigate = useNavigate()
  const signup = params.get('state')==='register'
  const chosen = params.get('design')
  const selected = Object.hasOwn(collection,chosen)
  const design = selected ? chosen : signup ? 'classic' : 'minimal-image'
  const [busy,setBusy] = useState(false)
  const [visible,show] = useState(false)
  const [error,setError] = useState('')
  function switchMode(){
    setError('')
    show(false)
    const next = new URLSearchParams(params)
    next.set('state',signup?'login':'register')
    setParams(next)
  }
  async function submit(e){
    e.preventDefault()
    if (busy) return
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    if (signup && !fields.name.trim()) return setError('Enter your name to continue.')
    setBusy(true)
    setError('')
    try {
      const {data} = await axios.post(backendUrl+'/api/auth/'+(signup?'register':'login'),fields)
      if (!data.success) return setError(data.message)
      await getUserData()
      navigate(selected?'/app?design='+design:'/app',{replace:true})
    } catch (err) {
      setError(err.response?.data?.message || 'Could not connect. Please try again.')
    } finally {setBusy(false)}
  }
  return <main className="access">
    <header className="account-top wrap">
      <Link to="/"><img src="/logo.svg" width="152" alt="PerfectMe home"/></Link>
      <span><span>{signup?'Already have an account?':'New to PerfectMe?'}</span>
        <button disabled={busy} onClick={switchMode}>{signup?'Log in':'Sign up'}</button>
      </span>
    </header>
    <div className="account-body wrap">
      <form className="entry-form" onSubmit={submit} onInput={()=>setError('')}>
        <div className="section-kicker">{signup?'Create your account':'Your workspace'}</div>
        <h1>{signup?'Get ':'Welcome '}<em>{signup?'started.':'back.'}</em></h1>
        <p>{selected ? 'Your '+collection[design].name+' template is ready. '+(signup?'Sign up':'Log in')+' to make it yours.' :
          signup?'Build your first resume and save it as you go.':'Log in to pick up where you left off.'}</p>
        {signup && <label>Full name
          <span className="entry-box"><UserRound size={18}/><input name="name" placeholder="Name" autoComplete="name" required disabled={busy}/></span>
        </label>}
        <label>Email address
          <span className="entry-box"><Mail size={18}/><input name="email" type="email" placeholder="Email address" autoComplete="email" required disabled={busy}/></span>
        </label>
        <div className="password-row"><label htmlFor="password">Password</label>{import.meta.env.VITE_EMAIL_ENABLED !== 'false' && !signup && <Link to="/reset-password">Forgot password?</Link>}</div>
        <div className="entry-box"><LockKeyhole size={18}/>
          <input id="password" type={visible?'text':'password'} name="password" minLength={signup?12:undefined} placeholder={signup?'At least 12 characters':'Password'} autoComplete={signup?'new-password':'current-password'} required disabled={busy}/>
          <button type="button" aria-label={visible?'Hide password':'Show password'} onClick={()=>show(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button>
        </div>
        {import.meta.env.VITE_EMAIL_ENABLED === 'false' && <small>Password reset is unavailable. Keep your password safe.</small>}
        {error && <p role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy}>{busy?'Please wait…':signup?'Create account':'Log in'}<ArrowRight size={18}/></button>
        <div className="account-switch">{signup?'Already have an account?':'New to PerfectMe?'} <button type="button" disabled={busy} onClick={switchMode}>{signup?'Log in':'Create account'}</button></div>
      </form>
      <aside className="account-art" style={{'--hue':collection[design].color}}>
        <div className="stage" aria-hidden="true" inert>
          <div className="arch"/>
          <div className="folio"><ResumePreview sample data={example(design)}/></div>
          <svg viewBox="0 0 90 90" fill="currentColor" className="star"><path d="M45 0Q46 44 90 45Q46 46 45 90Q44 46 0 45Q44 44 45 0"/></svg>
        </div>
        <div className="caption">{collection[design].name} <span/> PerfectMe collection</div>
      </aside>
    </div>
  </main>
}
