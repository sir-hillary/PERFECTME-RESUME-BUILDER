import {Routes,Route,Link} from 'react-router-dom'
import {ToastContainer} from 'react-toastify'
import Home from './pages/Home'
import Layout from './pages/Layout'
import Dashboard from './pages/Dashboard'
import ResumeBuilder from './pages/ResumeBuilder'
import Preview from './pages/Preview'
import Login from './pages/Login'
import EmailVerify from './pages/EmailVerify'
import ResetPassword from './pages/ResetPassword'

export default function App(){
  return <>
    <ToastContainer/>
    <Routes>
      <Route path="/" element={<Home/>}/>
      <Route path="/login" element={<Login/>}/>
      <Route path="/email-verify" element={<EmailVerify/>}/>
      <Route path="/reset-password" element={<ResetPassword/>}/>
      <Route path="/view/:resumeId" element={<Preview/>}/>
      <Route path="/app" element={<Layout/>}>
        <Route index element={<Dashboard/>}/>
        <Route path="dashboard" element={<Dashboard/>}/>
        <Route path="builder/:resumeId" element={<ResumeBuilder/>}/>
      </Route>
      <Route path="*" element={<main className="text-center p-12"><h1 className="text-3xl mb-6">Page not found</h1><Link className="primary" to="/">Return home</Link></main>}/>
    </Routes>
  </>
}
