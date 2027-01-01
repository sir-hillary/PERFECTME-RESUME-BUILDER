import mongoose from 'mongoose'

const schema = new mongoose.Schema({
  owner: {type: mongoose.ObjectId, required: true, index: true, select: false},
  title: {type: String, trim: true, required: true, maxlength: 100},
  shareId: {type:String,unique:true,sparse:true},
  public: {type: Boolean, default: false},
  personal_info: {type: Map, of: String, default: {}},
  professional_summary: {type: String, default: ''},
  experience: [{type: Map, of: mongoose.Schema.Types.Mixed}],
  education: [{type: Map, of: String}],
  project: [{type: Map, of: String}],
  skills: [String],
  extras: [{type: Map, of: String}],
  section_order: [String],
  paper: {type:String, default:"letter"},
  density: {type:String, default:"normal"},
  template: {type: String, default: 'classic'},
  accent_color: {type: String, default: '#3b82f6'}
}, {timestamps: true, minimize: false})
export default mongoose.model('Resume', schema)
