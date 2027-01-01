import {ArrowUp,ArrowDown} from 'lucide-react'

export default function MoveEntry({data,index,onChange}){
  if (data.length<2) return null
  function move(delta){
    const next = [...data]
    next.splice(index+delta,0,...next.splice(index,1))
    onChange(next)
  }
  return <div className="ml-auto mr-3 flex gap-2">
    <button aria-label="Move entry up" disabled={!index} onClick={()=>move(-1)}><ArrowUp size={16}/></button>
    <button aria-label="Move entry down" disabled={index===data.length-1} onClick={()=>move(1)}><ArrowDown size={16}/></button>
  </div>
}
