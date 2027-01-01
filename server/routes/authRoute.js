import {rateLimit} from "express-rate-limit"
import { authInput } from "../middlewares/validate.js"
import express from 'express'
import { isAuthenticated, login, logout, register, resetPassword, sendResetOtp, sendVerifyOtp, verifyEmail } from '../controllers/authController.js';
import userAuth from '../middlewares/userAuth.js';

const authRouter = express.Router()
authRouter.use(authInput)
const delivery = rateLimit({windowMs:900000,limit:6,legacyHeaders:false,message:{success:false,message:"Too many requests. Try again later."}})

authRouter.post('/register', register)
authRouter.post('/login', login)
authRouter.post('/logout', logout)
authRouter.post('/send-verify-otp', userAuth, delivery, sendVerifyOtp)
authRouter.post('/verify-account', userAuth, verifyEmail)
authRouter.get('/is-auth', userAuth, isAuthenticated)
authRouter.post('/send-reset-otp', delivery, sendResetOtp)
authRouter.post('/reset-password', resetPassword)

export default authRouter;