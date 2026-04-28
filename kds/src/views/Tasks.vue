<template>
  <div class="tasks-container">
    <el-header class="tasks-header">
      <div class="header-left">
        <router-link to="/" class="back-btn">
          <el-icon><ArrowLeft /></el-icon>
          <span>返回仪表盘</span>
        </router-link>
        <h2 class="title">后厨任务管理</h2>
      </div>
      
      <div class="header-right">
        <el-select v-model="queryParams.status" placeholder="任务状态" clearable size="small" @change="handleQuery">
          <el-option label="待制作" value="pending" />
          <el-option label="制作中" value="preparing" />
          <el-option label="已完成" value="completed" />
          <el-option label="已取消" value="cancelled" />
        </el-select>
        
        <el-select v-model="queryParams.stationId" placeholder="档口筛选" clearable size="small" @change="handleQuery">
          <el-option v-for="station in stations" :key="station.id" :label="station.name" :value="station.id" />
        </el-select>
        
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          size="small"
          @change="handleDateChange"
        />
        
        <el-button type="primary" size="small" @click="handleQuery">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
        
        <el-button size="small" @click="resetQuery">
          <el-icon><Refresh /></el-icon>
          重置
        </el-button>
      </div>
    </el-header>

    <el-main class="tasks-main">
      <el-table
        :data="taskList"
        v-loading="loading"
        stripe
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        
        <el-table-column prop="tableNumber" label="桌号/类型" width="120">
          <template #default="{ row }">
            <div class="table-info">
              <span class="table-number" v-if="row.tableNumber">{{ row.tableNumber }}</span>
              <el-tag v-else type="info" size="small">外卖</el-tag>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="orderNo" label="订单号" width="180" />
        
        <el-table-column prop="dishName" label="菜品名称" min-width="180">
          <template #default="{ row }">
            <div class="dish-info">
              <span class="dish-name">{{ row.dishName }}</span>
              <el-tag v-if="row.isUrgent" type="danger" effect="dark" size="small" class="ml-2">加急</el-tag>
              <el-tag v-if="row.spiciness > 0" :type="getSpicinessType(row.spiciness)" size="small" class="ml-2">
                {{ '🌶️'.repeat(row.spiciness) }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="quantity" label="数量" width="80" align="center">
          <template #default="{ row }">
            <span class="quantity">{{ row.quantity }}</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="specificationText" label="规格" min-width="120">
          <template #default="{ row }">
            <span v-if="row.specificationText">{{ row.specificationText }}</span>
            <span v-else class="text-gray">-</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="remark" label="备注" min-width="150">
          <template #default="{ row }">
            <div v-if="row.remark" class="remark">
              <el-icon><ChatDotRound /></el-icon>
              <span>{{ row.remark }}</span>
            </div>
            <span v-else class="text-gray">-</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" effect="light">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="createdAt" label="下单时间" width="160">
          <template #default="{ row }">
            <span>{{ formatDateTime(row.createdAt) }}</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="cookingTime" label="制作时长" width="100" align="center">
          <template #default="{ row }">
            <span v-if="row.actualTime">{{ row.actualTime }}分钟</span>
            <span v-else-if="row.status === 'preparing'">{{ getCookingTime(row.startedAt) }}分钟</span>
            <span v-else class="text-gray">-</span>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'pending'"
              type="primary"
              size="small"
              @click="startTask(row)"
            >
              开始制作
            </el-button>
            
            <el-button
              v-if="row.status === 'preparing'"
              type="success"
              size="small"
              @click="completeTask(row)"
            >
              完成出品
            </el-button>
            
            <el-button
              v-if="row.status === 'pending' || row.status === 'preparing'"
              type="warning"
              size="small"
              @click="urgentTask(row)"
              :disabled="row.isUrgent"
            >
              加急
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="queryParams.page"
          v-model:page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleQuery"
          @current-change="handleQuery"
        />
      </div>
    </el-main>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getTasks, startTask, completeTask, urgentTask } from '@/api/kitchen'
import dayjs from 'dayjs'

const router = useRouter()

const loading = ref(false)
const stations = ref([])
const taskList = ref([])
const total = ref(0)
const selectedRows = ref([])
const dateRange = ref([])

const queryParams = reactive({
  page: 1,
  pageSize: 20,
  status: '',
  stationId: null
})

const getStatusType = (status) => {
  const types = {
    pending: 'warning',
    preparing: 'primary',
    completed: 'success',
    cancelled: 'info'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    pending: '待制作',
    preparing: '制作中',
    completed: '已完成',
    cancelled: '已取消'
  }
  return texts[status] || status
}

const getSpicinessType = (level) => {
  const types = ['', 'warning', 'danger', 'danger']
  return types[level] || ''
}

const formatDateTime = (date) => {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}

const getCookingTime = (startedAt) => {
  if (!startedAt) return 0
  return dayjs().diff(dayjs(startedAt), 'minute')
}

const handleSelectionChange = (rows) => {
  selectedRows.value = rows
}

const loadTasks = async () => {
  loading.value = true
  try {
    const params = { ...queryParams }
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dayjs(dateRange.value[0]).format('YYYY-MM-DD')
      params.endDate = dayjs(dateRange.value[1]).format('YYYY-MM-DD')
    }

    const res = await getTasks(params)
    if (res.success) {
      taskList.value = res.data.list || []
      total.value = res.data.pagination?.total || 0
    }
  } catch (error) {
    console.error('Load tasks error:', error)
    ElMessage.error('加载任务失败')
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.page = 1
  loadTasks()
}

const resetQuery = () => {
  queryParams.page = 1
  queryParams.pageSize = 20
  queryParams.status = ''
  queryParams.stationId = null
  dateRange.value = []
  loadTasks()
}

const handleDateChange = () => {
  handleQuery()
}

const startTask = async (row) => {
  try {
    const res = await startTask(row.id)
    if (res.success) {
      ElMessage.success('已开始制作')
      loadTasks()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('Start task error:', error)
    ElMessage.error('操作失败')
  }
}

const completeTask = async (row) => {
  try {
    await ElMessageBox.confirm('确认该菜品已完成出品？', '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'success'
    })

    const res = await completeTask(row.id)
    if (res.success) {
      ElMessage.success('已完成出品')
      loadTasks()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Complete task error:', error)
      ElMessage.error('操作失败')
    }
  }
}

const urgentTask = async (row) => {
  try {
    await ElMessageBox.confirm('确认将该任务设为加急？', '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const res = await urgentTask(row.id)
    if (res.success) {
      ElMessage.success('已设为加急')
      loadTasks()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Urgent task error:', error)
      ElMessage.error('操作失败')
    }
  }
}

onMounted(() => {
  loadTasks()
})
</script>

<style scoped>
.tasks-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #F5F7FA;
}

.tasks-header {
  background: #FFFFFF;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 60px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #666;
  text-decoration: none;
  font-size: 14px;
}

.back-btn:hover {
  color: #FF6B6B;
}

.title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin: 0;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.tasks-main {
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
}

.table-info {
  display: flex;
  align-items: center;
}

.table-number {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.dish-info {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.dish-name {
  font-size: 14px;
  color: #333;
}

.ml-2 {
  margin-left: 8px;
}

.quantity {
  font-size: 16px;
  font-weight: 600;
  color: #FF6B6B;
}

.remark {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #FF6B6B;
}

.text-gray {
  color: #BFBFBF;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
