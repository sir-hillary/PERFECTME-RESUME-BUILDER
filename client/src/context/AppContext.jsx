/* eslint-disable react-refresh/only-export-components */
import { createContext, useEffect, useState } from 'react'
import axios from 'axios'
import {toast} from 'react-toastify'

const backendUrl = import.meta.env.VITE_BACKEND_URL || ''
axios.defaults.withCredentials = true
export const AppContext = createContext()

async function loadProfile() {
  const {data} = await axios.get(backendUrl + '/api/user/data')
  return data.success ? data.userData : false
}

export function AppContextProvider({children}) {
  const [ready,setReady] = useState(false)
  const [userData,setUserData] = useState(false)
  const [isLoggedIn,setIsLoggedIn] = useState(false)

  async function getUserData() {
    const profile = await loadProfile()
    setUserData(profile)
    setIsLoggedIn(Boolean(profile))
  }

  useEffect(() => {
    let active = true
    axios.get(backendUrl + '/api/auth/is-auth')
      .then(({data}) => data.success && loadProfile())
      .then(profile => {
        if (active && profile) {
          setUserData(profile)
          setIsLoggedIn(true)
        }
      })
      .catch(() => toast.error('Could not reach your account. Please reload.'))
      .finally(() => { if (active) setReady(true) })
    return () => { active = false }
  }, [])

  const value = {ready, backendUrl, isLoggedIn, setIsLoggedIn, userData, setUserData, axios, getUserData}
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
