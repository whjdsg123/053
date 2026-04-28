<template>
  <div class="dish-page">
    <div class="page-container">
      <div class="page-header">
        <h3 class="page-title">菜品管理</h3>
        <el-button type="primary" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          新增菜品
        </div>
      </div>

      <div class="search-bar">
        <el-form :inline="true" :model="searchForm">
          <el-form-item label="分类">
            <el-select v-model="searchForm.categoryId" placeholder="全部分类" clearable @change="handleSearch">
              <el-option
                v-for="cat in categories"
                :key="cat.id"
                :label="cat.name"
                :value="cat.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="searchForm.status" placeholder="全部状态" clearable @change="handleSearch">
              <el-option label="上架" value="available" />
              <el-option label="售罄" value="soldout" />
              <el-option label="下架" value="disabled" />
            </el-select>
          </el-form-item>
        </el-form>
      </div>

      <el-table
        :data="dishList"
        v-loading="loading"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="image" label="图片" width="100">
          <template #default="{ row }">
            <el-image
              :src="row.image"
              :preview-src-list="[row.image]"
              fit="cover"
              class="dish-image"
            />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="菜品名称" min-width="150" />
        <el-table-column prop="categoryName" label="分类" width="100">
          <template #default="{ row }">
            <el-tag size="small">{{ row.category?.name || '-' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="price" label="价格" width="120">
          <template #default="{ row }">
            <div class="price-info">
              <span class="current-price">¥{{ row.discountPrice || row.price }}</span>
              <span class="original-price" v-if="row.discountPrice">¥{{ row.price }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="spiciness" label="辣度" width="100">
          <template #default="{ row }">
            <span v-if="row.spiciness > 0" class="spiciness">
              {{ '🌶️'.repeat(row.spiciness) }}
            </span>
            <span v-else class="text-gray">不辣</span>
          </template>
        </el-table-column>
        <el-table-column prop="sales" label="销量" width="80" sortable>
          <template #default="{ row }">
            <span>{{ row.sales }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="stock" label="库存" width="80">
          <template #default="{ row }">
            <span v-if="row.stock === -1">不限</span>
            <span v-else-if="row.stock === 0" class="text-danger">售罄</span>
            <span v-else>{{ row.stock }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <div class="table-actions">
              <el-button type="primary" link size="small" @click="handleEdit(row)">
                编辑
              </el-button>
              <el-button
                v-if="row.status === 'available'"
                type="warning"
                link
                size="small"
                @click="handleToggleStatus(row, 'disabled')"
              >
                下架
              </el-button>
              <el-button
                v-else-if="row.status === 'disabled'"
                type="success"
                link
                size="small"
                @click="handleToggleStatus(row, 'available')"
              >
                上架
              </el-button>
              <el-button
                v-if="row.status === 'available'"
                type="info"
                link
                size="small"
                @click="handleToggleStatus(row, 'soldout')"
              >
                售罄
              </el-button>
              <el-button
                v-else-if="row.status === 'soldout'"
                type="success"
                link
                size="small"
                @click="handleToggleStatus(row, 'available')"
              >
                恢复
              </el-button>
              <el-button type="danger" link size="small" @click="handleDelete(row)">
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handlePageChange"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑菜品' : '新增菜品'"
      width="700px"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form
        ref="dishFormRef"
        :model="dishForm"
        :rules="dishRules"
        label-width="100px"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="菜品名称" prop="name">
              <el-input v-model="dishForm.name" placeholder="请输入菜品名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="分类" prop="categoryId">
              <el-select v-model="dishForm.categoryId" placeholder="请选择分类" style="width: 100%">
                <el-option
                  v-for="cat in categories"
                  :key="cat.id"
                  :label="cat.name"
                  :value="cat.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="原价" prop="price">
              <el-input-number v-model="dishForm.price" :min="0" :precision="2" controls-position="right" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="折扣价">
              <el-input-number v-model="dishForm.discountPrice" :min="0" :precision="2" controls-position="right" placeholder="可选" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="库存">
              <el-input-number v-model="dishForm.stock" :min="-1" controls-position="right" placeholder="-1表示不限" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="辣度">
              <el-radio-group v-model="dishForm.spiciness">
                <el-radio :value="0">不辣</el-radio>
                <el-radio :value="1">微辣</el-radio>
                <el-radio :value="2">中辣</el-radio>
                <el-radio :value="3">特辣</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="单位">
              <el-input v-model="dishForm.unit" placeholder="如：份、盘、碗" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="制作时间">
              <el-input-number v-model="dishForm.averageCookTime" :min="1" controls-position="right" placeholder="分钟" />
              <span class="unit-text">分钟</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="图片">
          <el-upload
            class="avatar-uploader"
            :action="uploadUrl"
            :show-file-list="false"
            :on-success="handleUploadSuccess"
            :before-upload="beforeUpload"
          >
            <img v-if="dishForm.image" :src="dishForm.image" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
          <div class="upload-tip">支持 JPG、PNG 格式，建议尺寸 800*800</div>
        </el-form-item>

        <el-form-item label="描述">
          <el-input
            v-model="dishForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入菜品描述"
          />
        </el-form-item>

        <el-form-item label="标签">
          <el-checkbox-group v-model="tags">
            <el-checkbox label="isHot">热门</el-checkbox>
            <el-checkbox label="isRecommended">推荐</el-checkbox>
            <el-checkbox label="isNew">新品</el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="状态">
          <el-radio-group v-model="dishForm.status">
            <el-radio value="available">上架</el-radio>
            <el-radio value="disabled">下架</el-radio>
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
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getDishList, getDish, createDish, updateDish, deleteDish, updateDishStatus } from '@/api/dish'
import { getCategoryList } from '@/api/category'

const loading = ref(false)
const submitting = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const dishFormRef = ref(null)

const searchForm = reactive({
  keyword: '',
  categoryId: null,
  status: null
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const dishList = ref([])
const categories = ref([])
const tags = ref([])

const uploadUrl = computed(() => '/api/upload')

const dishForm = reactive({
  id: null,
  name: '',
  categoryId: null,
  price: 0,
  discountPrice: null,
  stock: -1,
  spiciness: 0,
  unit: '份',
  averageCookTime: 10,
  image: '',
  description: '',
  isHot: false,
  isRecommended: false,
  isNew: false,
  status: 'available',
  sort: 0
})

const dishRules = {
  name: [{ required: true, message: '请输入菜品名称', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择分类', trigger: 'change' }],
  price: [{ required: true, message: '请输入原价', trigger: 'blur' }]
}

const getStatusType = (status) => {
  const types = {
    available: 'success',
    soldout: 'warning',
    disabled: 'info'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    available: '上架',
    soldout: '售罄',
    disabled: '下架'
  }
  return texts[status] || status
}

const loadDishList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      ...searchForm
    }

    const res = await getDishList(params)
    if (res.success) {
      dishList.value = res.data.list || []
      pagination.total = res.data.pagination?.total || 0
    }
  } catch (error) {
    console.error('Load dish list error:', error)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

const loadCategories = async () => {
  try {
    const res = await getCategoryList({ status: 1 })
    if (res.success) {
      categories.value = res.data.list || res.data || []
    }
  } catch (error) {
    console.error('Load categories error:', error)
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadDishList()
}

const handlePageChange = () => {
  loadDishList()
}

const handleAdd = () => {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

const handleEdit = async (row) => {
  isEdit.value = true
  try {
    const res = await getDish(row.id)
    if (res.success) {
      const data = res.data
      Object.assign(dishForm, {
        id: data.id,
        name: data.name,
        categoryId: data.categoryId,
        price: data.price,
        discountPrice: data.discountPrice,
        stock: data.stock,
        spiciness: data.spiciness,
        unit: data.unit,
        averageCookTime: data.averageCookTime,
        image: data.image,
        description: data.description,
        isHot: data.isHot,
        isRecommended: data.isRecommended,
        isNew: data.isNew,
        status: data.status,
        sort: data.sort
      })
      
      tags.value = []
      if (data.isHot) tags.value.push('isHot')
      if (data.isRecommended) tags.value.push('isRecommended')
      if (data.isNew) tags.value.push('isNew')

      dialogVisible.value = true
    }
  } catch (error) {
    console.error('Load dish error:', error)
    ElMessage.error('加载失败')
  }
}

const handleToggleStatus = async (row, status) => {
  try {
    await ElMessageBox.confirm(`确定要将该菜品${getStatusText(status)}吗？`, '提示', {
      type: 'warning'
    })

    const res = await updateDishStatus(row.id, status)
    if (res.success) {
      ElMessage.success('操作成功')
      loadDishList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Toggle status error:', error)
    }
  }
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该菜品吗？', '提示', {
      type: 'warning'
    })

    const res = await deleteDish(row.id)
    if (res.success) {
      ElMessage.success('删除成功')
      loadDishList()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Delete dish error:', error)
    }
  }
}

const handleSubmit = async () => {
  const valid = await dishFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    dishForm.isHot = tags.value.includes('isHot')
    dishForm.isRecommended = tags.value.includes('isRecommended')
    dishForm.isNew = tags.value.includes('isNew')

    let res
    if (isEdit.value) {
      res = await updateDish(dishForm.id, dishForm)
    } else {
      res = await createDish(dishForm)
    }

    if (res.success) {
      ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
      dialogVisible.value = false
      loadDishList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('Submit dish error:', error)
    ElMessage.error('操作失败')
  } finally {
    submitting.value = false
  }
}

const handleUploadSuccess = (response) => {
  if (response.success) {
    dishForm.image = response.data.url
  } else {
    ElMessage.error('上传失败')
  }
}

const beforeUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  const isLt2M = file.size / 1024 / 1024 < 2

  if (!isImage) {
    ElMessage.error('只能上传图片文件!')
    return false
  }
  if (!isLt2M) {
    ElMessage.error('图片大小不能超过 2MB!')
    return false
  }
  return true
}

const resetForm = () => {
  Object.assign(dishForm, {
    id: null,
    name: '',
    categoryId: null,
    price: 0,
    discountPrice: null,
    stock: -1,
    spiciness: 0,
    unit: '份',
    averageCookTime: 10,
    image: '',
    description: '',
    isHot: false,
    isRecommended: false,
    isNew: false,
    status: 'available',
    sort: 0
  })
  tags.value = []
  dishFormRef.value?.resetFields()
}

onMounted(() => {
  loadCategories()
  loadDishList()
})
</script>

<style scoped>
.dish-page {
  height: 100%;
}

.search-bar {
  margin-bottom: 20px;
}

.dish-image {
  width: 60px;
  height: 60px;
  border-radius: 4px;
}

.price-info {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.current-price {
  font-size: 16px;
  font-weight: 600;
  color: #FF6B6B;
}

.original-price {
  font-size: 12px;
  color: #999;
  text-decoration: line-through;
}

.spiciness {
  font-size: 14px;
}

.text-gray {
  color: #BFBFBF;
}

.text-danger {
  color: #FF4D4F;
}

.table-actions {
  display: flex;
  gap: 8px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.avatar-uploader {
  width: 120px;
  height: 120px;
}

.avatar {
  width: 120px;
  height: 120px;
  border-radius: 8px;
  object-fit: cover;
}

.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 120px;
  height: 120px;
  line-height: 120px;
  text-align: center;
  border: 1px dashed #d9d9d9;
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.3s;
}

.avatar-uploader-icon:hover {
  border-color: #FF6B6B;
}

.upload-tip {
  font-size: 12px;
  color: #999;
  margin-top: 8px;
}

.unit-text {
  margin-left: 8px;
  color: #666;
}

.dialog-footer {
  text-align: right;
}
</style>
