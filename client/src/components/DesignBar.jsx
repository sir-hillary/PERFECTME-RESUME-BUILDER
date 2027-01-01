import {useState} from 'react'
import {ChevronDown,Check,Maximize2,Minimize2,PanelsTopLeft} from 'lucide-react'

import {collection,example} from './collection'
import ResumePreview from './ResumePreview'
const accents = ['#3b82f6','#6246df','#253553','#087b71','#b34555','#995419']
export default function DesignBar({data,change,expanded,expand}){
  const [open,setOpen] = useState(false)
  return <div className="design-bar" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}} onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}>
    <button className="design-trigger" aria-label="Template" aria-expanded={open} onClick={()=>setOpen(!open)}><PanelsTopLeft size={16}/>{collection[data.template].name} <ChevronDown size={14}/></button>
    {open && <div className="template-menu">{Object.entries(collection).map(([id,{name}])=>
      <button key={id} aria-pressed={data.template===id} onClick={()=>{change('template',id);setOpen(false)}}>
        <div className="design-mini" aria-hidden="true" inert><ResumePreview sample data={example(id,data.accent_color)}/></div>{name}
      </button>)}</div>}
    <div className="colors">
      {accents.map(color=><button key={color} aria-label={'Accent '+color} aria-pressed={data.accent_color.toLowerCase()===color} style={{backgroundColor:color}} onClick={()=>change('accent_color',color)}>{data.accent_color.toLowerCase()===color && <Check size={13}/>}</button>)}
      <label title="Custom accent"><input type="color" aria-label="Custom accent" value={data.accent_color} onChange={e=>change('accent_color',e.target.value)}/></label>
    </div>
    <button className="expand-preview" aria-label={expanded?'Return to editor':'Expand preview'} title={expanded?'Return to editor':'Expand preview'} onClick={()=>expand(!expanded)}>{expanded?<Minimize2 size={18}/>:<Maximize2 size={18}/>}</button>
  </div>
}
