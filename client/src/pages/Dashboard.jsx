import {useEffect,useState,useContext} from 'react'
import {Link,useNavigate} from 'react-router-dom'
import {Copy, Plus, Pencil, Trash2, Lock, Globe, ArrowUpRight, X, Search, Check, ArrowRight, FilePlus2} from 'lucide-react'
import {toast} from 'react-toastify'
import './dashboard.css'
import ResumePreview from '../components/ResumePreview'
import {collection,example} from '../components/collection'
import {resumes} from '../api/resumes'
import {AppContext} from '../context/AppContext'

function TemplateChoices({initial,choose}){
  return <div className="choices">{Object.entries(collection).map(([key,design])=>{
    const content = <>
      <div className="choice-print" inert aria-hidden="true"><ResumePreview sample data={example(key)}/></div>
      <span>{design.name}{choose?<Plus size={16}/>:<Check size={15}/>}</span>
    </>
    return choose ? <button type="button" key={key} onClick={()=>choose(key)}>{content}</button> :
      <label key={key}><input type="radio" name="design" value={key} defaultChecked={key===(initial||'classic')}/>{content}</label>
  })}</div>
}

function Miniature({item}){
  const data = {
    template:item.template,accent_color:item.accent_color,
    personal_info:item.personal_info||{},professional_summary:item.professional_summary?.slice(0,260),
    education:[],skills:[],experience:[],project:[]
  }
  return <div className="mini" style={{'--tint':item.accent_color}} aria-hidden="true" inert>
    <div className="snapshot">
      <ResumePreview sample data={data}/>
      {!data.professional_summary && <div className="empty-lines"><i/><i/><i/></div>}
    </div>
    <span>{collection[item.template].name}</span><ArrowUpRight size={19}/>
  </div>
}

export default function Dashboard(){
  const [items,setItems] = useState(null)
  const [query,setQuery] = useState('')
  const [dialog,setDialog] = useState(()=>{
    const design = new URLSearchParams(window.location.search).get('design')
    return Object.hasOwn(collection,design) ? {action:'Create',design} : null
  })
  const [busy,setBusy] = useState(false)
  const {userData} = useContext(AppContext)
  const navigate = useNavigate()
  useEffect(() => {
    resumes.get('').then(({data}) => setItems(data)).catch(() => setItems(false))
  },[])
  function dismiss(){
    if (window.location.search.includes('design=')) navigate('/app',{replace:true})
    setDialog(null)
  }
  async function copy(id){
    try {
      const {data} = await resumes.post(id + "/copy")
      navigate("/app/builder/" + data._id)
    } catch { toast.error("Could not duplicate resume") }
  }
  async function submit(event){
    event.preventDefault()
    if (busy) return
    const title = new FormData(event.currentTarget).get('title')?.trim()
    const id = dialog.item?._id
    if (!title && dialog.action !== 'Delete') return toast.error('Please enter a title.')
    setBusy(true)
    try {
      if (!id) {
        const design = new FormData(event.currentTarget).get('design')
        const {data} = await resumes.post('',{title,template:design,accent_color:collection[design].color})
        return navigate('/app/builder/' + data._id,{replace:Boolean(dialog.design)})
      }
      const rest = items.filter(item => item._id !== id)
      if (dialog.action === 'Delete') {
        await resumes.delete(id)
        setItems(rest)
      } else {
        const {data} = await resumes.patch(id,{title})
        setItems([data,...rest])
      }
      setDialog(null)
    } catch { toast.error('Could not update your resumes. Please try again.') }
    finally { setBusy(false) }
  }
  const start = design=>setDialog({action:'Create',design})
  const firstName = userData?.name?.trim().split(/\s+/)[0]
  const filtered = (items || []).filter(item => item.title.toLowerCase().includes(query.toLowerCase()))
  return <main className="wrap desk">
    <section className="welcome">
      <div><div className="section-kicker">Your workspace</div>
        <h1>Welcome{firstName && <>, <em>{firstName}.</em></>}</h1>
        <p>{items?.length ? 'Continue editing or tailor a new version to your next role.' : 'Choose a template to get started. You can switch designs anytime.'}</p>
      </div>
      <button className="primary" onClick={()=>start()}><Plus size={19}/>Create Resume</button>
    </section>
    {items?.length > 0 && <div className="library"><h2>My resumes <small>{items.length}</small></h2>
      <label><Search size={17}/><input aria-label="Search resumes" type="search" placeholder="Search resumes" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    </div>}
    {items === null ? <p role="status">Loading resumes…</p> : items === false ? <button onClick={()=>location.reload()}>Couldn’t load resumes. Retry</button> :
      !items.length ? <section className="empty">
        <h2>Start with a <em>template.</em></h2>
        <TemplateChoices choose={start}/>
      </section> : !filtered.length ? <div className="no-match">No titles match your search. <button onClick={()=>setQuery('')}>Clear search</button></div> :
      <section className="cards">{filtered.map(item => <article key={item._id}>
        <Link to={'/app/builder/'+item._id}>
          <Miniature item={item}/>
          <h3>{item.title}</h3>
        </Link>
        <div className="details"><span>{item.public ? <Globe size={14}/> : <Lock size={14}/>}{item.public ? 'Public' : 'Private'}</span>
          <time dateTime={item.updatedAt}>{new Date(item.updatedAt).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}</time>
        </div>
        <div className="card-actions">
          <Link to={'/app/builder/'+item._id}>Edit resume <ArrowRight size={15}/></Link>
          <button title="Duplicate as a private resume" aria-label="Duplicate" onClick={()=>copy(item._id)}><Copy size={16}/></button>
          <button title="Rename" aria-label="Rename" onClick={()=>setDialog({action:'Rename',item})}><Pencil size={16}/></button>
          <button title="Delete" aria-label="Delete" onClick={()=>setDialog({action:'Delete',item})}><Trash2 size={16}/></button>
        </div>
      </article>)}
      <button className="new-card" onClick={()=>start()}><FilePlus2 size={26}/>Create another resume</button>
      </section>}
    {dialog && <dialog className={dialog.item?'manage':'create'} aria-labelledby="dialog-title" ref={node=>{if(node && !node.open) node.showModal()}} onCancel={dismiss}>
      <form onSubmit={submit}><button className="close" type="button" aria-label="Close" onClick={dismiss}><X size={20}/></button>
        <h2 id="dialog-title">{dialog.action} <em>resume</em></h2>
        {dialog.action === 'Delete' ? <p>Delete “{dialog.item.title}”? This cannot be undone.</p> :
          <label className="title-field">Resume title<input autoFocus name="title" required maxLength={100} placeholder="e.g. Product designer" defaultValue={dialog.item?.title}/></label>}
        {!dialog.item && <fieldset><legend>Choose a template</legend><TemplateChoices initial={dialog.design}/></fieldset>}
        <button disabled={busy} className={'primary '+(dialog.action==='Delete'?'danger':'')} type="submit">{busy?'Please wait…':dialog.action+' resume'}<ArrowRight size={16}/></button>
      </form>
    </dialog>}
  </main>
}
