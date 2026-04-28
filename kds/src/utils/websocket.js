import { ElMessage } from 'element-plus'
import { useKitchenStore } from '@/stores/kitchen'

class WebSocketService {
  constructor() {
    this.ws = null
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 10
    this.reconnectDelay = 3000
    this.heartbeatInterval = null
    this.heartbeatTimeout = null
  }

  connect(stationId = null) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return
    }

    const token = localStorage.getItem('kds_token')
    if (!token) {
      console.error('No token found')
      return
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    let wsUrl = `${protocol}//${host}/ws?token=${token}`
    
    if (stationId) {
      wsUrl += `&stationId=${stationId}`
    }

    console.log('Connecting to WebSocket:', wsUrl)

    try {
      this.ws = new WebSocket(wsUrl)
      this.setupEventListeners()
    } catch (error) {
      console.error('WebSocket connection error:', error)
      this.reconnect(stationId)
    }
  }

  setupEventListeners() {
    this.ws.onopen = () => {
      console.log('WebSocket connected')
      this.reconnectAttempts = 0
      this.startHeartbeat()
      
      const kitchenStore = useKitchenStore()
      kitchenStore.setWsConnected(true)
    }

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        this.handleMessage(data)
      } catch (error) {
        console.error('WebSocket message parse error:', error)
      }
    }

    this.ws.onclose = (event) => {
      console.log('WebSocket closed:', event)
      this.stopHeartbeat()
      
      const kitchenStore = useKitchenStore()
      kitchenStore.setWsConnected(false)
      
      if (!event.wasClean) {
        this.reconnect()
      }
    }

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error)
    }
  }

  handleMessage(data) {
    const { type, data: payload } = data
    const kitchenStore = useKitchenStore()

    console.log('WebSocket message:', type, payload)

    switch (type) {
      case 'connected':
        console.log('WebSocket connection confirmed')
        break

      case 'new_task':
        ElMessage({
          message: `新订单: ${payload.tableNumber} - ${payload.dishName}`,
          type: 'info',
          duration: 5000
        })
        kitchenStore.fetchPendingTasks()
        break

      case 'order_confirmed':
        kitchenStore.fetchPendingTasks()
        break

      case 'task_urgent':
        ElMessage({
          message: `加急订单: ${payload.tableNumber} - ${payload.dishName}`,
          type: 'warning',
          duration: 0,
          showClose: true
        })
        kitchenStore.fetchPendingTasks()
        break

      case 'order_status_change':
        console.log('Order status changed:', payload)
        break

      default:
        console.log('Unknown message type:', type)
    }
  }

  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }))
      }
    }, 30000)
  }

  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
      this.heartbeatInterval = null
    }
  }

  reconnect(stationId = null) {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached')
      ElMessage.error('WebSocket连接失败，请刷新页面重试')
      return
    }

    this.reconnectAttempts++
    console.log(`Reconnecting... attempt ${this.reconnectAttempts}`)

    setTimeout(() => {
      this.connect(stationId)
    }, this.reconnectDelay)
  }

  disconnect() {
    this.stopHeartbeat()
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }

  send(message) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message))
    }
  }
}

export const wsService = new WebSocketService()
