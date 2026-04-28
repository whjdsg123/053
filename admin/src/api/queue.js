import request from './index'

export function getQueueList(params) {
  return request({
    url: '/queues',
    method: 'get',
    params
  })
}

export function callQueue(id) {
  return request({
    url: `/queues/${id}/call`,
    method: 'put'
  })
}

export function seatQueue(id, data) {
  return request({
    url: `/queues/${id}/seat`,
    method: 'put',
    data
  })
}

export function cancelQueue(id) {
  return request({
    url: `/queues/${id}/cancel`,
    method: 'put'
  })
}

export function passQueue(id) {
  return request({
    url: `/queues/${id}/pass`,
    method: 'put'
  })
}
