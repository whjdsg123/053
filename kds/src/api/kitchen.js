import request from './index'

export function getPendingTasks(stationId) {
  const params = {}
  if (stationId) params.stationId = stationId
  return request({
    url: '/kitchen/tasks/pending',
    method: 'get',
    params
  })
}

export function getTasks(params) {
  return request({
    url: '/kitchen/tasks',
    method: 'get',
    params
  })
}

export function startTask(taskId) {
  return request({
    url: `/kitchen/tasks/${taskId}/start`,
    method: 'put'
  })
}

export function completeTask(taskId) {
  return request({
    url: `/kitchen/tasks/${taskId}/complete`,
    method: 'put'
  })
}

export function cancelTask(taskId, reason) {
  return request({
    url: `/kitchen/tasks/${taskId}/cancel`,
    method: 'put',
    data: { reason }
  })
}

export function urgentTask(taskId) {
  return request({
    url: `/kitchen/tasks/${taskId}/urgent`,
    method: 'put'
  })
}

export function getStatistics(params) {
  return request({
    url: '/kitchen/statistics',
    method: 'get',
    params
  })
}
