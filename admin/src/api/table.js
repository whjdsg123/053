import request from './index'

export function getTableList(params) {
  return request({
    url: '/tables',
    method: 'get',
    params
  })
}

export function getTable(id) {
  return request({
    url: `/tables/${id}`,
    method: 'get'
  })
}

export function createTable(data) {
  return request({
    url: '/tables',
    method: 'post',
    data
  })
}

export function updateTable(id, data) {
  return request({
    url: `/tables/${id}`,
    method: 'put',
    data
  })
}

export function deleteTable(id) {
  return request({
    url: `/tables/${id}`,
    method: 'delete'
  })
}

export function updateTableStatus(id, status) {
  return request({
    url: `/tables/${id}/status`,
    method: 'put',
    data: { status }
  })
}
