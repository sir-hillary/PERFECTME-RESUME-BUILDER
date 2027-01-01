import {useContext,useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowRight,ArrowLeft,Download,LockKeyhole,PanelsTopLeft} from 'lucide-react'
import Navbar from '../components/Navbar'
import ResumePreview from '../components/ResumePreview'
import {collection,example} from '../components/collection'
import {AppContext} from '../context/AppContext'
import './landing.css'

const designs=Object.keys(collection)
export default function Home(){
  const {isLoggedIn} = useContext(AppContext)
  const [index,setIndex]=useState(0)
  const template=designs[index]
  const selected=collection[template]
  const destination=(isLoggedIn?'/app?':'/login?state=register&')+'design='+template
  function step(delta){ setIndex(i=>(i+delta+designs.length)%designs.length) }
  return <div className="landing"><Navbar/>
    <main className="wrap showcase">
      <section className="pitch">
        <div className="kicker"><i/>PerfectMe resume studio</div>
        <h1>Your career,<br/><em>in focus.</em></h1>
        <p>Give your best work room to stand out. Choose a design, make it yours, and leave with a resume ready to share.</p>
        <div className="launch">
          <Link className="primary" to={destination}>Create a resume <ArrowRight size={19}/></Link>
          <a href="#designs">Explore templates</a>
        </div>
        <small><LockKeyhole size={14}/> Private until you choose to share</small>
      </section>
      <section className="gallery" aria-label="Interactive resume preview" style={{'--hue':selected.color}}>
        <div className="stage">
          <div className="arch"/>
          <div className="folio" key={template} aria-hidden="true" inert>
            <ResumePreview sample data={example(template)}/>
          </div>
          <svg viewBox="0 0 90 90" fill="currentColor" className="star" aria-hidden="true">
            <path d="M45 0Q46 44 90 45Q46 46 45 90Q44 46 0 45Q44 44 45 0"/>
          </svg>
        </div>
        <div className="gallery-controls">
          <button onClick={()=>step(-1)} aria-label="Previous template"><ArrowLeft size={18}/></button>
          <div aria-live="polite"><small>0{index+1} / 04</small>{selected.name}</div>
          <button onClick={()=>step(1)} aria-label="Next template"><ArrowRight size={18}/></button>
        </div>
        <Link className="mobile-use" to={destination}>Use {selected.name} <ArrowRight size={16}/></Link>
      </section>
    </main>
    <section id="designs" className="wrap collection">
      <div className="kicker"><i/>The collection</div>
      <h2>Find your style.</h2>
      <div className="collection-grid">
        {designs.map((key,i)=><button key={key} aria-pressed={index===i} onClick={()=>{setIndex(i);document.querySelector('.gallery').scrollIntoView({block:'center'})}}>
          <div className="thumbnail" inert aria-hidden="true"><ResumePreview sample data={example(key)}/></div>
          <span>{collection[key].name}<ArrowRight size={17}/></span>
        </button>)}
      </div>
      <Link className="primary" to={destination}>Use {selected.name} <ArrowRight size={17}/></Link>
    </section>
    <section className="wrap benefits">
      <article><PanelsTopLeft/> <b>Switch designs anytime</b><p>Your details move with you when you change templates.</p></article>
      <article><LockKeyhole/> <b>Control access</b><p>Turn your public link on or off whenever you like.</p></article>
      <article><Download/> <b>Take a copy with you</b><p>Export a PDF or download plain text for an application form.</p></article>
    </section>
  </div>
}
