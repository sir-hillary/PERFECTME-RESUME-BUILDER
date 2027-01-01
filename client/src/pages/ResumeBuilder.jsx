import {AppContext} from '../context/AppContext'
import {useContext,useEffect,useState} from 'react'
import {Link,useParams,useBlocker} from 'react-router-dom'
import {toast} from 'react-toastify'
import {ArrowLeft,ArrowUp,ArrowDown,Undo2,Redo2,Printer,FileText,Share2} from 'lucide-react'
import {resumes} from '../api/resumes'
import ResumePreview from '../components/ResumePreview'
import {asText,headings,orderFor} from '../components/resumeSections'
import DesignBar from '../components/DesignBar'
import {UserRound,AlignLeft,BriefcaseBusiness,FolderOpen,GraduationCap,Shapes,PlusCircle,SlidersHorizontal,ListChecks,LockKeyhole,Globe,CloudCheck,Eye,PencilLine} from 'lucide-react'
import './studio.css'
import PersonalInfoForm from '../components/forms/PersonalInfoForm'
import ProfessionalSummary from '../components/forms/ProfessionalSummary'
import ExperienceForm from '../components/forms/ExperienceForm'
import EducationForm from '../components/forms/EducationForm'
import ProjectForm from '../components/forms/ProjectForm'
import SkillsForm from '../components/forms/SkillsForm'
import ExtraSections from '../components/forms/ExtraSections'

const forms = {personal_info:PersonalInfoForm,professional_summary:ProfessionalSummary,experience:ExperienceForm,
  education:EducationForm,project:ProjectForm,skills:SkillsForm,extras:ExtraSections}
const icons = {personal_info:UserRound,professional_summary:AlignLeft,experience:BriefcaseBusiness,project:FolderOpen,education:GraduationCap,skills:Shapes,extras:PlusCircle,layout:SlidersHorizontal,review:ListChecks}
const tabs = {personal_info:'Personal info',...headings,extras:'More sections',layout:'Layout',review:'Review'}

function LayoutOptions({data,change}){
  const order = orderFor(data)
  function move(i,delta){
    const next = order.slice()
    next.splice(i+delta,0,...next.splice(i,1))
    change('section_order',next)
  }
  return <div className="extra">
    <h3>Page setup</h3>
    <div className="flex gap-4">
      <label>Paper<select value={data.paper} onChange={e=>change('paper',e.target.value)}>
        <option value="letter">US Letter</option><option>A4</option></select></label>
      <label>Spacing<select value={data.density} onChange={e=>change('density',e.target.value)}>
        <option value="compact">Compact</option><option value="normal">Normal</option><option value="relaxed">Relaxed</option></select></label>
    </div>
    <h3>Section order</h3>
    <p>Empty sections are omitted. Atelier keeps skills and education in the sidebar.</p>
    {order.map((key,i)=><div className="order-row" key={key}>
      <span className="mr-auto">{headings[key]}</span>
      <button disabled={!i} aria-label={'Move '+headings[key]+' up'} onClick={()=>move(i,-1)}><ArrowUp size={17}/></button>
      <button disabled={i===order.length-1} aria-label={'Move '+headings[key]+' down'} onClick={()=>move(i,1)}><ArrowDown size={17}/></button>
    </div>)}
  </div>
}

function Review({data,select}){
  const info = data.personal_info
  const checks = [
    ['personal_info','Add your full name',info.full_name?.trim()],
    ['personal_info','Check your contact email',/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(info.email)],
    ['professional_summary','Write a short introduction',data.professional_summary.trim()],
    ['experience','Describe a role or project', [...data.experience,...data.project].some(row=>row.description?.trim())],
    ['experience','Check your employment dates',data.experience.every(row=>row.is_current || !row.end_date || row.start_date<=row.end_date)],
    ['skills','List your relevant skills',data.skills.length],
    ['education','Include education or training',data.education.some(row=>row.institution || row.degree) || data.extras?.some(row=>row.heading==='Certifications' && row.title)]
  ]
  const missing = checks.filter(([, ,ok])=>!ok)
  return <div className="extra">
    <h3>Resume review</h3>
    <p>{asText(data).split(/\s+/).filter(Boolean).length} words including headings. These optional checks run in your browser.</p>
    {missing.length ? missing.map(([key,label])=><button className="order-row w-full" key={label} onClick={()=>select(key)}>{label} →</button>) : <p>All basic checks passed.</p>}
    <p className="mt-4">Before exporting, check your dates, replace vague claims with specific results and review the page breaks in print preview.</p>
  </div>
}

function exportText(data){
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([asText(data)],{type:'text/plain;charset=utf-8'}))
  link.download = data.title+'.txt'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

export default function ResumeBuilder(){
  const {resumeId} = useParams()
  return <Editor key={resumeId} id={resumeId}/>
}

function Editor({id}){
  const [data,setData] = useState(null)
  const [saved,setSaved] = useState(null)
  const [revision,setRevision] = useState('')
  const [history,setHistory] = useState([])
  const [future,setFuture] = useState([])
  const [active,select] = useState('personal_info')
  const [busy,setBusy] = useState(false)
  const [failure,setFailure] = useState('')
  const [expanded,expand] = useState(false)
  const [preview,showPreview] = useState(false)
  const [shareId,setShareId] = useState(null)
  const [visible,setVisible] = useState(false)
  const dirty = Boolean(data && data!==saved)

  useEffect(()=>{
    let active = true
    resumes.get(id).then(({data})=>{
      if (!active) return
      setRevision(data.updatedAt)
      setVisible(data.public)
      setShareId(data.shareId)
      setSaved(data)
      setData(data)
      document.title = data.title
    }).catch(()=>setData(false))
    return ()=>{active=false;document.title='PerfectMe Resume Builder'}
  },[id])

  // Include browser Back and Forward when protecting unsaved edits.
  const {isLoggedIn} = useContext(AppContext)
  const blocker = useBlocker(({currentLocation,nextLocation})=>
    isLoggedIn && dirty && currentLocation.pathname!==nextLocation.pathname)
  useEffect(()=>{
    if (blocker.state!=='blocked') return
    if (window.confirm('Leave without saving your latest edits?')) blocker.proceed()
    else blocker.reset()
  },[blocker])

  useEffect(()=>{
    if (!dirty) return
    function warn(event){event.preventDefault();event.returnValue=true}
    function logout(event){
      if (event.target.closest('button[aria-label="Log out"]') && !window.confirm('Log out without saving your edits?')){
        event.preventDefault()
        event.stopPropagation()
      }
    }
    document.addEventListener('click',logout,true)
    window.addEventListener('beforeunload',warn)
    return ()=>{window.removeEventListener('beforeunload',warn);document.removeEventListener('click',logout,true)}
  },[dirty])

  useEffect(()=>{
    if (!dirty || visible || busy || failure) return
    const timer = setTimeout(()=>write(id,data,revision,false,true),950)
    return ()=>clearTimeout(timer)

  },[dirty,visible,busy,failure,id,data,revision])

  async function write(id,snapshot,version,publish,auto){
    setBusy(true)
    try {
      const response = await resumes.patch(id,{...snapshot,public:publish},{headers:{'If-Match':version}})
      setRevision(response.data.updatedAt)
      setVisible(publish)
      setShareId(response.data.shareId)
      setSaved(snapshot)
      setFailure('')
      if (!auto) toast.success('Resume saved')
    } catch(error){
      setFailure(error.response?.status===401 ? 'Session expired. Download your text before signing in again.' : error.response?.status===409 ? 'Another tab changed this resume. Download your text before reloading.' :
        error.response?.data?.message || 'Save failed. Check your connection and retry.')
    } finally {setBusy(false)}
  }
  if (!data) return <Link className="block p-8" to="/app">{data===false?'Resume unavailable. Return to dashboard':'Loading…'}</Link>

  function change(key,value){
    setHistory([...history.slice(-39),data])
    setFuture([])
    setData({...data,[key]:value})
  }
  function undo(){
    setFuture([...future,data])
    setData(history.at(-1))
    setHistory(history.slice(0,-1))
  }
  function redo(){
    setHistory([...history,data])
    setData(future.at(-1))
    setFuture(future.slice(0,-1))
  }
  function toggle(){
    if (!visible && !window.confirm('Save and publish this resume, including contact information, to anyone with the link?')) return
    write(id,data,revision,!visible,false)
  }
  const Form = forms[active]
  const keys = Object.keys(tabs)
  const step = keys.indexOf(active)
  const sections = keys.slice(0,7)
  function populated(key){
    if(key==='personal_info')return Boolean(data.personal_info.full_name?.trim())
    return typeof data[key]==='string'?Boolean(data[key].trim()):data[key]?.some(row=>Object.values(row).some(v=>typeof v==='string' && v.trim()))
  }
  const count = sections.filter(populated).length
  return <main className={'editor studio'+(expanded?' expanded':'')+(preview?' mobile-preview':'')}>
    <div className="workspace-bar">
      <div><Link className="quiet text-sm" to="/app"><ArrowLeft size={16}/>My resumes</Link>
        <h1 className="text-2xl font-bold mt-2 break-words">{data.title}</h1>
      </div>
      <div className="tools">
        <button className="mobile-switch" onClick={()=>showPreview(!preview)}>{preview?<><PencilLine size={15}/>Edit</>:<><Eye size={15}/>Preview</>}</button>
        {visible && shareId && <button onClick={()=>window.prompt('Copy the public link',location.origin+'/view/'+shareId)}><Share2 size={15}/>Share</button>}
        <button disabled={busy} onClick={toggle}>{visible?<Globe size={15}/>:<LockKeyhole size={15}/>}{visible?'Public':'Private'}</button>
        <button onClick={()=>exportText(data)}><FileText size={15}/>Text</button>
        <button onClick={()=>window.print()}><Printer size={15}/>Print PDF</button>
      </div>
    </div>
    <div className="studio-grid">
      <aside className="outline-panel">
        <div className="outline-top"><span>Sections</span><b>{count} / 7</b></div>
        <div className="fill-track"><div style={{width:count/7*100+'%'}}/></div>
        <nav className="tablist" aria-label="Resume sections">{keys.map(key=>{
          const Icon=icons[key]
          return <button key={key} aria-pressed={active===key} onClick={()=>select(key)}><Icon size={17}/>{tabs[key]}{sections.includes(key) && populated(key) && <i/>}</button>
        })}</nav>
      </aside>
      <section id="resume-fields" className="editor-panel">
        <div className="edit-actions">
          <button aria-label="Undo" title="Undo" disabled={!history.length} onClick={undo}><Undo2 size={17}/></button>
          <button aria-label="Redo" title="Redo" disabled={!future.length} onClick={redo}><Redo2 size={17}/></button>
          <small role="status">{!busy && !failure && !dirty && <CloudCheck size={15}/>}{busy?'Saving…':failure?'Not saved':dirty?(visible?'Unpublished changes':'Waiting to save…'):visible?'Manual save':'Autosave on'}</small>
          <button disabled={busy} className="chip" onClick={()=>write(id,data,revision,visible,false)}>Save Changes</button>
        </div>
        {visible && !shareId && <p>Save to generate a new sharing link. Previous links have expired.</p>}
        {failure && <p role="alert" className="text-red-700 mb-3 text-sm">{failure}</p>}
        {Form && <Form onPhoto={image=>setData(current=>({...current,personal_info:{...current.personal_info,image}}))} key={active} data={data[active]??[]} onChange={value=>change(active,value)}/>}
        {active==='layout' && <LayoutOptions data={data} change={change}/>}
        {active==='review' && <Review data={data} select={select}/>}
        <div className="section-footer">
          <button className="chip" disabled={!step} onClick={()=>select(keys[step-1])}>Previous</button>
          {step<keys.length-1 && <button className="chip" onClick={()=>select(keys[step+1])}>Next · {tabs[keys[step+1]]} →</button>}
        </div>
      </section>
      <div className="proof">
        <DesignBar data={data} change={change} expanded={expanded} expand={expand}/>
        <div className="preview-bed">
          <div className="proof-heading"><span>Live preview</span><span>{data.paper==='A4'?'A4':'US Letter'} · {data.density||'normal'}</span></div>
          <ResumePreview data={data}/>
        </div>
      </div>
    </div>
  </main>
}
