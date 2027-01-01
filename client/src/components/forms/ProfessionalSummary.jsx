import {useEffect,useRef,useState} from 'react'
import {Sparkles, ShieldCheck, X, Check, LoaderCircle, ArrowRight} from 'lucide-react'
import axios from 'axios'

const modes = {polish:'Polish wording',shorten:'Make shorter',active:'Use active voice'}
const words = value => value.trim() ? value.trim().split(/\s+/).length : 0

function WritingDialog({source,apply,close}){
  const dialog = useRef(null)
  const request = useRef(null)
  const [mode,setMode] = useState('polish')
  const [suggestion,setSuggestion] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')

  useEffect(()=>{
    dialog.current.showModal()
    return ()=>request.current?.abort()
  },[])

  async function allowOnce(){
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    try {
      const {data} = await axios.post((import.meta.env.VITE_BACKEND_URL || '')+'/api/writing/summary',
        {consent:true,mode,text:source,requestId:crypto.randomUUID()},
        {signal:controller.signal,withCredentials:true})
      setSuggestion(data.suggestion)
    } catch (err) {
      if (controller.signal.aborted) return
      const messages = {
        401:'Sign in again to use writing help.',
        409:'A request is already running or this approval has been used.',
        502:'The model returned an incomplete draft. Try a shorter summary.',
        504:'The model took too long. Your original text is unchanged.'
      }
      setError(messages[err.response?.status] || 'Could not reach local writing help. Check that Ollama is running with qwen2.5-coder:3b installed.')
    } finally {setBusy(false)}
  }

  return <dialog className="writing-dialog" ref={dialog} onCancel={close} aria-labelledby="writing-heading">
    <div className="assist-heading"><span><Sparkles size={19}/></span>Writing assistant
      <button aria-label="Close writing assistant" onClick={close}><X size={20}/></button>
    </div>
    <h2 id="writing-heading">{suggestion?'Review your rewrite':busy?'Working on your summary…':'How can we help?'}</h2>
    {!suggestion && !busy && !error && <div className="mode-row">
      {Object.entries(modes).map(([key,label])=><button key={key} aria-pressed={mode===key} onClick={()=>setMode(key)}>{label}</button>)}
    </div>}
    <div className={suggestion?'comparison paired':'comparison'}>
      <section><strong>Your summary · {words(source)} words</strong><p>{source}</p></section>
      {suggestion && <section><strong>Suggestion · {words(suggestion)} words</strong><p>{suggestion}</p></section>}
    </div>
    {error ? <p role="alert">{error}</p> : <div className="privacy-note"><ShieldCheck size={20}/>
      <p>{suggestion?'Check every fact and number before applying. You can undo this change in the editor.':
      busy?'Ollama is running locally. Your original stays in place until you accept a suggestion.':
      'Ollama on this computer gets only this summary and your editing choice. Each rewrite needs your permission. No cloud service is used.'}</p>
    </div>}
    <footer>
      <button onClick={close}>{suggestion?'Discard':busy?'Stop generation':error?'Close':'Cancel'}</button>
      {suggestion ? <button className="primary" onClick={()=>apply(suggestion)}><Check size={16}/>Use suggestion</button> :
      !error && <button className="primary" disabled={busy} onClick={allowOnce}>{busy?<><LoaderCircle className="animate-spin" size={16}/>Rewriting…</>:<>Allow once & rewrite <ArrowRight size={16}/></>}</button>}
    </footer>
  </dialog>
}

export default function ProfessionalSummary({data,onChange}){
  const [open,setOpen] = useState(false)
  return <div className="extra summary-edit">
    <h3>Professional summary</h3>
    <p>Introduce your role, a specific achievement and what you bring to your next team.</p>
    <div className="writing-pad">
      <textarea aria-label="Professional summary" rows={7} placeholder="I’m a product designer who…" value={data} onChange={e=>onChange(e.target.value)}/>
      <div><span>{words(data)} words</span><span>{data.length} characters</span></div>
    </div>
    {import.meta.env.DEV && <div className="assistant-card">
      <div className="assist-heading"><span><Sparkles size={17}/></span>Writing assistant <small>Optional</small></div>
      <p>{data.length>2500?'Trim to 2,500 characters for writing help.':data.trim()?'Polish, shorten or sharpen your draft. Review what you’ll share before allowing a rewrite.':'Write a first draft above to unlock local editing suggestions.'}</p>
      <button disabled={!data.trim() || data.length>2500} onClick={()=>setOpen(true)}>Explore AI options <ArrowRight size={15}/></button>
    </div>}
    {open && <WritingDialog source={data} close={()=>setOpen(false)} apply={text=>{onChange(text);setOpen(false)}}/>}
  </div>
}
