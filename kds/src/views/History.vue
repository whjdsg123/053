<template>
  <div class="history-container">
    <el-header class="history-header">
      <div class="header-left">
        <router-link to="/" class="back-btn">
          <el-icon><ArrowLeft /></el-icon>
          <span>返回仪表盘</span>
        </router-link>
        <h2 class="title">历史记录</h2>
      </div>
      
      <div class="header-right">
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          size="small"
        />
        
        <el-button type="primary" size="small" @click="loadStatistics">
          <el-icon><DataAnalysis /></el-icon>
          统计报表
        </el-button>
        
        <el-button size="small" @click="exportData">
          <el-icon><Download /></el-icon>
          导出数据
        </el-button>
      </div>
    </el-header>

    <el-main class="history-main">
      <div class="stats-cards">
        <el-row :gutter="20">
          <el-col :span="6">
            <el-card shadow="hover">
              <div class="stat-item">
                <div class="stat-label">总任务数</div>
                <div class="stat-value">{{ statistics.totalTasks || 0 }}</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover">
              <div class="stat-item">
                <div class="stat-label">已完成</div>
                <div class="stat-value text-success">{{ statistics.completedTasks || 0 }}</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover">
              <div class="stat-item">
                <div class="stat-label">平均制作时间</div>
                <div class="stat-value">{{ statistics.avgTime || 0 }}分钟</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover">
              <div class="stat-item">
                <div class="stat-label">加急订单</div>
                <div class="stat-value text-danger">{{ statistics.urgentTasks || 0 }}</div>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <div class="chart-section" v-if="showChart">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>各档口制作效率</span>
            </div>
          </template>
          <div class="station-stats">
            <div
              class="station-item"
              v-for="station in stationStats"
              :key="station.stationId"
            >
              <div class="station-info">
                <div class="station-name">{{ station.stationName || '未知档口' }}</div>
                <div class="station-meta">
                  <span>完成: {{ station.total }}个</span>
                  <span>平均: {{ station.avgTime }}分钟</span>
                </div>
              </div>
              <el-progress
                :percentage="getEfficiencyPercentage(station.avgTime)"
                :color="getProgressColor(station.avgTime)"
              />
            </div>
          </div>
        </el-card>
      </div>

      <div class="table-section">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>任务明细</span>
            </div>
          </template>
          
          <el-table
            :data="taskList"
            v-loading="loading"
            stripe
            style="width: 100%"
          >
            <el-table-column prop="tableNumber" label="桌号" width="100" />
            <el-table-column prop="orderNo" label="订单号" width="160" />
            <el-table-column prop="dishName" label="菜品名称" min-width="150" />
            <el-table-column prop="quantity" label="数量" width="80" align="center" />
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
            <el-table-column prop="startedAt" label="开始时间" width="160">
              <template #default="{ row }">
                <span>{{ formatDateTime(row.startedAt) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="completedAt" label="完成时间" width="160">
              <template #default="{ row }">
                <span>{{ formatDateTime(row.completedAt) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="actualTime" label="制作时长" width="100" align="center">
              <template #default="{ row }">
                <span v-if="row.actualTime">{{ row.actualTime }}分钟</span>
                <span v-else class="text-gray">-</span>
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
              @size-change="loadTasks"
              @current-change="loadTasks"
            />
          </div>
        </el-card>
      </div>
    </el-main>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getTasks, getStatistics } from '@/api/kitchen'
import dayjs from 'dayjs'

const loading = ref(false)
const showChart = ref(true)
const taskList = ref([])
const total = ref(0)
const dateRange = ref([
  dayjs().subtract(7, 'day').toDate(),
  dayjs().toDate()
])

const queryParams = reactive({
  page: 1,
  pageSize: 20,
  status: 'completed'
})

const statistics = ref({
  totalTasks: 0,
  completedTasks: 0,
  avgTime: 0,
  urgentTasks: 0
})

const stationStats = ref([])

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

const formatDateTime = (date) => {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}

const getEfficiencyPercentage = (avgTime) => {
  const targetTime = 15
  const percentage = Math.max(0, Math.min(100, ((targetTime - avgTime) / targetTime * 50) + 50))
  return Math.round(percentage)
}

const getProgressColor = (avgTime) => {
  if (avgTime <= 10) return '#52C41A'
  if (avgTime <= 20) return '#FAAD14'
  return '#FF4D4F'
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
    ElMessage.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

const loadStatistics = async () => {
  try {
    const params = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dayjs(dateRange.value[0]).format('YYYY-MM-DD')
      params.endDate = dayjs(dateRange.value[1]).format('YYYY-MM-DD')
    }

    const res = await getStatistics(params)
    if (res.success) {
      statistics.value = res.data.summary || {}
      stationStats.value = res.data.byStation || []
    }
  } catch (error) {
    console.error('Load statistics error:', error)
    ElMessage.error('加载统计数据失败')
  }
}

const exportData = () => {
  ElMessage.info('导出功能开发中')
}

onMounted(() => {
  loadTasks()
  loadStatistics()
})
</script>

<style scoped>
.history-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #F5F7FA;
}

.history-header {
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

.history-main {
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stat-item {
  text-align: center;
}

.stat-label {
  font-size: 13px;
  color: #999;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #333;
}

.stat-value.text-success {
  color: #52C41A;
}

.stat-value.text-danger {
  color: #FF4D4F;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.station-stats {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.station-item {
  padding: 16px;
  background: #FAFAFA;
  border-radius: 8px;
}

.station-info {
  margin-bottom: 12px;
}

.station-name {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin-bottom: 6px;
}

.station-meta {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: #666;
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
