import {sectionsFor} from './resumeSections'
import './resume.css'

function Contact({info}){
  const items = [info.email,info.phone,info.location,info.linkedin,info.website]
  if (!items.some(Boolean)) return null
  return <div className="contacts">
    {items.map((value,i)=>value && (i<3 ? <span key={i}>{value}</span> :
      <a key={i} href={/^https?:\/\//i.test(value)?value:'https://'+value} rel="noreferrer" target="_blank">{value.replace(/^https?:\/\//i,'')}</a>))}
  </div>
}

export default function ResumePreview({data,sample=false}){
  const info = data.personal_info
  const portrait = data.template==='minimal-image'
  const name = info.full_name?.trim() || 'Your Name'
  const initials = name.split(/\s+/).filter((_,i,list)=>i===0||i===list.length-1).map(word=>word[0]).join('')
  const sections = sectionsFor(data)
  const sidebar = row=>['education','skills'].includes(row.key)
  function render(rows){
    return rows.map(({key,heading,rows:items})=><section key={key+':'+heading} className={'cv-'+key}>
      <h2>{heading}</h2>
      <div className="entries">{items.map((row,index)=><article key={index}>
        {(row.title || row.date) && <div className="entry-title"><strong>{row.title}</strong><small>{row.date}</small></div>}
        {row.subtitle && <div className="entry-subtitle">{row.subtitle}</div>}
        {key==='skills' ? <ul>{data.skills.map((skill,i)=><li key={i}>{skill}</li>)}</ul> : row.detail && <p>{row.detail}</p>}
      </article>)}</div>
    </section>)
  }
  return <>
    {!sample && <style>{'@page { size: '+(data.paper==='A4'?'A4':'letter')+'; margin: 12mm; }'}</style>}
    <div id={sample?undefined:'resume-preview'} className={'cv '+data.template+' '+(data.density||'normal')} style={{'--accent':data.accent_color}}>
      <header>
        {portrait && (info.image ? <img src={info.image} alt=""/> : <div className="initials" aria-hidden="true">{initials}</div>)}
        <div className="identity"><h1>{name}</h1>{info.profession && <p>{info.profession}</p>}</div>
        {!portrait && <Contact info={info}/>}
      </header>
      {portrait ? <div className="columns">
        <aside><Contact info={info}/>{render(sections.filter(sidebar))}</aside>
        <div>{render(sections.filter(row=>!sidebar(row)))}</div>
      </div> : render(sections)}
    </div>
  </>
}
