import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { resumes } from "../api/resumes"
import ResumePreview from '../components/ResumePreview'
import Loader from '../components/loader'
import { ArrowLeftIcon } from 'lucide-react'

const Preview = () => {

  const { resumeId } = useParams()
  return <SharedResume key={resumeId} resumeId={resumeId}/>
}

function SharedResume({resumeId}){
  const [isLoading, setIsLoading] = useState(true)

  const [resumeData, setResumeData ] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    resumes.get("public/" + encodeURIComponent(resumeId),{signal:controller.signal}).then(({data}) => setResumeData(data))
      .catch(() => setResumeData(null)).finally(() => setIsLoading(false))
    return ()=>controller.abort()
  }, [resumeId])

  return resumeData ? (
    <div className='bg-slate-100'>
      <div className='max-w-3xl mx-auto py-10'>
        <ResumePreview data={resumeData} />
      </div>
    </div>
  ) : (
    <div>
      {isLoading ? (<Loader />) : (
        <div className='flex flex-col items-center justify-center h-screen'>
          <p className='text-center text-6xl text-slate-400 font-medium'>Resume not found</p>
          <a href="/" className='mt-6 bg-green-500 hover:bg-green-600 text-white rounded-full px-6 h-9 m-1 ring-offset-1 ring-1 ring-green-400 flex items-center transition-colors'>
            <ArrowLeftIcon className='mr-2 size-4'/>
            go to homepage
          </a>
        </div>
      )}
    </div>
  )
}

export default Preview