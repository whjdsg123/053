import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login, getProfile } from '@/api/auth'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('admin_token') || '')
  const userInfo = ref(JSON.parse(localStorage.getItem('admin_userInfo') || 'null'))

  const isLoggedIn = computed(() => !!token.value)

  async function doLogin(username, password) {
    const res = await login({ username, password })
    if (res.success) {
      token.value = res.data.token
      userInfo.value = res.data.admin
      localStorage.setItem('admin_token', res.data.token)
      localStorage.setItem('admin_userInfo', JSON.stringify(res.data.admin))
    }
    return res
  }

  async function fetchProfile() {
    const res = await getProfile()
    if (res.success) {
      userInfo.value = res.data
      localStorage.setItem('admin_userInfo', JSON.stringify(res.data))
    }
    return res
  }

  function logout() {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_userInfo')
  }

  return {
    token,
    userInfo,
    isLoggedIn,
    doLogin,
    fetchProfile,
    logout
  }
})
