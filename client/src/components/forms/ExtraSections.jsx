import {ArrowUp,ArrowDown,Trash2} from 'lucide-react'

export default function ExtraSections({data,onChange}){
  function move(index,delta){
    const next = [...data]
    next.splice(index+delta,0,...next.splice(index,1))
    onChange(next)
  }
  function add(heading){
    onChange([...data,{heading,title:'',detail:'',date:''}])
  }
  return <div className="extra">
    <h3>Additional sections</h3>
    <p>Choose a starting point or write your own heading. Matching headings are grouped together.</p>
    <div className="flex gap-2 flex-wrap my-4">
      {['Certifications','Languages','Awards','Volunteering','Publications','Custom'].map(name =>
        <button className="chip" key={name} onClick={()=>add(name==='Custom'?'':name)}>+ {name}</button>)}
    </div>
    {data.map((entry,index)=><fieldset key={index}>
      <div className="flex gap-3 items-center mb-2">
        <b className="mr-auto">Entry {index+1}</b>
        <button aria-label="Move up" disabled={!index} onClick={()=>move(index,-1)}><ArrowUp size={17}/></button>
        <button aria-label="Move down" disabled={index===data.length-1} onClick={()=>move(index,1)}><ArrowDown size={17}/></button>
        <button aria-label="Remove entry" onClick={()=>onChange(data.filter((_,i)=>index!==i))}><Trash2 size={17}/></button>
      </div>
      {Object.entries({heading:'Section heading',title:'Title or qualification',date:'Date or level',detail:'Details'}).map(([key,label])=>{
        const Input = key==='detail'?'textarea':'input'
        return <label key={key}>{label}<Input value={entry[key]||''} onChange={e=>onChange(data.map((row,i)=>i===index?{...row,[key]:e.target.value}:row))}/></label>
      })}
    </fieldset>)}
  </div>
}
