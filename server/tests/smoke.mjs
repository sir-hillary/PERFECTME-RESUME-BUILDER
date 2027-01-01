import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'

import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'

const uri = 'mongodb://127.0.0.1:27028/perfectme_test_'+randomUUID().replaceAll('-','')
const codes = {}
const servers = []
async function start(mode) {
  const child = spawn(process.execPath,['server.js'],{
    cwd:fileURLToPath(new URL('../',import.meta.url)),
    stdio:['ignore','pipe','inherit'],
    env:{...process.env, NODE_ENV:mode, HOST:'127.0.0.1', PORT:'0', JWT_SECRET:randomUUID(),
      MONGODB_URI:uri,APP_ORIGIN:'',RENDER_EXTERNAL_URL:'https://perfectme.example',TRUST_PROXY_HOPS:'1',
      VITE_EMAIL_ENABLED:String(mode!=='production'),SMTP_USER:'',SMTP_PASS:'',SENDER_EMAIL:'',SMTP_HOST:'127.0.0.1'}
  })
  servers.push(child)
  return new Promise((resolve,reject)=>{
    child.once('exit',()=>reject(Error('Test server exited')))
    createInterface({input:child.stdout}).on('line',line=>{
      if (line.startsWith('PerfectMe listening on ')) resolve('http://127.0.0.1:'+line.split(' ').at(-1)+'/api/')
      if (line.startsWith('Local verification code')) codes.verify = line.split(' ').at(-1)
      if (line.startsWith('Local password reset code')) codes.reset = line.split(' ').at(-1)
    })
  })
}
async function code(key) {
  for (let i=0;i<60 && !codes[key];i++) await sleep(50)
  assert.ok(codes[key])
  return codes[key]
}
let base
const emails = []
async function request(path, cookie = '', method = 'GET', data, status = 200) {
  const response = await fetch(base + path, {
    method, headers: {cookie, 'Content-Type': 'application/json'},
    body: JSON.stringify(data)
  })
  assert.equal(response.status, status, method + ' ' + path)
  return response
}

async function account() {
  const email = randomUUID() + '@example.invalid'
  const password = randomUUID()
  const result = await request('auth/register', '', 'POST', {email, password, name:'Smoke'})
  assert.equal((await result.json()).success, true)
  emails.push(email)
  const login = await request('auth/login', '', 'POST', {email, password})
  return login.headers.get('set-cookie').split(';')[0]
}

await mongoose.connect(uri)
try {
  base = await start('development')
  const owner = await account()
  const other = await account()
  const {_id} = await (await request('resumes', owner, 'POST', {title:'Test'}, 201)).json()
  const path = 'resumes/' + _id
  await request('auth/login', '', 'POST', {email:42,password:'test'}, 400)
  for (const changes of [{public:'false'}, {title:' '}, {skills:[null]}, {template:'unknown'}, {experience:[{company:42}]}]) {
    await request(path, owner, 'PATCH', changes, 400)
  }
  await request('writing/summary',owner,'POST',{text:'Example'},403)
  await request('writing/summary',owner,'POST',{consent:false,text:'Example'},403)
  await request('writing/summary',owner,'POST',{consent:true,text:''},400)
  await request(path,owner,'PATCH',{paper:'A4',density:'compact',extras:[{heading:'Languages',title:'English'}],section_order:['skills','extras']})
  const conflict = await fetch(base+path,{method:'PATCH',headers:{cookie:owner,'Content-Type':'application/json','If-Match':'2000-01-01T00:00:00.000Z'},body:JSON.stringify({title:'Stale'})})
  assert.equal(conflict.status,409)
  let preview = 'resumes/public/' + _id
  await request(path, '', 'GET', undefined, 401)
  for (const method of ['GET','PATCH','DELETE']) {
    await request(path, other, method, method === 'PATCH' ? {public:true} : undefined, 404)
  }
  await request(preview, '', 'GET', undefined, 404)
  const published = await (await request(path, owner, 'PATCH', {title:'Updated',personal_info:{image:'data:image/png;base64,YQ=='}, experience:[{company:'Example',is_current:true}], public:true})).json()
  await request(preview,'','GET',undefined,404)
  preview = 'resumes/public/'+published.shareId
  const shared = await (await request(preview)).json()
  await request(path+'/copy',other,'POST',{},404)
  const copy = await (await request(path+'/copy',owner,'POST',{},201)).json()
  const draft = await (await request('resumes/'+copy._id,owner)).json()
  assert.equal(draft.public,false)
  assert.equal(draft.paper,'A4')
  assert.equal(draft.extras[0].title,'English')
  await request('resumes/'+copy._id,owner,'DELETE',undefined,204)
  assert.equal(shared.owner, undefined)
  assert.equal(shared.title,undefined)
  assert.equal(shared.personal_info.image,undefined)
  assert.equal(shared._id,undefined)
  assert.equal(shared.experience[0].is_current, true)
  await request(path, owner, 'PATCH', {public:false})
  await request(preview, '', 'GET', undefined, 404)
  const republished = await (await request(path, owner,'PATCH',{public:true})).json()
  assert.notEqual(republished.shareId,published.shareId)
  await request(preview,'','GET',undefined,404)
  await request(path, owner, 'DELETE', undefined, 204)
  assert.equal((await (await request('resumes', owner)).json()).length, 0)
  const email = emails[0]
  const users = mongoose.connection.collection('users')
  await request('auth/send-verify-otp',owner,'POST',{})
  const verifyOtp = await code('verify')
  assert.notEqual((await users.findOne({email})).verifyOtp,verifyOtp)
  const verify = await request('auth/verify-account',owner,'POST',{otp:verifyOtp})
  assert.equal((await verify.json()).success,true)
  await request('auth/send-reset-otp','','POST',{email})
  const resetOtp = await code('reset')
  assert.notEqual((await users.findOne({email})).resetOtp,resetOtp)
  const reset = {email,otp:resetOtp,newPassword:randomUUID()}
  for (const expected of [true,false]) {
    const result = await request('auth/reset-password','','POST',reset)
    assert.equal((await result.json()).success,expected)
  }
  await request('resumes',owner,'GET',undefined,401)
  const login = await request('auth/login','','POST',{email:email.toUpperCase(),password:reset.newPassword})
  assert.equal((await login.json()).success,true)
  await request('auth/register','','POST',{name:'Test',email,password:'short'},400)
  const unknown = await request('auth/send-reset-otp','','POST',{email:'unknown@example.invalid'})
  assert.equal((await unknown.json()).success,true)
  base = await start('production')
  for (const path of ['send-reset-otp','reset-password','send-verify-otp','verify-account']) {
    await request('auth/'+path,'','POST',{},503)
  }
  const html = await fetch(new URL('/app/builder/example',base))
  assert.match(await html.text(),/PerfectMe Resume Builder/)
  assert.match(html.headers.get('content-security-policy'),/frame-ancestors 'none'/)
  const blocked = await fetch(base+'auth/logout',{method:'POST',headers:{origin:'https://other.example'}})
  assert.equal(blocked.status,403)
  await request('writing/summary','','POST',{},404)
  const session = await request('auth/login','','POST',{email,password:reset.newPassword})
  for (const flag of ['Secure','HttpOnly','SameSite=Lax']) assert.ok(session.headers.get('set-cookie').includes(flag))
  await request('health')
  console.log('Development and production smoke checks passed')
} finally {
  await Promise.all(servers.map(async child=>{
    if (child.exitCode!==null || child.signalCode) return
    const exited = once(child,'exit')
    child.kill()
    await exited
  }))
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
}
