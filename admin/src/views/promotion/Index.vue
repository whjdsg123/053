<template>
  <div class="promotion-page">
    <div class="page-container">
      <div class="page-header">
        <h3 class="page-title">活动管理</h3>
        <el-button type="primary" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          新增活动
        </el-button>
      </div>

      <el-tabs v-model="activeTab" type="border-card">
        <el-tab-pane label="进行中" name="active">
          <el-table
            :data="activeList"
            v-loading="loading"
            stripe
            style="width: 100%"
          >
            <el-table-column prop="name" label="活动名称" min-width="150">
              <template #default="{ row }">
                <div class="promotion-name">
                  <el-tag :type="getTypeTagType(row.type)" size="small">
                    {{ getTypeText(row.type) }}
                  </el-tag>
                  <span>{{ row.name }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="type" label="优惠内容" min-width="200">
              <template #default="{ row }">
                <div class="promotion-content">
                  <span v-if="row.type === 'discount'">
                    {{ row.discountValue }}折优惠
                  </span>
                  <span v-else-if="row.type === 'full_reduction'">
                    满{{ row.fullAmount }}减{{ row.discountValue }}
                  </span>
                  <span v-else-if="row.type === 'special_offer'">
                    特价菜品
                  </span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="startDate" label="活动时间" width="280">
              <template #default="{ row }">
                <div class="time-range">
                  <span>{{ formatDate(row.startDate) }}</span>
                  <span class="separator">至</span>
                  <span>{{ formatDate(row.endDate) }}</span>
                </div>
                <div class="time-countdown">
                  <el-progress
                    :percentage="getProgress(row)"
                    :color="getProgressColor(row)"
                    :stroke-width="6"
                  />
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag type="success" size="small" effect="dark">进行中</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200" fixed="right">
              <template #default="{ row }">
                <div class="table-actions">
                  <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
                  <el-button type="info" link size="small" @click="handleView(row)">查看</el-button>
                  <el-button type="danger" link size="small" @click="handleEnd(row)">结束</el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="即将开始" name="upcoming">
          <el-table
            :data="upcomingList"
            v-loading="loading"
            stripe
            style="width: 100%"
          >
            <el-table-column prop="name" label="活动名称" min-width="150">
              <template #default="{ row }">
                <div class="promotion-name">
                  <el-tag :type="getTypeTagType(row.type)" size="small">
                    {{ getTypeText(row.type) }}
                  </el-tag>
                  <span>{{ row.name }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="type" label="优惠内容" min-width="200">
              <template #default="{ row }">
                <div class="promotion-content">
                  <span v-if="row.type === 'discount'">
                    {{ row.discountValue }}折优惠
                  </span>
                  <span v-else-if="row.type === 'full_reduction'">
                    满{{ row.fullAmount }}减{{ row.discountValue }}
                  </span>
                  <span v-else-if="row.type === 'special_offer'">
                    特价菜品
                  </span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="startDate" label="开始时间" width="280">
              <template #default="{ row }">
                <div class="time-range">
                  <span>{{ formatDate(row.startDate) }}</span>
                </div>
                <div class="time-countdown">
                  距离开始: {{ getCountdown(row) }}
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag type="warning" size="small">即将开始</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200" fixed="right">
              <template #default="{ row }">
                <div class="table-actions">
                  <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
                  <el-button type="info" link size="small" @click="handleView(row)">查看</el-button>
                  <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="已结束" name="ended">
          <el-table
            :data="endedList"
            v-loading="loading"
            stripe
            style="width: 100%"
          >
            <el-table-column prop="name" label="活动名称" min-width="150">
              <template #default="{ row }">
                <div class="promotion-name">
                  <el-tag :type="getTypeTagType(row.type)" size="small">
                    {{ getTypeText(row.type) }}
                  </el-tag>
                  <span>{{ row.name }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="type" label="优惠内容" min-width="200">
              <template #default="{ row }">
                <div class="promotion-content">
                  <span v-if="row.type === 'discount'">
                    {{ row.discountValue }}折优惠
                  </span>
                  <span v-else-if="row.type === 'full_reduction'">
                    满{{ row.fullAmount }}减{{ row.discountValue }}
                  </span>
                  <span v-else-if="row.type === 'special_offer'">
                    特价菜品
                  </span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="startDate" label="活动时间" width="280">
              <template #default="{ row }">
                <div class="time-range">
                  <span>{{ formatDate(row.startDate) }}</span>
                  <span class="separator">至</span>
                  <span>{{ formatDate(row.endDate) }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag type="info" size="small">已结束</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <div class="table-actions">
                  <el-button type="info" link size="small" @click="handleView(row)">查看</el-button>
                  <el-button type="primary" link size="small" @click="handleCopy(row)">复制</el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑活动' : '新增活动'"
      width="600px"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form
        ref="promotionFormRef"
        :model="promotionForm"
        :rules="promotionRules"
        label-width="120px"
      >
        <el-form-item label="活动名称" prop="name">
          <el-input v-model="promotionForm.name" placeholder="请输入活动名称" />
        </el-form-item>
        <el-form-item label="活动类型" prop="type">
          <el-radio-group v-model="promotionForm.type">
            <el-radio value="discount">折扣</el-radio>
            <el-radio value="full_reduction">满减</el-radio>
            <el-radio value="special_offer">特价</el-radio>
          </el-radio-group>
        </el-form-item>

        <template v-if="promotionForm.type === 'discount'">
          <el-form-item label="折扣值" prop="discountValue">
            <el-select v-model="promotionForm.discountValue" placeholder="请选择折扣">
              <el-option :value="5" label="5折" />
              <el-option :value="6" label="6折" />
              <el-option :value="7" label="7折" />
              <el-option :value="8" label="8折" />
              <el-option :value="8.8" label="8.8折" />
              <el-option :value="9" label="9折" />
              <el-option :value="9.5" label="9.5折" />
            </el-select>
          </el-form-item>
        </template>

        <template v-else-if="promotionForm.type === 'full_reduction'">
          <el-form-item label="满减规则">
            <div class="full-reduction-row">
              <span>满</span>
              <el-input-number v-model="promotionForm.fullAmount" :min="0" :precision="2" />
              <span>减</span>
              <el-input-number v-model="promotionForm.discountValue" :min="0" :precision="2" />
              <span>元</span>
            </div>
          </el-form-item>
        </template>

        <template v-else-if="promotionForm.type === 'special_offer'">
          <el-form-item label="选择菜品">
            <el-select v-model="promotionForm.dishIds" multiple placeholder="请选择特价菜品" style="width: 100%">
              <el-option
                v-for="dish in dishes"
                :key="dish.id"
                :label="`${dish.name} (原价¥${dish.price})`"
                :value="dish.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="特价折扣">
            <el-select v-model="promotionForm.discountValue" placeholder="请选择折扣">
              <el-option :value="5" label="5折" />
              <el-option :value="6" label="6折" />
              <el-option :value="7" label="7折" />
              <el-option :value="8" label="8折" />
            </el-select>
          </el-form-item>
        </template>

        <el-form-item label="活动时间" prop="dateRange">
          <el-date-picker
            v-model="promotionForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="适用范围">
          <el-checkbox-group v-model="promotionForm.applyScope">
            <el-checkbox label="all">全部菜品</el-checkbox>
            <el-checkbox label="category">指定分类</el-checkbox>
            <el-checkbox label="dish">指定菜品</el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="活动状态">
          <el-radio-group v-model="promotionForm.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
        </span>
      </template>
    </el-dialog>

    <el-dialog
      v-model="viewDialogVisible"
      title="活动详情"
      width="500px"
    >
      <div v-if="currentPromotion" class="promotion-detail">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="活动名称">{{ currentPromotion.name }}</el-descriptions-item>
          <el-descriptions-item label="活动类型">{{ getTypeText(currentPromotion.type) }}</el-descriptions-item>
          <el-descriptions-item label="优惠内容">
            <template v-if="currentPromotion.type === 'discount'">
              {{ currentPromotion.discountValue }}折优惠
            </template>
            <template v-else-if="currentPromotion.type === 'full_reduction'">
              满{{ currentPromotion.fullAmount }}元减{{ currentPromotion.discountValue }}元
            </template>
            <template v-else-if="currentPromotion.type === 'special_offer'">
              指定菜品 {{ currentPromotion.discountValue }}折
            </template>
          </el-descriptions-item>
          <el-descriptions-item label="活动时间">
            {{ formatDate(currentPromotion.startDate) }} 至 {{ formatDate(currentPromotion.endDate) }}
          </el-descriptions-item>
          <el-descriptions-item label="活动状态">
            <el-tag :type="currentPromotion.status === 'active' ? 'success' : 'info'" size="small">
              {{ currentPromotion.status === 'active' ? '进行中' : '已结束' }}
            </el-tag>
          </el-descriptions-item>
        </el-descriptions>
      </div>
      <template #footer>
        <el-button @click="viewDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getPromotionList, createPromotion, updatePromotion, deletePromotion } from '@/api/promotion'
import { getDishList } from '@/api/dish'
import dayjs from 'dayjs'

const loading = ref(false)
const submitting = ref(false)
const activeTab = ref('active')
const dialogVisible = ref(false)
const viewDialogVisible = ref(false)
const isEdit = ref(false)
const promotionFormRef = ref(null)
const currentPromotion = ref(null)
const dishes = ref([])

const promotionList = ref([])

const activeList = ref([])
const upcomingList = ref([])
const endedList = ref([])

const promotionForm = reactive({
  id: null,
  name: '',
  type: 'discount',
  discountValue: null,
  fullAmount: null,
  dishIds: [],
  dateRange: [],
  applyScope: ['all'],
  status: 'active'
})

const promotionRules = {
  name: [{ required: true, message: '请输入活动名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择活动类型', trigger: 'change' }],
  dateRange: [{ required: true, message: '请选择活动时间', trigger: 'change' }]
}

const getTypeTagType = (type) => {
  const types = {
    discount: 'primary',
    full_reduction: 'warning',
    special_offer: 'danger'
  }
  return types[type] || 'info'
}

const getTypeText = (type) => {
  const texts = {
    discount: '折扣',
    full_reduction: '满减',
    special_offer: '特价'
  }
  return texts[type] || type
}

const formatDate = (date) => {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD')
}

const getProgress = (row) => {
  const now = dayjs()
  const start = dayjs(row.startDate)
  const end = dayjs(row.endDate)
  const total = end.diff(start, 'day')
  const current = now.diff(start, 'day')
  return Math.round((current / total) * 100)
}

const getProgressColor = (row) => {
  const progress = getProgress(row)
  if (progress > 80) return '#FF6B6B'
  if (progress > 50) return '#F59E0B'
  return '#10B981'
}

const getCountdown = (row) => {
  const now = dayjs()
  const start = dayjs(row.startDate)
  const diff = start.diff(now, 'day')
  if (diff > 0) return `${diff}天`
  const hours = start.diff(now, 'hour')
  if (hours > 0) return `${hours}小时`
  return '即将开始'
}

const loadPromotionList = async () => {
  loading.value = true
  try {
    const res = await getPromotionList({ pageSize: 100 })
    if (res.success) {
      promotionList.value = res.data.list || []
      
      const now = dayjs()
      activeList.value = promotionList.value.filter(p => {
        return p.status === 'active' && 
               now.isAfter(dayjs(p.startDate)) && 
               now.isBefore(dayjs(p.endDate))
      })
      
      upcomingList.value = promotionList.value.filter(p => {
        return p.status === 'active' && now.isBefore(dayjs(p.startDate))
      })
      
      endedList.value = promotionList.value.filter(p => {
        return p.status === 'inactive' || now.isAfter(dayjs(p.endDate))
      })
    }
  } catch (error) {
    console.error('Load promotion list error:', error)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

const loadDishes = async () => {
  try {
    const res = await getDishList({ status: 'available', pageSize: 100 })
    if (res.success) {
      dishes.value = res.data.list || []
    }
  } catch (error) {
    console.error('Load dishes error:', error)
  }
}

const handleAdd = () => {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  Object.assign(promotionForm, {
    id: row.id,
    name: row.name,
    type: row.type,
    discountValue: row.discountValue,
    fullAmount: row.fullAmount,
    dishIds: row.dishIds || [],
    dateRange: [row.startDate, row.endDate],
    applyScope: row.applyScope || ['all'],
    status: row.status
  })
  dialogVisible.value = true
}

const handleView = (row) => {
  currentPromotion.value = row
  viewDialogVisible.value = true
}

const handleCopy = (row) => {
  isEdit.value = false
  Object.assign(promotionForm, {
    id: null,
    name: row.name + ' (复制)',
    type: row.type,
    discountValue: row.discountValue,
    fullAmount: row.fullAmount,
    dishIds: row.dishIds || [],
    dateRange: [],
    applyScope: row.applyScope || ['all'],
    status: 'inactive'
  })
  dialogVisible.value = true
}

const handleEnd = async (row) => {
  try {
    await ElMessageBox.confirm('确定要结束该活动吗？', '提示', {
      type: 'warning'
    })

    const res = await updatePromotion(row.id, { status: 'inactive' })
    if (res.success) {
      ElMessage.success('活动已结束')
      loadPromotionList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('End promotion error:', error)
    }
  }
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该活动吗？', '提示', {
      type: 'warning'
    })

    const res = await deletePromotion(row.id)
    if (res.success) {
      ElMessage.success('删除成功')
      loadPromotionList()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Delete promotion error:', error)
    }
  }
}

const handleSubmit = async () => {
  const valid = await promotionFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const params = {
      name: promotionForm.name,
      type: promotionForm.type,
      discountValue: promotionForm.discountValue,
      fullAmount: promotionForm.fullAmount,
      dishIds: promotionForm.dishIds,
      startDate: promotionForm.dateRange[0],
      endDate: promotionForm.dateRange[1],
      applyScope: promotionForm.applyScope,
      status: promotionForm.status
    }

    let res
    if (isEdit.value) {
      res = await updatePromotion(promotionForm.id, params)
    } else {
      res = await createPromotion(params)
    }

    if (res.success) {
      ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
      dialogVisible.value = false
      loadPromotionList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('Submit promotion error:', error)
    ElMessage.error('操作失败')
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  Object.assign(promotionForm, {
    id: null,
    name: '',
    type: 'discount',
    discountValue: null,
    fullAmount: null,
    dishIds: [],
    dateRange: [],
    applyScope: ['all'],
    status: 'active'
  })
  promotionFormRef.value?.resetFields()
}

onMounted(() => {
  loadPromotionList()
  loadDishes()
})
</script>

<style scoped>
.promotion-page {
  height: 100%;
}

.promotion-name {
  display: flex;
  align-items: center;
  gap: 8px;
}

.promotion-content {
  font-size: 14px;
  color: #FF6B6B;
  font-weight: 500;
}

.time-range {
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
}

.time-range .separator {
  color: #999;
  margin: 0 8px;
}

.time-countdown {
  font-size: 12px;
  color: #999;
}

.table-actions {
  display: flex;
  gap: 8px;
}

.full-reduction-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dialog-footer {
  text-align: right;
}

.promotion-detail {
  padding: 10px 0;
}
</style>
