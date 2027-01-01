import {createRoot} from 'react-dom/client'
import {createBrowserRouter,RouterProvider} from 'react-router-dom'
import './index.css'
import './account.css'
import App from './App.jsx'
import {AppContextProvider} from './context/AppContext.jsx'

const router = createBrowserRouter([{path:'*',element:<App/>}])
createRoot(document.getElementById('root')).render(
  <AppContextProvider><RouterProvider router={router}/></AppContextProvider>
)
