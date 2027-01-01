import {randomUUID} from 'node:crypto'
import { resumeInput } from "../middlewares/validate.js"
import { Router } from 'express'
import { isObjectIdOrHexString } from 'mongoose'
import userAuth from '../middlewares/userAuth.js'
import Resume from '../models/Resume.js'

const router = Router()
router.param('id', (req, res, next, id) => {
  if (!isObjectIdOrHexString(id)) return res.sendStatus(404)
  next()
})

function send(res, resume) {
  if (!resume) return res.sendStatus(404)
  res.json(resume)
}

router.get('/public/:shareId', async (req,res) => {
  res.set('X-Robots-Tag','noindex, nofollow, noarchive')
  const {shareId} = req.params
  if (!/^[a-f0-9-]{36}$/.test(shareId)) return res.sendStatus(404)
  const resume = await Resume.findOne({shareId,public:true})
    .select('-_id -owner -title -__v -createdAt -updatedAt -shareId').lean()
  if (!resume) return res.sendStatus(404)
  if (resume.template!=='minimal-image' && resume.personal_info) delete resume.personal_info.image
  res.json(resume)
})
router.use(userAuth)
router.get('/', async (req, res) => {
  res.json(await Resume.find({owner: req.userId}, 'title updatedAt public template accent_color personal_info.full_name personal_info.profession professional_summary').sort('-updatedAt'))
})
router.post('/', resumeInput, async (req, res) => {
  const resume = await Resume.create({owner: req.userId, title: req.body.title, template:req.body.template, accent_color:req.body.accent_color})
  res.status(201).json({_id: resume.id})
})
const owned = req => ({owner: req.userId, _id: req.params.id})
router.post('/:id/copy', async (req,res) => {
  const original = await Resume.findOne(owned(req)).lean()
  if (!original) return res.sendStatus(404)
  for (const key of ['_id','__v','createdAt','updatedAt','shareId']) delete original[key]
  const copy = await Resume.create({...original, title:('Copy of ' + original.title).slice(0,100), owner:req.userId, public:false})
  res.status(201).json({_id:copy.id})
})
router.get('/:id', async (req, res) => send(res, await Resume.findOne(owned(req))))
router.patch('/:id', resumeInput, async (req, res) => {
  const filter = owned(req)
  const revision = req.get('If-Match')
  if (revision) {
    if (!Number.isFinite(Date.parse(revision))) return res.sendStatus(400)
    filter.updatedAt = new Date(revision)
  }
  const update = {$set:req.body}
  if (req.body.public===false) update.$unset = {shareId:1}
  if (req.body.public===true) {
    const current = await Resume.findOne(owned(req),'public shareId updatedAt')
    if (!current) return res.sendStatus(404)
    if (!current.public || !current.shareId) update.$set.shareId = randomUUID()
    filter.updatedAt ??= current.updatedAt
  }
  const saved = await Resume.findOneAndUpdate(filter, update, {returnDocument:'after',runValidators:true})
  if (!saved && revision && await Resume.exists(owned(req))) return res.sendStatus(409)
  send(res, saved)
})
router.delete('/:id', async (req, res) => {
  res.sendStatus(await Resume.findOneAndDelete(owned(req)) ? 204 : 404)
})
router.use((error, req, res, next) => {
  if (error.name === 'ValidationError' || error.name === 'CastError') return res.sendStatus(400)
  next(error)
})
export default router
