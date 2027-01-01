import VerificationCode from "../components/VerificationCode"
import { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { AppContext } from '../context/AppContext'
import { toast } from 'react-toastify'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Mail } from 'lucide-react'

const EmailVerify = () => {

    const { backendUrl, isLoggedIn, userData, getUserData } = useContext(AppContext)
    const navigate = useNavigate()
    const [loading, setLoading] = useState(false)

    const onSubmitHandler = async (e) => {
        try {
            e.preventDefault()
            setLoading(true)
            const otp = e.currentTarget.elements.code.value
            const { data } = await axios.post(backendUrl + '/api/auth/verify-account', {otp})
            if (data.success) {
                toast.success(data.message)
                await getUserData()
                navigate('/')
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Verification failed')
        } finally {
            setLoading(false)
        }
    }

    useEffect(()=>{
        isLoggedIn && userData && userData.isAccountVerified && navigate('/')
    },[isLoggedIn, userData, navigate])

  return (
    <div className='recovery min-h-screen flex items-center justify-center p-4'>
        {/* Header with Logo */}
        <div className='absolute top-0 left-0 w-full p-6'>
            <Link to="/" className="inline-block">
                <img
                    src='/logo.svg'
                    alt="PerfectMe"
                    className='h-10 w-auto hover:opacity-80 transition-opacity'
                />
            </Link>
        </div>

        {/* Back Button */}
        <Link
            to="/"
            className='absolute top-6 right-6 flex items-center gap-2 text-gray-600 hover:text-green-700 transition-colors'
        >
            <ArrowLeft size={20} />
            <span className='hidden sm:inline'>Back to Home</span>
        </Link>

        {/* Verification Card */}
        <div className='w-full max-w-md'>
            <form onSubmit={onSubmitHandler} className='bg-white rounded-2xl shadow-lg border border-gray-200 p-8'>
                {/* Icon Header */}
                <div className='text-center mb-6'>
                    <div className='w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4'>
                        <Mail size={32} className='text-green-600' />
                    </div>
                    <h1 className='text-2xl font-semibold text-gray-900 mb-2'>
                        Verify Your Email
                    </h1>
                    <p className='text-gray-600 text-sm'>
                        {import.meta.env.DEV ? "Check the API terminal or email for your code" : "Enter the code sent to your email"}
                    </p>
                    {userData?.email && (
                        <p className='text-green-600 font-medium text-sm mt-2'>
                            {userData.email}
                        </p>
                    )}
                </div>

                <VerificationCode disabled={loading}/>

                {/* Submit Button */}
                <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-3.5 bg-green-500 text-white rounded-full font-medium transition-all ${
                        loading
                            ? 'opacity-50 cursor-not-allowed'
                            : 'hover:bg-green-600 active:scale-95 shadow-lg shadow-green-200'
                    }`}
                >
                    {loading ? 'Verifying...' : 'Verify Email'}
                </button>
            </form>

            {/* Additional Help */}
            <div className='text-center mt-6'>
                <p className='text-xs text-gray-500'>
                    <a href="/">Back to home</a>
                </p>
            </div>
        </div>

    </div>
  )
}

export default EmailVerify