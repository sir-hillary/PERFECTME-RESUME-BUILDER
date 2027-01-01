import validator from 'validator'
const record = value => value && typeof value === 'object' && !Array.isArray(value)
const string = value => typeof value === 'string'
const text = value => string(value) && value.trim().length > 0
const fail = (res,message) => res.status(400).json({success:false,message})

export function authInput(req,res,next) {
  if (req.method !== 'POST') return next()
  const body = req.body ?? {}
  if (!record(body) || !Object.values(body).every(string)) return fail(res,'Invalid account details.')
  if ('email' in body) {
    body.email = body.email.trim().toLowerCase()
    if (!validator.isEmail(body.email)) return fail(res,'Enter a valid email address.')
  }
  if ('name' in body) body.name = body.name.trim()
  if (body.name?.length > 100) return fail(res,'Use a name of up to 100 characters.')
  for (const value of [body.password,body.newPassword]){
    if (value!==undefined && (!text(value) || Buffer.byteLength(value)>72))
      return fail(res,'Enter a password of up to 72 bytes.')
  }
  if (body.newPassword?.length<12 || (req.path.toLowerCase().startsWith('/register') && body.password?.length<12))
    return fail(res,'Use at least 12 characters for a new password.')
  req.body = body
  next()
}

function fields(keys) {
  const allowed = new Set(keys.split(' '))
  return value => record(value) && Object.entries(value).every(([key,item]) => {
    if (!allowed.has(key)) return false
    if (key==='is_current') return typeof item==='boolean'
    if (!string(item)) return false
    if (key==='image') return !item || (item.length<=2800000 && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(item))
    return item.length<=12000
  })
}
const rows = keys => value => Array.isArray(value) && value.length<=100 && value.every(fields(keys))
const checks = {
  title: value => text(value) && value.trim().length <= 100,
  public: value => typeof value === 'boolean',
  professional_summary: value => string(value) && value.length<=12000,
  personal_info: fields('full_name email phone location profession linkedin website image'),
  skills: value => Array.isArray(value) && value.length<=200 && value.every(skill=>text(skill) && skill.length<=200),
  extras: rows('heading title detail date'),
  section_order: value => Array.isArray(value) && new Set(value).size === value.length && value.every(key => ["professional_summary","experience","project","education","skills","extras"].includes(key)),
  paper: value => ["letter","A4"].includes(value),
  density: value => ["normal","compact","relaxed"].includes(value),
  experience: rows('company position start_date end_date description is_current'),
  education: rows('institution degree field graduation_date gpa'),
  project: rows('name type description'),
  template: value => ['classic','modern','minimal','minimal-image'].includes(value),
  accent_color: value => string(value) && /^#[a-f0-9]{6}$/i.test(value)
}
export function resumeInput(req,res,next) {
  if (!record(req.body)) return fail(res,'Resume data is required.')
  const changes = {}
  for (const [field, valid] of Object.entries(checks)) {
    if (!Object.hasOwn(req.body,field)) continue
    if (!valid(req.body[field])) return fail(res,'Invalid resume field: ' + field)
    changes[field] = req.body[field]
  }
  if (!Object.keys(changes).length || (req.method === 'POST' && !changes.title))
    return fail(res,'Enter a resume title or valid changes.')
  req.body = changes
  next()
}
