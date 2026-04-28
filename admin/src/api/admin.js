import request from './index'

export function getAdminList(params) {
  return request({
    url: '/admins',
    method: 'get',
    params
  })
}

export function getAdmin(id) {
  return request({
    url: `/admins/${id}`,
    method: 'get'
  })
}

export function createAdmin(data) {
  return request({
    url: '/admins',
    method: 'post',
    data
  })
}

export function updateAdmin(id, data) {
  return request({
    url: `/admins/${id}`,
    method: 'put',
    data
  })
}

export function deleteAdmin(id) {
  return request({
    url: `/admins/${id}`,
    method: 'delete'
  })
}

export function resetPassword(id) {
  return request({
    url: `/admins/${id}/reset-password`,
    method: 'post'
  })
}

export function updateAdminStatus(id, status) {
  return request({
    url: `/admins/${id}/status`,
    method: 'put',
    data: { status }
  })
}

export function getCurrentAdmin() {
  return request({
    url: '/admin/me',
    method: 'get'
  })
}

export function changePassword(data) {
  return request({
    url: '/admin/change-password',
    method: 'put',
    data
  })
}
