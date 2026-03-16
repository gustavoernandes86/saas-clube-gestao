import axios from 'axios'

const getToken = () => localStorage.getItem('token')

export const authApi = axios.create({ baseURL: '/api/auth' })
export const memberApi = axios.create({ baseURL: '/api/member' })
export const billingApi = axios.create({ baseURL: '/api/billing' })

;[memberApi, billingApi].forEach((api) => {
  api.interceptors.request.use((config) => {
    const token = getToken()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })
  api.interceptors.response.use(
    (r) => r,
    (err) => {
      if (err.response?.status === 401) {
        localStorage.removeItem('token')
        window.location.href = '/login'
      }
      return Promise.reject(err)
    }
  )
})
