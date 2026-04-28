import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getPendingTasks, getTasks, startTask, completeTask } from '@/api/kitchen'

export const useKitchenStore = defineStore('kitchen', () => {
  const pendingTasks = ref([])
  const preparingTasks = ref([])
  const completedTasks = ref([])
  const stations = ref([])
  const selectedStation = ref(null)
  const loading = ref(false)
  const wsConnected = ref(false)

  const pendingCount = computed(() => pendingTasks.value.length)
  const preparingCount = computed(() => preparingTasks.value.length)
  const totalCount = computed(() => pendingCount.value + preparingCount.value)

  async function fetchPendingTasks(stationId = null) {
    loading.value = true
    try {
      const res = await getPendingTasks(stationId)
      if (res.success) {
        pendingTasks.value = res.data.pending || []
        preparingTasks.value = res.data.preparing || []
      }
    } finally {
      loading.value = false
    }
  }

  async function fetchTasks(params) {
    loading.value = true
    try {
      const res = await getTasks(params)
      if (res.success) {
        return res.data
      }
    } finally {
      loading.value = false
    }
    return null
  }

  async function doStartTask(taskId) {
    const res = await startTask(taskId)
    if (res.success) {
      const index = pendingTasks.value.findIndex(t => t.id === taskId)
      if (index > -1) {
        const task = { ...pendingTasks.value[index], status: 'preparing', startedAt: new Date().toISOString() }
        pendingTasks.value.splice(index, 1)
        preparingTasks.value.push(task)
      }
    }
    return res
  }

  async function doCompleteTask(taskId) {
    const res = await completeTask(taskId)
    if (res.success) {
      const index = preparingTasks.value.findIndex(t => t.id === taskId)
      if (index > -1) {
        const task = { ...preparingTasks.value[index], status: 'completed', completedAt: new Date().toISOString() }
        preparingTasks.value.splice(index, 1)
        completedTasks.value.unshift(task)
      }
    }
    return res
  }

  function addNewTask(task) {
    const exists = pendingTasks.value.find(t => t.id === task.id)
    if (!exists) {
      pendingTasks.value.unshift(task)
    }
  }

  function updateTaskStatus(taskId, status) {
    let task = pendingTasks.value.find(t => t.id === taskId)
    if (task) {
      if (status === 'preparing') {
        pendingTasks.value = pendingTasks.value.filter(t => t.id !== taskId)
        preparingTasks.value.push({ ...task, status: 'preparing' })
      } else if (status === 'completed') {
        pendingTasks.value = pendingTasks.value.filter(t => t.id !== taskId)
        completedTasks.value.unshift({ ...task, status: 'completed' })
      }
      return
    }

    task = preparingTasks.value.find(t => t.id === taskId)
    if (task && status === 'completed') {
      preparingTasks.value = preparingTasks.value.filter(t => t.id !== taskId)
      completedTasks.value.unshift({ ...task, status: 'completed' })
    }
  }

  function setWsConnected(connected) {
    wsConnected.value = connected
  }

  return {
    pendingTasks,
    preparingTasks,
    completedTasks,
    stations,
    selectedStation,
    loading,
    wsConnected,
    pendingCount,
    preparingCount,
    totalCount,
    fetchPendingTasks,
    fetchTasks,
    doStartTask,
    doCompleteTask,
    addNewTask,
    updateTaskStatus,
    setWsConnected
  }
})
