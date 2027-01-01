import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import mongoose from 'mongoose'

if (!process.argv.includes('--allow-local-rewrite')) throw Error('Pass --allow-local-rewrite to approve one local test on synthetic text.')
const base = 'http://127.0.0.1:3417/api/'
const email = randomUUID()+'@example.invalid'
const text = 'I am a designer and I have 4 years of experience designing mobile apps. I worked with 3 engineers to make the checkout process easier to use.'
const payload = {text,mode:'polish',requestId:randomUUID(),consent:true}
let cookie = ''
function post(path,body){
  return fetch(base+path,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
}
await mongoose.connect('mongodb://127.0.0.1:27028/perfectme')
try {
  assert.equal((await post('writing/summary',payload)).status,401)
  const response = await post('auth/register',{email,name:'Test',password:randomUUID()})
  cookie = response.headers.get('set-cookie').split(';')[0]
  for (const consent of [undefined,false,'true',1]) {
    assert.equal((await post('writing/summary',{...payload,consent})).status,403)
  }
  console.time('Local rewrite')
  const result = await post('writing/summary',payload)
  console.timeEnd('Local rewrite')
  assert.equal(result.status,200)
  const {suggestion} = await result.json()
  console.log(suggestion)
  assert.ok(suggestion && suggestion!==text)
  assert.equal((await post('writing/summary',payload)).status,409)
  console.log('Consent and replay checks passed')
} finally {
  await mongoose.connection.collection('users').deleteOne({email})
  await mongoose.disconnect()
}
