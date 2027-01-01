import mongoose from "mongoose";


const userSchema = new mongoose.Schema({
    name: {type: String, required: true},
    email: {type: String, required: true, unique: true},
    password: {type: String, required: true},
    sessionVersion: {type: Number, default: 0},
    verifyAttempts: {type:Number,default:0},
    resetAttempts: {type:Number,default:0},
    verifyOtp: {type: String, default: ""},
    verifyotpExpireAt: {type: Number, default: 0},
    isAccountVerified: {type: Boolean, default: false},
    resetOtp: {type: String, default: ""},
    resetOtpExpireAt: {type: Number, default: 0}
}, {timestamps: true})


const userModel = mongoose.models.user || mongoose.model('user', userSchema);

export default userModel;