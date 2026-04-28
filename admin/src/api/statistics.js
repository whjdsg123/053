import request from './index'

export function getOverview(params) {
  return request({
    url: '/statistics/overview',
    method: 'get',
    params
  })
}

export function getSalesTrend(params) {
  return request({
    url: '/statistics/sales-trend',
    method: 'get',
    params
  })
}

export function getTopDishes(params) {
  return request({
    url: '/statistics/top-dishes',
    method: 'get',
    params
  })
}

export function getCookTime(params) {
  return request({
    url: '/statistics/cook-time',
    method: 'get',
    params
  })
}

export function getTableUsage(params) {
  return request({
    url: '/statistics/table-usage',
    method: 'get',
    params
  })
}
