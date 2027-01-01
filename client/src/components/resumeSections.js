export const headings = {
  professional_summary:'Summary', experience:'Experience', project:'Projects',
  education:'Education', skills:'Skills', extras:'Additional sections'
}
export function orderFor(data){
  return [...new Set([...(data.section_order||[]), ...Object.keys(headings)])]
}

function month(value){
  if (!value) return ''
  const [year,number] = value.split('-')
  return new Date(year,number-1).toLocaleDateString('en-US',{month:'short',year:'numeric'})
}

export function entries(data,key){
  switch (key){
    case 'experience': return data.experience.map(job=>({
      title:job.position,subtitle:job.company,detail:job.description,
      date:[month(job.start_date),job.is_current?'Present':month(job.end_date)].filter(Boolean).join(' – ')
    }))
    case 'education': return data.education.map(school=>({
      title:[school.degree,school.field].filter(Boolean).join(' in '),
      subtitle:school.institution,detail:school.gpa && 'GPA '+school.gpa,date:month(school.graduation_date)
    }))
    case 'project': return data.project.map(row=>({title:row.name,subtitle:row.type,detail:row.description}))
    case 'skills': return [{detail:data.skills.join('  •  ')}]
    case 'professional_summary': return [{detail:data.professional_summary}]
    default: return data.extras||[]
  }
}

export function sectionsFor(data){
  const sections = []
  for (const key of orderFor(data)){
    const groups = new Map()
    for (const row of entries(data,key)){
      if (![row.title,row.detail,row.date,row.subtitle].some(value=>value?.trim())) continue
      const heading = row.heading?.trim() || headings[key]
      if (!groups.has(heading)) groups.set(heading,[])
      groups.get(heading).push(row)
    }
    for (const [heading,rows] of groups) sections.push({key,heading,rows})
  }
  return sections
}

export function asText(data){
  const {full_name,profession,email,phone,location,website,linkedin} = data.personal_info
  const lines = [full_name,profession,email,phone,location,website,linkedin].filter(Boolean)
  for (const {heading,rows} of sectionsFor(data)){
    lines.push('',heading.toUpperCase())
    for (const row of rows) lines.push(...[row.title,row.subtitle,row.date,row.detail].filter(Boolean))
  }
  return lines.join('\n')
}
