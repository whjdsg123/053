<template>
  <div class="queue-page">
    <div class="page-container">
      <div class="page-header">
        <h3 class="page-title">排队管理</h3>
        <div class="header-actions">
          <el-button type="primary" @click="handleAddQueue">
            <el-icon><Plus /></el-icon>
            人工取号
          </el-button>
        </div>
      </div>

      <div class="queue-stats">
        <el-row :gutter="20">
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-content">
                <div class="stat-label">小桌排队 (2-4人)</div>
                <div class="stat-value">{{ queueStats.small || 0 }}</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-content">
                <div class="stat-label">中桌排队 (4-6人)</div>
                <div class="stat-value">{{ queueStats.medium || 0 }}</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-content">
                <div class="stat-label">大桌排队 (6人以上)</div>
                <div class="stat-value">{{ queueStats.large || 0 }}</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-content">
                <div class="stat-label">正在叫号</div>
                <div class="stat-value calling">{{ queueStats.calling || '-' }}</div>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <el-tabs v-model="activeTab" type="border-card" @tab-change="handleTabChange">
        <el-tab-pane label="等待中" name="waiting">
          <el-table
            :data="waitingList"
            v-loading="loading"
            stripe
            style="width: 100%"
          >
            <el-table-column prop="queueNumber" label="排队号" width="100">
              <template #default="{ row }">
                <span class="queue-number">{{ getQueueTypeLabel(row.queueType) }} - {{ row.queueNumber }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="customerName" label="顾客姓名" width="120" />
            <el-table-column prop="phone" label="联系电话" width="140" />
            <el-table-column prop="peopleCount" label="用餐人数" width="100" align="center">
              <template #default="{ row }">
                <el-tag size="small">{{ row.peopleCount }}人</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="aheadCount" label="前方等待" width="100" align="center">
              <template #default="{ row }">
                <span>{{ row.aheadCount || 0 }}位</span>
              </template>
            </el-table-column>
            <el-table-column prop="estimatedWaitTime" label="预计等待" width="120">
              <template #default="{ row }">
                <span>{{ row.estimatedWaitTime || 0 }}分钟</span>
              </template>
            </el-table-column>
            <el-table-column prop="createdAt" label="取号时间" width="180">
              <template #default="{ row }">
                <span>{{ formatTime(row.createdAt) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="250" fixed="right">
              <template #default="{ row }">
                <div class="table-actions">
                  <el-button type="primary" size="small" @click="handleCall(row)">
                    <el-icon><Bell /></el-icon>
                    叫号
                  </el-button>
                  <el-button type="warning" size="small" @click="handleSeat(row)">
                    <el-icon><User /></el-icon>
                    入座
                  </el-button>
                  <el-button type="danger" size="small" @click="handleCancel(row)">
                    <el-icon><Close /></el-icon>
                    取消
                  </el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="叫号中" name="calling">
          <el-table
            :data="callingList"
            v-loading="loading"
            stripe
            style="width: 100%"
          >
            <el-table-column prop="queueNumber" label="排队号" width="100">
              <template #default="{ row }">
                <span class="queue-number calling">{{ getQueueTypeLabel(row.queueType) }} - {{ row.queueNumber }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="customerName" label="顾客姓名" width="120" />
            <el-table-column prop="phone" label="联系电话" width="140" />
            <el-table-column prop="peopleCount" label="用餐人数" width="100" align="center">
              <template #default="{ row }">
                <el-tag size="small">{{ row.peopleCount }}人</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="calledAt" label="叫号时间" width="180">
              <template #default="{ row }">
                <span>{{ formatTime(row.calledAt) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="callCount" label="叫号次数" width="100" align="center">
              <template #default="{ row }">
                <el-tag :type="row.callCount > 2 ? 'danger' : 'warning'" size="small">
                  {{ row.callCount }}次
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200" fixed="right">
              <template #default="{ row }">
                <div class="table-actions">
                  <el-button type="warning" size="small" @click="handleSeat(row)">
                    <el-icon><User /></el-icon>
                    入座
                  </el-button>
                  <el-button type="info" size="small" @click="handlePass(row)">
                    <el-icon><Right /></el-icon>
                    过号
                  </el-button>
                  <el-button type="danger" size="small" @click="handleCancel(row)">
                    <el-icon><Close /></el-icon>
                    取消
                  </el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="历史记录" name="history">
          <div class="search-bar">
            <el-form :inline="true">
              <el-form-item label="状态">
                <el-select v-model="historyStatus" placeholder="全部状态" clearable @change="loadHistory">
                  <el-option label="已入座" value="seated" />
                  <el-option label="已取消" value="cancelled" />
                  <el-option label="过号" value="passed" />
                </el-select>
              </el-form-item>
              <el-form-item label="日期">
                <el-date-picker
                  v-model="dateRange"
                  type="daterange"
                  range-separator="至"
                  start-placeholder="开始日期"
                  end-placeholder="结束日期"
                  @change="loadHistory"
                />
              </el-form-item>
            </el-form>
          </div>

          <el-table
            :data="historyList"
            v-loading="loading"
            stripe
            style="width: 100%"
          >
            <el-table-column prop="queueNumber" label="排队号" width="100">
              <template #default="{ row }">
                <span class="queue-number">{{ getQueueTypeLabel(row.queueType) }} - {{ row.queueNumber }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="customerName" label="顾客姓名" width="120" />
            <el-table-column prop="phone" label="联系电话" width="140" />
            <el-table-column prop="peopleCount" label="用餐人数" width="100" align="center">
              <template #default="{ row }">
                <span>{{ row.peopleCount }}人</span>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)" size="small">
                  {{ getStatusText(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="actualWaitTime" label="实际等待" width="100">
              <template #default="{ row }">
                <span>{{ row.actualWaitTime || '-' }}分钟</span>
              </template>
            </el-table-column>
            <el-table-column prop="createdAt" label="取号时间" width="180">
              <template #default="{ row }">
                <span>{{ formatTime(row.createdAt) }}</span>
              </template>
            </el-table-column>
          </el-table>

          <div class="pagination-container">
            <el-pagination
              v-model:current-page="pagination.page"
              v-model:page-size="pagination.pageSize"
              :page-sizes="[10, 20, 50]"
              :total="pagination.total"
              layout="total, sizes, prev, pager, next"
              @size-change="loadHistory"
              @current-change="loadHistory"
            />
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>

    <el-dialog
      v-model="seatDialogVisible"
      title="安排入座"
      width="500px"
    >
      <el-form
        ref="seatFormRef"
        :model="seatForm"
        :rules="seatRules"
        label-width="100px"
      >
        <el-form-item label="选择餐桌" prop="tableId">
          <el-select v-model="seatForm.tableId" placeholder="请选择餐桌" style="width: 100%">
            <el-option
              v-for="table in availableTables"
              :key="table.id"
              :label="`${table.tableNumber} - ${table.tableName || ''} (${table.capacity}人)`"
              :value="table.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="seatDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmSeat">确定</el-button>
        </span>
      </template>
    </el-dialog>

    <el-dialog
      v-model="addQueueDialogVisible"
      title="人工取号"
      width="500px"
    >
      <el-form
        ref="addQueueFormRef"
        :model="addQueueForm"
        :rules="addQueueRules"
        label-width="100px"
      >
        <el-form-item label="顾客姓名" prop="customerName">
          <el-input v-model="addQueueForm.customerName" placeholder="请输入顾客姓名" />
        </el-form-item>
        <el-form-item label="联系电话">
          <el-input v-model="addQueueForm.phone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="用餐人数" prop="peopleCount">
          <el-input-number v-model="addQueueForm.peopleCount" :min="1" :max="20" />
        </el-form-item>
        <el-form-item label="排队类型" prop="queueType">
          <el-radio-group v-model="addQueueForm.queueType">
            <el-radio value="small">小桌 (2-4人)</el-radio>
            <el-radio value="medium">中桌 (4-6人)</el-radio>
            <el-radio value="large">大桌 (6人以上)</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="addQueueDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="confirmAddQueue">确定取号</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getQueueList, callQueue, seatQueue, cancelQueue, passQueue } from '@/api/queue'
import { getTableList } from '@/api/table'
import dayjs from 'dayjs'

const loading = ref(false)
const submitting = ref(false)
const activeTab = ref('waiting')
const seatDialogVisible = ref(false)
const addQueueDialogVisible = ref(false)
const seatFormRef = ref(null)
const addQueueFormRef = ref(null)

const queueStats = reactive({
  small: 0,
  medium: 0,
  large: 0,
  calling: '-'
})

const waitingList = ref([])
const callingList = ref([])
const historyList = ref([])
const availableTables = ref([])
const historyStatus = ref('')
const dateRange = ref([])

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const seatForm = reactive({
  tableId: null,
  tableNumber: ''
})

const addQueueForm = reactive({
  customerName: '',
  phone: '',
  peopleCount: 2,
  queueType: 'medium'
})

const seatRules = {
  tableId: [{ required: true, message: '请选择餐桌', trigger: 'change' }]
}

const addQueueRules = {
  customerName: [{ required: true, message: '请输入顾客姓名', trigger: 'blur' }],
  peopleCount: [{ required: true, message: '请输入用餐人数', trigger: 'blur' }],
  queueType: [{ required: true, message: '请选择排队类型', trigger: 'change' }]
}

let currentQueue = null

const getQueueTypeLabel = (type) => {
  const labels = {
    small: '小桌',
    medium: '中桌',
    large: '大桌'
  }
  return labels[type] || type
}

const getStatusType = (status) => {
  const types = {
    waiting: 'warning',
    calling: 'primary',
    seated: 'success',
    cancelled: 'info',
    passed: 'danger'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    waiting: '等待中',
    calling: '叫号中',
    seated: '已入座',
    cancelled: '已取消',
    passed: '过号'
  }
  return texts[status] || status
}

const formatTime = (time) => {
  if (!time) return '-'
  return dayjs(time).format('YYYY-MM-DD HH:mm:ss')
}

const loadQueueList = async () => {
  loading.value = true
  try {
    const [waitingRes, callingRes] = await Promise.all([
      getQueueList({ status: 'waiting' }),
      getQueueList({ status: 'calling' })
    ])

    if (waitingRes.success) {
      waitingList.value = waitingRes.data.list || []
    }
    if (callingRes.success) {
      callingList.value = callingRes.data.list || []
    }

    queueStats.small = waitingList.value.filter(q => q.queueType === 'small').length
    queueStats.medium = waitingList.value.filter(q => q.queueType === 'medium').length
    queueStats.large = waitingList.value.filter(q => q.queueType === 'large').length
    queueStats.calling = callingList.value.length > 0 ? callingList.value[0].queueNumber : '-'
  } catch (error) {
    console.error('Load queue list error:', error)
  } finally {
    loading.value = false
  }
}

const loadHistory = async () => {
  loading.value = true
  try {
    const params = {
      status: historyStatus.value || undefined,
      page: pagination.page,
      pageSize: pagination.pageSize
    }

    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dayjs(dateRange.value[0]).format('YYYY-MM-DD')
      params.endDate = dayjs(dateRange.value[1]).format('YYYY-MM-DD')
    }

    const res = await getQueueList(params)
    if (res.success) {
      historyList.value = res.data.list || []
      pagination.total = res.data.pagination?.total || 0
    }
  } catch (error) {
    console.error('Load history error:', error)
  } finally {
    loading.value = false
  }
}

const loadAvailableTables = async () => {
  try {
    const res = await getTableList({ status: 'available' })
    if (res.success) {
      availableTables.value = res.data.list || []
    }
  } catch (error) {
    console.error('Load tables error:', error)
  }
}

const handleTabChange = (tab) => {
  if (tab === 'history') {
    loadHistory()
  } else {
    loadQueueList()
  }
}

const handleCall = async (row) => {
  try {
    const res = await callQueue(row.id)
    if (res.success) {
      ElMessage.success('叫号成功')
      loadQueueList()
    } else {
      ElMessage.error(res.message || '叫号失败')
    }
  } catch (error) {
    console.error('Call queue error:', error)
    ElMessage.error('叫号失败')
  }
}

const handleSeat = (row) => {
  currentQueue = row
  seatForm.tableId = null
  loadAvailableTables()
  seatDialogVisible.value = true
}

const confirmSeat = async () => {
  const valid = await seatFormRef.value.validate().catch(() => false)
  if (!valid) return

  try {
    const table = availableTables.value.find(t => t.id === seatForm.tableId)
    const res = await seatQueue(currentQueue.id, {
      tableId: seatForm.tableId,
      tableNumber: table?.tableNumber
    })

    if (res.success) {
      ElMessage.success('安排入座成功')
      seatDialogVisible.value = false
      loadQueueList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('Seat queue error:', error)
    ElMessage.error('操作失败')
  }
}

const handleCancel = async (row) => {
  try {
    await ElMessageBox.confirm('确定要取消该排队吗？', '提示', {
      type: 'warning'
    })

    const res = await cancelQueue(row.id)
    if (res.success) {
      ElMessage.success('取消成功')
      loadQueueList()
    } else {
      ElMessage.error(res.message || '取消失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Cancel queue error:', error)
    }
  }
}

const handlePass = async (row) => {
  try {
    await ElMessageBox.confirm('确定要将该排队号过号吗？', '提示', {
      type: 'warning'
    })

    const res = await passQueue(row.id)
    if (res.success) {
      ElMessage.success('已过号')
      loadQueueList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Pass queue error:', error)
    }
  }
}

const handleAddQueue = () => {
  addQueueForm.customerName = ''
  addQueueForm.phone = ''
  addQueueForm.peopleCount = 2
  addQueueForm.queueType = 'medium'
  addQueueDialogVisible.value = true
}

const confirmAddQueue = async () => {
  const valid = await addQueueFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const params = {
      customerName: addQueueForm.customerName,
      phone: addQueueForm.phone,
      peopleCount: addQueueForm.peopleCount,
      queueType: addQueueForm.queueType
    }

    const res = await getQueueList(params)
    
    if (res.success) {
      ElMessage.success('取号成功')
      addQueueDialogVisible.value = false
      loadQueueList()
    } else {
      ElMessage.error(res.message || '取号失败')
    }
  } catch (error) {
    console.error('Add queue error:', error)
    ElMessage.error('取号失败')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadQueueList()
})
</script>

<style scoped>
.queue-page {
  height: 100%;
}

.queue-stats {
  margin-bottom: 20px;
}

.stat-card {
  cursor: pointer;
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-content {
  text-align: center;
}

.stat-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #333;
}

.stat-value.calling {
  color: #FF6B6B;
}

.queue-number {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.queue-number.calling {
  color: #FF6B6B;
}

.table-actions {
  display: flex;
  gap: 8px;
}

.search-bar {
  margin-bottom: 16px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.dialog-footer {
  text-align: right;
}
</style>
