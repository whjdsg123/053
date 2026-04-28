<template>
  <div class="dashboard">
    <div class="stats-cards">
      <el-row :gutter="20">
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card" :body-style="{ padding: '20px' }">
            <div class="stat-item">
              <div class="stat-card-header">
                <span class="stat-card-label">今日订单</span>
                <el-icon class="stat-icon today"><Document /></el-icon>
              </div>
              <div class="stat-card-value">{{ statistics.today?.orderCount || 0 }}</div>
              <div class="stat-card-trend up" v-if="statistics.today?.orderCount > 0">
                <el-icon><Top /></el-icon>
                <span>+12.5%</span>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card" :body-style="{ padding: '20px' }">
            <div class="stat-item">
              <div class="stat-card-header">
                <span class="stat-card-label">今日营收</span>
                <el-icon class="stat-icon money"><Money /></el-icon>
              </div>
              <div class="stat-card-value">¥{{ statistics.today?.revenue || 0 }}</div>
              <div class="stat-card-trend up" v-if="statistics.today?.revenue > 0">
                <el-icon><Top /></el-icon>
                <span>+8.3%</span>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card" :body-style="{ padding: '20px' }">
            <div class="stat-item">
              <div class="stat-card-header">
                <span class="stat-card-label">待处理订单</span>
                <el-icon class="stat-icon pending"><Timer /></el-icon>
              </div>
              <div class="stat-card-value">{{ statistics.summary?.pendingOrders || 0 }}</div>
              <div class="stat-card-trend">
                <span>需要关注</span>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card" :body-style="{ padding: '20px' }">
            <div class="stat-item">
              <div class="stat-card-header">
                <span class="stat-card-label">在用餐桌</span>
                <el-icon class="stat-icon table"><CoffeeCup /></el-icon>
              </div>
              <div class="stat-card-value">{{ statistics.summary?.occupiedTables || 0 }}</div>
              <div class="stat-card-trend">
                <span>总桌数: {{ statistics.summary?.customerCount || 0 }}</span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <el-row :gutter="20">
      <el-col :span="16">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="chart-header">
              <span class="chart-title">销售趋势</span>
              <el-radio-group v-model="salesTrendType" size="small" @change="loadSalesTrend">
                <el-radio-button label="day">今日</el-radio-button>
                <el-radio-button label="week">本周</el-radio-button>
                <el-radio-button label="month">本月</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="salesChartRef" class="chart-container"></div>
        </el-card>
      </el-col>
      
      <el-col :span="8">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <span class="chart-title">热门菜品排行</span>
          </template>
          <div class="rank-list">
            <div
              class="rank-item"
              v-for="(item, index) in topDishes"
              :key="item.dishId"
            >
              <div class="rank-number" :class="'rank-' + (index + 1)">
                {{ index + 1 }}
              </div>
              <div class="rank-info">
                <div class="rank-name">{{ item.dishName }}</div>
                <div class="rank-meta">
                  <span>销量: {{ item.totalQuantity }}</span>
                  <span>营收: ¥{{ item.totalRevenue }}</span>
                </div>
              </div>
              <el-progress
                :percentage="getRankPercentage(index)"
                :color="getRankColor(index)"
                :stroke-width="6"
              />
            </div>
            <div class="empty-state" v-if="topDishes.length === 0">
              <span class="text-gray">暂无数据</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="mt-20">
      <el-col :span="12">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <span class="chart-title">各档口出餐效率</span>
          </template>
          <div ref="cookTimeChartRef" class="chart-container"></div>
        </el-card>
      </el-col>
      
      <el-col :span="12">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <span class="chart-title">最新订单</span>
          </template>
          <el-table :data="recentOrders" style="width: 100%" :show-header="false">
            <el-table-column prop="tableNumber" width="80">
              <template #default="{ row }">
                <span class="table-number" v-if="row.tableNumber">{{ row.tableNumber }}</span>
                <el-tag v-else type="info" size="small">外卖</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="orderNo" width="150">
              <template #default="{ row }">
                <span class="order-no">{{ row.orderNo }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="status" width="100">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)" size="small">
                  {{ getStatusText(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="payableAmount" align="right">
              <template #default="{ row }">
                <span class="amount">¥{{ row.payableAmount || row.totalAmount }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import { getOverview, getSalesTrend, getTopDishes, getCookTime, getOrderList } from '@/api/statistics'
import dayjs from 'dayjs'

const salesChartRef = ref(null)
const cookTimeChartRef = ref(null)
const salesChart = ref(null)
const cookTimeChart = ref(null)
const salesTrendType = ref('day')

const statistics = ref({
  today: { orderCount: 0, revenue: 0 },
  summary: { pendingOrders: 0, occupiedTables: 0, customerCount: 0 }
})

const topDishes = ref([])
const recentOrders = ref([])

const getStatusType = (status) => {
  const types = {
    pending: 'warning',
    confirmed: 'primary',
    preparing: 'primary',
    ready: 'success',
    completed: 'success',
    cancelled: 'info',
    refunded: 'info'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    pending: '待支付',
    confirmed: '已确认',
    preparing: '制作中',
    ready: '待取餐',
    completed: '已完成',
    cancelled: '已取消',
    refunded: '已退款'
  }
  return texts[status] || status
}

const getRankPercentage = (index) => {
  const percentages = [100, 85, 70, 55, 40, 30, 25, 20, 15, 10]
  return percentages[index] || 10
}

const getRankColor = (index) => {
  const colors = ['#FF6B6B', '#FAAD14', '#52C41A', '#1890FF', '#722ED1']
  return colors[index] || '#BFBFBF'
}

const loadStatistics = async () => {
  try {
    const res = await getOverview()
    if (res.success) {
      statistics.value = res.data
    }
  } catch (error) {
    console.error('Load statistics error:', error)
  }
}

const loadSalesTrend = async () => {
  try {
    const params = { type: salesTrendType.value }
    const res = await getSalesTrend(params)
    if (res.success && salesChart.value) {
      const data = res.data || []
      salesChart.value.setOption({
        xAxis: {
          data: data.map(item => item.date)
        },
        series: [
          {
            name: '订单数',
            type: 'bar',
            data: data.map(item => item.orderCount || 0)
          },
          {
            name: '营收',
            type: 'line',
            yAxisIndex: 1,
            smooth: true,
            data: data.map(item => item.revenue || 0)
          }
        ]
      })
    }
  } catch (error) {
    console.error('Load sales trend error:', error)
  }
}

const loadTopDishes = async () => {
  try {
    const res = await getTopDishes({ limit: 10 })
    if (res.success) {
      topDishes.value = res.data || []
    }
  } catch (error) {
    console.error('Load top dishes error:', error)
  }
}

const loadCookTime = async () => {
  try {
    const res = await getCookTime()
    if (res.success && cookTimeChart.value) {
      const byStation = res.data.byStation || []
      cookTimeChart.value.setOption({
        xAxis: {
          data: byStation.map(item => item.stationName)
        },
        series: [
          {
            name: '平均耗时',
            type: 'bar',
            data: byStation.map(item => item.avgTime || 0),
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#83bff6' },
                { offset: 0.5, color: '#188df0' },
                { offset: 1, color: '#188df0' }
              ])
            }
          }
        ]
      })
    }
  } catch (error) {
    console.error('Load cook time error:', error)
  }
}

const loadRecentOrders = async () => {
  try {
    const res = await getOrderList({ pageSize: 5 })
    if (res.success) {
      recentOrders.value = res.data.list || []
    }
  } catch (error) {
    console.error('Load recent orders error:', error)
  }
}

const initCharts = () => {
  if (salesChartRef.value) {
    salesChart.value = echarts.init(salesChartRef.value)
    salesChart.value.setOption({
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        }
      },
      legend: {
        data: ['订单数', '营收']
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: []
      },
      yAxis: [
        {
          type: 'value',
          name: '订单数'
        },
        {
          type: 'value',
          name: '营收(元)',
          position: 'right'
        }
      ],
      series: [
        {
          name: '订单数',
          type: 'bar',
          data: [],
          itemStyle: {
            color: '#52C41A'
          }
        },
        {
          name: '营收',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          data: [],
          itemStyle: {
            color: '#FF6B6B'
          }
        }
      ]
    })
  }

  if (cookTimeChartRef.value) {
    cookTimeChart.value = echarts.init(cookTimeChartRef.value)
    cookTimeChart.value.setOption({
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: []
      },
      yAxis: {
        type: 'value',
        name: '平均耗时(分钟)'
      },
      series: [
        {
          name: '平均耗时',
          type: 'bar',
          data: []
        }
      ]
    })
  }
}

const handleResize = () => {
  salesChart.value?.resize()
  cookTimeChart.value?.resize()
}

onMounted(() => {
  initCharts()
  loadStatistics()
  loadSalesTrend()
  loadTopDishes()
  loadCookTime()
  loadRecentOrders()
  
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  salesChart.value?.dispose()
  cookTimeChart.value?.dispose()
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.dashboard {
  height: 100%;
}

.stat-card {
  margin-bottom: 20px;
}

.stat-item {
  display: flex;
  flex-direction: column;
}

.stat-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.stat-card-label {
  font-size: 14px;
  color: #666;
}

.stat-icon {
  font-size: 24px;
  padding: 8px;
  border-radius: 8px;
}

.stat-icon.today {
  background: rgba(82, 196, 26, 0.1);
  color: #52C41A;
}

.stat-icon.money {
  background: rgba(255, 107, 107, 0.1);
  color: #FF6B6B;
}

.stat-icon.pending {
  background: rgba(250, 173, 20, 0.1);
  color: #FAAD14;
}

.stat-icon.table {
  background: rgba(24, 144, 255, 0.1);
  color: #1890FF;
}

.stat-card-value {
  font-size: 32px;
  font-weight: 700;
  color: #333;
}

.stat-card-trend {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  margin-top: 8px;
}

.stat-card-trend.up {
  color: #52C41A;
}

.chart-card {
  height: 100%;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.chart-container {
  height: 300px;
}

.rank-list {
  padding: 10px 0;
}

.rank-item {
  padding: 12px 0;
  border-bottom: 1px solid #F0F0F0;
}

.rank-item:last-child {
  border-bottom: none;
}

.rank-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  color: #666;
  background: #F5F5F5;
  margin-right: 12px;
}

.rank-number.rank-1 {
  background: linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%);
  color: #FFF;
}

.rank-number.rank-2 {
  background: linear-gradient(135deg, #FAAD14 0%, #FFC107 100%);
  color: #FFF;
}

.rank-number.rank-3 {
  background: linear-gradient(135deg, #52C41A 0%, #73D13D 100%);
  color: #FFF;
}

.rank-info {
  display: inline-flex;
  flex-direction: column;
  vertical-align: middle;
  width: calc(100% - 40px);
}

.rank-name {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin-bottom: 4px;
}

.rank-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #999;
}

.empty-state {
  text-align: center;
  padding: 40px 0;
  color: #BFBFBF;
  font-size: 14px;
}

.table-number {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.order-no {
  font-size: 12px;
  color: #666;
  font-family: 'Monaco', 'Consolas', monospace;
}

.amount {
  font-size: 14px;
  font-weight: 600;
  color: #FF6B6B;
}

.text-gray {
  color: #BFBFBF;
}

.mt-20 {
  margin-top: 20px;
}
</style>
