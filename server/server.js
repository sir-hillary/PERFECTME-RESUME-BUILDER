import 'dotenv/config'
import express from 'express'
import helmet from 'helmet'
import {rateLimit} from 'express-rate-limit'
import cookieParser from 'cookie-parser'
import mongoose from 'mongoose'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import connectDB from './configs/db.js'
import auth from './routes/authRoute.js'
import users from './routes/userRoute.js'
import resumes from './routes/resumes.js'
import writing from './routes/writing.js'

const env = process.env
const production = env.NODE_ENV === 'production'
const origin = env.APP_ORIGIN || env.RENDER_EXTERNAL_URL
const dist = fileURLToPath(new URL('../client/dist/',import.meta.url))
if (!env.MONGODB_URI || !env.JWT_SECRET || env.JWT_SECRET.length < 32) {
  throw new Error('Set MONGODB_URI and a random JWT_SECRET of at least 32 characters')
}
if (production) {
  if (!origin?.startsWith('https://') || new URL(origin).origin !== origin)
    throw new Error('APP_ORIGIN must be an HTTPS origin without a trailing slash')
  if (env.VITE_EMAIL_ENABLED !== 'false' && (!env.SMTP_USER || !env.SMTP_PASS || !env.SENDER_EMAIL)) throw new Error('Set production email credentials')
  if (!existsSync(dist+'index.html')) throw new Error('Build the frontend before starting production')
}

const app = express()
if (env.TRUST_PROXY_HOPS) app.set('trust proxy',Number(env.TRUST_PROXY_HOPS))
app.use(helmet({
  strictTransportSecurity:production ? {maxAge:31536000,includeSubDomains:false} : false,
  contentSecurityPolicy:{directives:{
    'upgrade-insecure-requests':production ? [] : null,
    'frame-ancestors':["'none'"], 'script-src':["'self'"],
    'style-src':["'self'","'unsafe-inline'"], 'connect-src':["'self'"]
  }},
  referrerPolicy:{policy:'no-referrer'}
}))
const origins = production ? [origin] : ['http://localhost:5173','http://127.0.0.1:5173']
app.use('/api',(req,res,next)=>{
  res.set('Cache-Control','no-store')
  if (!['GET','HEAD'].includes(req.method) &&
    ((req.headers.origin && !origins.includes(req.headers.origin)) || req.get('Sec-Fetch-Site')==='cross-site'))
    return res.sendStatus(403)
  next()
})
const throttle = (limit,minutes=1) => rateLimit({
  limit,windowMs:minutes*60000,standardHeaders:'draft-7',legacyHeaders:false,
  message:{success:false,message:'Too many requests. Please try again later.'}
})
app.get('/api/health',(_req,res)=>{
  const ready = mongoose.connection.readyState===1
  res.status(ready?200:503).json({ready})
})
app.use('/api',throttle(240),cookieParser())
app.use('/api/resumes',express.json({limit:'4mb'}),resumes)
app.use('/api',express.json({limit:'24kb'}))
const authLimit = throttle(40,15)
app.use('/api/auth', (req,res,next)=>req.method==='POST'?authLimit(req,res,next):next(),auth)
app.use('/api/user',users)
if (!production) app.use('/api/writing',throttle(10),writing)
app.use('/api',(_req,res)=>res.status(404).json({success:false,message:'Unknown endpoint'}))
if (production) {
  app.use('/assets',express.static(dist+'assets',{immutable:true,maxAge:'1y',fallthrough:false}))
  app.use(express.static(dist,{index:false}))
  app.get('/{*path}',(req,res)=>{
    if (req.path.startsWith('/view/')) res.set('X-Robots-Tag','noindex, nofollow, noarchive')
    res.set('Cache-Control','no-cache').sendFile(dist+'index.html')
  })
} else app.get('/',(_req,res)=>res.send('PerfectMe API'))

app.use((error,req,res,next)=>{
  if (res.headersSent) return next(error)
  const status = error.status || 500
  if (status>=500) console.error('Request failed',error.name)
  res.status(status).json({success:false,message:status===413?'Upload too large':'Request failed'})
})
await connectDB()
const server = app.listen(Number(env.PORT || 3417),env.HOST || '127.0.0.1',()=>console.log('PerfectMe listening on',server.address().port))
for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>{
  server.close(async()=>{await mongoose.disconnect()})
  setTimeout(()=>process.exit(1),15000).unref()
})
