import request from './index'

export function login(data) {
  return request({
    url: '/auth/admin/login',
    method: 'post',
    data
  })
}

export function getProfile() {
  return request({
    url: '/auth/admin/profile',
    method: 'get'
  })
}
