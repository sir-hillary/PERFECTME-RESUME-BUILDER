import axios from 'axios'
export const resumes = axios.create({
  baseURL: (import.meta.env.VITE_BACKEND_URL || '') + '/api/resumes',
  withCredentials: true
})
