import request from './index'

export function getOrderList(params) {
  return request({
    url: '/orders/admin/list',
    method: 'get',
    params
  })
}

export function getOrder(id) {
  return request({
    url: `/orders/${id}`,
    method: 'get'
  })
}

export function updateOrderStatus(id, status, remark) {
  return request({
    url: `/orders/${id}/status`,
    method: 'put',
    data: { status, remark }
  })
}

export function cancelOrder(id, reason) {
  return request({
    url: `/orders/${id}/cancel`,
    method: 'post',
    data: { reason }
  })
}
