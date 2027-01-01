export const collection = {
  classic: {name:'Editorial',color:'#6a50cf'},
  modern: {name:'Meridian',color:'#245d83'},
  minimal: {name:'Forma',color:'#b35336'},
  'minimal-image': {name:'Atelier',color:'#157164'}
}

export function example(template,accent){
  return {
    template,accent_color:accent || collection[template].color,
    personal_info:{full_name:'Amara Ellis',profession:'Senior Product Designer',location:'Nairobi, Kenya',email:'amara@example.com',website:'amara.example.com'},
    professional_summary:'Product designer with seven years of experience turning complex financial tools into simple, accessible experiences for small businesses across East Africa.',
    experience:[
      {position:'Senior Product Designer',company:'Northline Studio',start_date:'2022-03',is_current:true,description:'Led the redesign of a mobile payments platform used by 80,000 merchants. Cut checkout time by 32% through field research and usability testing.'},
      {position:'Product Designer',company:'Kite Digital',start_date:'2019-07',end_date:'2022-02',description:'Built a design system with 64 reusable components and helped three product teams adopt it across web and mobile.'}
    ],
    education:[{degree:'BA',field:'Design',institution:'University of Nairobi',graduation_date:'2019-06'}],
    skills:['Product strategy','UX research','Prototyping','Design systems','Figma'],
    project:[],extras:[{heading:'Recognition',title:'Design for Impact Award',date:'2024',detail:'Recognized for accessible mobile payment design.'}]
  }
}
