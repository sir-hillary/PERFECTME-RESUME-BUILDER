import {createHmac,randomInt} from 'node:crypto'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import User from '../models/userModel.js'
import {sendCode} from '../configs/nodemailer.js'

const options = {httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/'}
const invalid = (res,message)=>res.json({success:false,message})
const find = email => User.findOne({email}).collation({locale:'en',strength:2})
const digest = (id,kind,code)=>createHmac('sha256',process.env.JWT_SECRET)
  .update([id,kind,code].join(':')).digest('hex')

function signIn(res,user){
  const token = jwt.sign({id:user.id,version:user.sessionVersion},process.env.JWT_SECRET,{expiresIn:'7d'})
  res.cookie('token',token,{...options,maxAge:604800000}).json({success:true})
}

export async function register(req,res){
  const {name,email,password} = req.body
  if (!name || !email || !password) return invalid(res,'Enter your name, email and password.')
  const duplicate = 'An account already exists. Log in or request a password reset.'
  if (await find(email)) return invalid(res,duplicate)
  try {
    signIn(res,await User.create({name,email,password:await bcrypt.hash(password,12)}))
  } catch (error) {
    if (error.code===11000) return invalid(res,duplicate)
    throw error
  }
}

const dummy = bcrypt.hashSync('unused login placeholder',12)
export async function login(req,res){
  const {email,password} = req.body
  if (!email || !password) return invalid(res,'Email and password are required.')
  const user = await find(email)
  const match = await bcrypt.compare(password,user?.password || dummy)
  if (!user || !match) return invalid(res,'Incorrect email or password.')
  signIn(res,user)
}

export function logout(req,res){
  res.clearCookie('token',options).json({success:true})
}

export function isAuthenticated(req,res){
  res.json({success:true})
}

const expiry = {verify:'verifyotpExpireAt',reset:'resetOtpExpireAt'}
async function issue(user,kind){
  const code = String(randomInt(100000,1000000))
  const hash = digest(user.id,kind,code)
  await User.updateOne({_id:user.id},{$set:{
    [kind+'Otp']:hash,[expiry[kind]]:Date.now()+900000,[kind+'Attempts']:0
  }})
  await sendCode(user.email,kind==='verify'?'verification':'password reset',code)
}

export async function sendVerifyOtp(req,res){
  if (req.account.isAccountVerified) return invalid(res,'Account already verified.')
  await issue(req.account,'verify')
  res.json({success:true,message:'Verification code sent.'})
}

export async function sendResetOtp(req,res){
  if (!req.body.email) return invalid(res,'Email is required.')
  const user = await find(req.body.email)
  res.json({success:true,message:'If the account exists, a reset code will be sent.'})
  if (user) await issue(user,'reset').catch(()=>console.error('Could not deliver reset code'))
}

// Reserve one attempt atomically, then consume only the exact code that was checked.
async function consume(user,kind,otp,newPassword){
  if (!user || !/^[0-9]{6}$/.test(otp)) return false
  const field = kind+'Otp'
  const attempts = kind+'Attempts'
  const filter = {_id:user.id,[expiry[kind]]:{$gt:Date.now()},[attempts]:{$lt:5}}
  const reserved = await User.findOneAndUpdate(filter,{$inc:{[attempts]:1}}).select(field)
  const hash = digest(user.id,kind,otp)
  if (!reserved || reserved[field]!==hash) return false
  const update = {$set:{[field]:'',[expiry[kind]]:0}}
  if (kind==='reset'){
    update.$set.password = await bcrypt.hash(newPassword,12)
    update.$inc = {sessionVersion:1}
  } else update.$set.isAccountVerified = true
  const result = await User.updateOne({_id:user.id,[field]:hash,[expiry[kind]]:{$gt:Date.now()}},update)
  return result.modifiedCount===1
}

export async function verifyEmail(req,res){
  if (!await consume(req.account,'verify',req.body.otp)) return invalid(res,'Invalid or expired code.')
  res.json({success:true,message:'Email verified.'})
}

export async function resetPassword(req,res){
  const {email,otp,newPassword} = req.body
  if (!email || !newPassword || !await consume(await find(email),'reset',otp,newPassword))
    return invalid(res,'Invalid or expired code.')
  res.json({success:true,message:'Password reset. Log in with your new password.'})
}
