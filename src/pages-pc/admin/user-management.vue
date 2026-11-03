<template>
  <view class="page-container admin-page">
    <DynamicBackground :theme="currentTheme" />
    <PcNav current="admin" />
    
    <view class="admin-content">
      <!-- 头部 -->
      <view class="admin-header">
        <view class="admin-header-left">
          <text class="admin-title">👥 用户管理</text>
          <text class="admin-subtitle">共 {{ totalUsers }} 位用户</text>
        </view>
        <view class="admin-header-right">
          <view class="admin-btn primary" @click="openAddModal">
            <text>＋ 新增用户</text>
          </view>
        </view>
      </view>

      <!-- 搜索筛选栏 -->
      <view class="filter-bar">
        <view class="filter-row">
          <view class="search-box">
            <text class="search-icon">🔍</text>
            <input 
              class="search-input" 
              v-model="searchKeyword" 
              placeholder="搜索昵称/手机号/邮箱..."
              @input="onSearchInput"
              @confirm="onSearch"
            />
            <text v-if="searchKeyword" class="search-clear" @click="clearSearch">✕</text>
          </view>
          <view class="filter-selects">
            <view class="dropdown-wrapper dropdown-status-wrapper">
              <view class="filter-select" :class="{ active: statusFilter !== 'all' }" @click="toggleStatusDropdown">
                <text>{{ statusFilterLabel }}</text>
                <text class="select-arrow">▾</text>
              </view>
            </view>
            <view class="dropdown-wrapper dropdown-role-wrapper">
              <view class="filter-select" :class="{ active: roleFilter !== 'all' }" @click="toggleRoleDropdown">
                <text>{{ roleFilterLabel }}</text>
                <text class="select-arrow">▾</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 批量操作栏 -->
      <view class="batch-bar" v-if="selectedIds.length > 0">
        <text class="batch-count">已选 {{ selectedIds.length }} 项</text>
        <view class="batch-actions">
          <view class="batch-btn" @click="batchDisable">
            <text>🚫 批量禁用</text>
          </view>
          <view class="batch-btn" @click="batchEnable">
            <text>✅ 批量启用</text>
          </view>
          <view class="batch-btn" @click="exportUsers">
            <text>📥 导出数据</text>
          </view>
        </view>
      </view>

      <!-- 用户列表 -->
      <view class="user-table-wrap" v-if="pagedUsers.length > 0">
        <view class="user-table">
          <!-- 表头 -->
          <view class="table-header">
            <view class="th th-check">
              <view class="checkbox-cell" @click="toggleSelectAll">
                <text v-if="isAllSelected">☑</text>
                <text v-else>☐</text>
              </view>
            </view>
            <view class="th th-user">用户</view>
            <view class="th th-role">角色</view>
            <view class="th th-status">状态</view>
            <view class="th th-letters">信笺</view>
            <view class="th th-login">最后登录</view>
            <view class="th th-actions">操作</view>
          </view>
          <!-- 数据行 -->
          <view class="table-body">
            <view 
              v-for="user in pagedUsers" 
              :key="user._id"
              class="table-row"
              :class="{ 'row-selected': selectedIds.includes(user._id) }"
            >
              <view class="td td-check">
                <view class="checkbox-cell" @click="toggleSelect(user._id)">
                  <text v-if="selectedIds.includes(user._id)">☑</text>
                  <text v-else>☐</text>
                </view>
              </view>
              <view class="td td-user" @click="openDetail(user)">
                <view class="user-info-cell">
                  <view class="user-avatar-sm">{{ user.avatarUrl || '👤' }}</view>
                  <view class="user-text">
                    <text class="user-nick">{{ user.nickName }}</text>
                    <text class="user-contact">{{ user.phone || user.email || '-' }}</text>
                  </view>
                </view>
              </view>
              <view class="td td-role">
                <text class="role-tag" :class="'role-' + user.role">{{ getRoleLabel(user.role) }}</text>
              </view>
              <view class="td td-status">
                <text class="status-tag" :class="user.status">{{ user.status === 'active' ? '正常' : '已禁用' }}</text>
              </view>
              <view class="td td-letters">
                <text>{{ user.lettersCount || 0 }}</text>
              </view>
              <view class="td td-login">
                <text>{{ formatDate(user.lastLoginAt) }}</text>
              </view>
              <view class="td td-actions">
                <text class="action-link" @click="openEditModal(user)">编辑</text>
                <text class="action-link" @click="openDetail(user)">详情</text>
                <text 
                  class="action-link" 
                  :class="user.status === 'active' ? 'danger' : 'success'"
                  @click="toggleUserStatus(user)"
                >{{ user.status === 'active' ? '禁用' : '启用' }}</text>
                <text class="action-link danger" @click="confirmDeleteUser(user)">删除</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="empty-state" v-else>
        <text class="empty-icon">📭</text>
        <text class="empty-text">没有找到匹配的用户</text>
      </view>

      <!-- 分页 -->
      <view class="pagination" v-if="totalPages > 1">
        <view class="page-btn" :class="{ disabled: currentPage <= 1 }" @click="goPage(currentPage - 1)">
          <text>‹ 上一页</text>
        </view>
        <view class="page-info">
          <text>{{ currentPage }} / {{ totalPages }}</text>
        </view>
        <view class="page-btn" :class="{ disabled: currentPage >= totalPages }" @click="goPage(currentPage + 1)">
          <text>下一页 ›</text>
        </view>
        <view class="page-size-select">
          <text>每页</text>
          <picker mode="selector" :range="pageSizeOptions" :value="pageSizeIndex" @change="onPageSizeChange">
            <view class="page-size-value">
              <text>{{ pageSize }}</text>
              <text class="select-arrow">▾</text>
            </view>
          </picker>
          <text>条</text>
        </view>
      </view>
    </view>

    <!-- 用户详情弹窗 -->
    <view class="modal-mask" v-if="showDetailModal" @click="showDetailModal = false">
      <view class="modal-panel detail-panel" @click.stop>
        <view class="modal-header">
          <text class="modal-title">用户详情</text>
          <text class="modal-close" @click="showDetailModal = false">✕</text>
        </view>
        <view class="modal-body" v-if="detailUser">
          <view class="detail-avatar-row">
            <view class="detail-avatar">{{ detailUser.avatarUrl || '👤' }}</view>
            <view class="detail-name-row">
              <text class="detail-name">{{ detailUser.nickName }}</text>
              <text class="role-tag" :class="'role-' + detailUser.role">{{ getRoleLabel(detailUser.role) }}</text>
            </view>
          </view>
          <view class="detail-grid">
            <view class="detail-item">
              <text class="detail-label">用户ID</text>
              <text class="detail-value">{{ detailUser._id }}</text>
            </view>
            <view class="detail-item">
              <text class="detail-label">手机号</text>
              <text class="detail-value">{{ detailUser.phone || '-' }}</text>
            </view>
            <view class="detail-item">
            <text class="detail-label">邮箱</text>
            <text class="detail-value">{{ detailUser.email || '-' }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">密码</text>
            <view class="password-detail">
              <text class="detail-value">{{ detailPasswordText }}</text>
              <text class="password-toggle" @click="toggleDetailPassword">{{ showDetailPassword ? '🙈' : '👁️' }}</text>
            </view>
          </view>
          <view class="detail-item">
            <text class="detail-label">角色</text>
              <text class="detail-value">{{ getRoleLabel(detailUser.role) }}</text>
            </view>
            <view class="detail-item">
              <text class="detail-label">状态</text>
              <text class="detail-value" :class="{ 'text-danger': detailUser.status === 'disabled' }">{{ detailUser.status === 'active' ? '正常' : '已禁用' }}</text>
            </view>
            <view class="detail-item">
              <text class="detail-label">信笺数量</text>
              <text class="detail-value">{{ detailUser.lettersCount || 0 }}</text>
            </view>
            <view class="detail-item">
              <text class="detail-label">草稿数量</text>
              <text class="detail-value">{{ detailUser.draftsCount || 0 }}</text>
            </view>
            <view class="detail-item">
              <text class="detail-label">注册时间</text>
              <text class="detail-value">{{ formatDate(detailUser.createdAt) }}</text>
            </view>
            <view class="detail-item">
              <text class="detail-label">最后登录</text>
              <text class="detail-value">{{ formatDate(detailUser.lastLoginAt) }}</text>
            </view>
          </view>
        </view>
        <view class="modal-footer">
          <view class="modal-btn default" @click="showDetailModal = false">关闭</view>
        </view>
      </view>
    </view>

    <!-- 新增/编辑用户弹窗 -->
    <view class="modal-mask" v-if="showFormModal" @click="closeFormModal">
      <view class="modal-panel form-panel" @click.stop>
        <view class="modal-header">
          <text class="modal-title">{{ isEditing ? '编辑用户' : '新增用户' }}</text>
          <text class="modal-close" @click="closeFormModal">✕</text>
        </view>
        <view class="modal-body">
          <view class="form-group">
            <text class="form-label">账号 <text class="required">*</text></text>
            <input 
              class="form-input" 
              v-model="formData.account" 
              :placeholder="isEditing ? '账号不可修改' : '请输入账号'" 
              :disabled="isEditing"
              maxlength="20" 
            />
          </view>
          <view class="form-group">
            <text class="form-label">昵称 <text class="required">*</text></text>
            <input class="form-input" v-model="formData.nickName" placeholder="请输入用户昵称" maxlength="20" />
          </view>
          <view class="form-group">
            <text class="form-label">手机号</text>
            <input class="form-input" v-model="formData.phone" placeholder="请输入手机号" type="number" maxlength="11" />
          </view>
          <view class="form-group">
            <text class="form-label">邮箱 <text class="required">*</text></text>
            <input class="form-input" v-model="formData.email" placeholder="请输入邮箱地址（写信/收信必需）" />
          </view>
          <view class="form-group">
            <text class="form-label">角色 <text class="required">*</text></text>
            <picker mode="selector" :range="formRoleLabels" :value="formRoleIndex" @change="onFormRoleChange">
              <view class="form-select">
                <text>{{ getRoleLabel(formData.role) }}</text>
                <text class="select-arrow">▾</text>
              </view>
            </picker>
          </view>
          <view class="form-group">
            <text class="form-label">头像</text>
            <view class="avatar-picker">
              <view 
                v-for="avatar in avatarOptions" 
                :key="avatar"
                class="avatar-option"
                :class="{ selected: formData.avatarUrl === avatar }"
                @click="formData.avatarUrl = avatar"
              >
                <text>{{ avatar }}</text>
              </view>
            </view>
          </view>
          <view class="form-group">
            <text class="form-label">密码 <text class="required" v-if="!isEditing">*</text></text>
            <view class="password-input-wrap">
              <input 
                class="form-input" 
                :value="editPwdDisplay"
                @input="onEditPwdInput"
                :type="editPwdInputType" 
                :placeholder="editPwdPlaceholder" 
                maxlength="32" 
              />
              <text class="password-toggle" @click="toggleEditPwd">{{ showPassword ? '🙈' : '👁️' }}</text>
            </view>
          </view>
          <view class="form-group" v-if="isEditing">
            <text class="form-label">账号状态</text>
            <view class="status-switch">
              <view 
                class="switch-option" 
                :class="{ active: formData.status === 'active' }"
                @click="formData.status = 'active'"
              >
                <text>✅ 启用</text>
              </view>
              <view 
                class="switch-option" 
                :class="{ active: formData.status === 'disabled' }"
                @click="formData.status = 'disabled'"
              >
                <text>🚫 禁用</text>
              </view>
            </view>
          </view>
          <view class="form-error" v-if="formError">
            <text>⚠ {{ formError }}</text>
          </view>
        </view>
        <view class="modal-footer">
          <view class="modal-btn default" @click="closeFormModal">取消</view>
          <view class="modal-btn primary" @click="submitForm">{{ isEditing ? '保存修改' : '确认添加' }}</view>
        </view>
      </view>
    </view>

    <!-- 删除确认弹窗 -->
    <view class="modal-mask" v-if="showDeleteModal" @click="showDeleteModal = false">
      <view class="modal-panel confirm-panel" @click.stop>
        <view class="confirm-icon">⚠️</view>
        <text class="confirm-title">确认删除</text>
        <text class="confirm-text">确定要删除用户「{{ deleteTarget?.nickName }}」吗？此操作不可恢复。</text>
        <view class="modal-footer">
          <view class="modal-btn default" @click="showDeleteModal = false">取消</view>
          <view class="modal-btn danger" @click="doDeleteUser">确认删除</view>
        </view>
      </view>
    </view>

    <!-- 下拉菜单 - 根层级 fixed 定位，避免被父容器 overflow 裁剪 -->
    <view
      v-show="showStatusDropdown"
      class="dropdown-menu dropdown-menu-fixed"
      :style="statusDropdownStyle"
    >
      <view
        v-for="(opt, idx) in statusOptions"
        :key="idx"
        class="dropdown-item"
        :class="{ active: (idx === 0 && statusFilter === 'all') || (idx === 1 && statusFilter === 'active') || (idx === 2 && statusFilter === 'disabled') }"
        @click="selectStatus(idx)"
      >
        <text>{{ opt }}</text>
      </view>
    </view>
    <view
      v-show="showRoleDropdown"
      class="dropdown-menu dropdown-menu-fixed"
      :style="roleDropdownStyle"
    >
      <view
        v-for="(opt, idx) in roleOptions"
        :key="idx"
        class="dropdown-item"
        :class="{ active: roleFilter === roleOptionValues[idx] }"
        @click="selectRole(idx)"
      >
        <text>{{ opt }}</text>
      </view>
    </view>

    <PcFooter />
  </view>
</template>

<script>
import { useUserStore } from '@/store/user.js'
import { 
  loadUsers, addUser, updateUser, deleteUser, 
  batchUpdateStatus, ROLE_OPTIONS, getRoleLabel 
} from '@/utils/storage.js'
import { callFunction } from '@/utils/cloud.js'
import DynamicBackground from '@/components/DynamicBackground.vue'
import PcNav from '@/components/PcNav.vue'
import PcFooter from '@/components/PcFooter.vue'

export default {
  name: 'UserManagement',
  components: { DynamicBackground, PcNav, PcFooter },
  data() {
    return {
      currentTheme: 'warm',
      currentPage: 1,
      pageSize: 10,
      pageSizeOptions: ['10', '20', '50'],
      searchKeyword: '',
      statusFilter: 'all',
      statusFilterLabel: '全部状态',
      roleFilter: 'all',
      roleFilterLabel: '全部角色',
      showStatusDropdown: false,
      showRoleDropdown: false,
      statusDropdownStyle: {},
      roleDropdownStyle: {},
      selectedIds: [],
      allUsers: [],
      
      // 详情弹窗
      showDetailModal: false,
      detailUser: null,
      showDetailPassword: false,
      detailPassword: '',
      detailPasswordLoaded: false,
      detailPasswordLegacy: false,
      
      // 表单弹窗
      showFormModal: false,
      isEditing: false,
      editingUserId: null,
      formData: {
        account: '',
        nickName: '',
        phone: '',
        email: '',
        role: 'user',
        avatarUrl: '👤',
        status: 'active',
        password: ''
      },
      showPassword: false,
      // 编辑弹窗-密码：固定掩码 *****；点眼睛查看统一密码；用户自己输入即视为改密
      editPwdRevealed: false,
      editPwdUserTyped: false,
      formError: '',
      
      // 删除确认
      showDeleteModal: false,
      deleteTarget: null,
      
      // 选项
      statusOptions: ['全部状态', '正常', '已禁用'],
      roleOptions: ['全部角色', '超级管理员', '管理员', '内容审核员', '普通用户'],
      roleOptionValues: ['all', 'super_admin', 'admin', 'moderator', 'user'],
      avatarOptions: ['👤', '👑', '🌟', '💝', '🚀']
    }
  },
  computed: {
    detailPasswordText() {
      if (!this.showDetailPassword) return '******'
      if (this.detailPasswordLegacy) return '（历史密码不可显示）'
      if (!this.detailPasswordLoaded) return '加载中…'
      return this.detailPassword || '-'
    },
    // 编辑弹窗密码 input 实际显示值：默认固定掩码 *****；点眼睛查看统一密码 123456；用户自己输入后显示其输入
    editPwdDisplay() {
      if (!this.isEditing) return this.formData.password
      if (this.editPwdUserTyped) return this.formData.password
      if (this.editPwdRevealed) return this.formData.password || '123456'
      return '******'
    },
    editPwdInputType() {
      if (!this.isEditing) return this.showPassword ? 'text' : 'password'
      // 用户自己输入新密码 → 眼睛控制明文/掩码
      if (this.editPwdUserTyped) return this.showPassword ? 'text' : 'password'
      // 点眼睛查看统一密码 → 眼睛控制明文/掩码
      if (this.editPwdRevealed) return this.showPassword ? 'text' : 'password'
      // 默认掩码占位
      return 'password'
    },
    editPwdPlaceholder() {
      if (!this.isEditing) return '请输入密码'
      return '不修改请留空；修改请直接输入新密码'
    },
    filteredUsers() {
      let list = [...this.allUsers]
      // 关键字搜索
      const kw = this.searchKeyword.trim().toLowerCase()
      if (kw) {
        list = list.filter(u => 
          u.nickName.toLowerCase().includes(kw) ||
          (u.phone && u.phone.includes(kw)) ||
          (u.email && u.email.toLowerCase().includes(kw))
        )
      }
      // 状态筛选
      if (this.statusFilter !== 'all') {
        list = list.filter(u => u.status === this.statusFilter)
      }
      // 角色筛选
      if (this.roleFilter !== 'all') {
        list = list.filter(u => u.role === this.roleFilter)
      }
      return list
    },
    totalUsers() { return this.allUsers.length },
    filteredCount() { return this.filteredUsers.length },
    totalPages() { return Math.max(1, Math.ceil(this.filteredCount / this.pageSize)) },
    pagedUsers() {
      const start = (this.currentPage - 1) * this.pageSize
      return this.filteredUsers.slice(start, start + this.pageSize)
    },
    isAllSelected() {
      return this.pagedUsers.length > 0 && this.pagedUsers.every(u => this.selectedIds.includes(u._id))
    },
    pageSizeIndex() { return this.pageSizeOptions.indexOf(String(this.pageSize)) },
    statusFilterIndex() { return this.statusOptions.indexOf(this.statusFilterLabel) },
    roleFilterIndex() {
      return this.roleOptionValues.indexOf(this.roleFilter)
    },
    formRoleLabels() { return ROLE_OPTIONS.map(o => o.label) },
    formRoleIndex() { return ROLE_OPTIONS.findIndex(o => o.value === this.formData.role) }
  },
  async onShow() { await this.checkPermission() },
  mounted() {
    this.loadTheme()
    uni.$on('global-theme-changed', this.onThemeChanged)
    document.addEventListener('click', this.closeDropdowns)
    // 隐藏全局滚动条
    this._hideScrollbar()
  },
  beforeUnmount() {
    uni.$off('global-theme-changed', this.onThemeChanged)
    document.removeEventListener('click', this.closeDropdowns)
    this._showScrollbar()
  },
  methods: {
    getRoleLabel,
    _hideScrollbar() {
      this._scrollStyle = document.createElement('style')
      this._scrollStyle.textContent = 'html,body{scrollbar-width:none;-ms-overflow-style:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none!important}'
      document.head.appendChild(this._scrollStyle)
    },
    _showScrollbar() {
      if (this._scrollStyle) {
        this._scrollStyle.remove()
        this._scrollStyle = null
      }
    },
    loadTheme() {
      try {
        const saved = uni.getStorageSync('time_capsule_theme')
        if (saved) this.currentTheme = saved
      } catch (e) {}
    },
    onThemeChanged(theme) { this.currentTheme = theme },
    
    async checkPermission() {
      const userStore = useUserStore()
      try {
        // 走服务端真实身份校验：localStorage 里的 isAdmin 不可信，
        // 匿名 session / 过期登录都会被 requireAdmin 拒（返回 401）。
        const profile = await userStore.fetchProfile()
        const role = profile && profile.role
        if (role !== 'super_admin' && role !== 'admin') {
          const err = new Error('not admin')
          err.code = 403
          throw err
        }
        await this.loadData()
      } catch (e) {
        console.warn('[admin] 权限校验失败，跳转登录：', e && e.message)
        // 401 = 未登录（可能没绑 tcbUuid 或登录态失效）→ 提示「请先登录」；
        // 403 = 已登录但非管理员 → 提示「不是管理员」，并清掉本地的管理员缓存，
        // 避免后续顶栏继续显示皇冠/「用户管理」入口造成误解。
        const code = e && e.code
        const isNotAdmin = code === 403
        const isNoLogin = code === 401
        if (isNotAdmin) {
          try { uni.removeStorageSync('time_capsule_user') } catch (_) {}
          userStore.logout()
        } else if (isNoLogin) {
          try { uni.removeStorageSync('time_capsule_user') } catch (_) {}
        }
        uni.showModal({
          title: isNotAdmin ? '无权限' : '请先登录',
          content: isNotAdmin
            ? '当前账号不是管理员，无法访问「用户管理」。请用管理员账号登录后再访问。'
            : '请使用管理员账号登录后访问。',
          showCancel: false,
          success: () => {
            uni.redirectTo({ url: '/pages-pc/mine/mine?action=login' })
          }
        })
      }
    },
    
    async loadData() {
      this.allUsers = await loadUsers()
      this.selectedIds = []
      if (this.currentPage > this.totalPages) {
        this.currentPage = this.totalPages
      }
    },
    
    // 搜索
    onSearchInput() {},
    onSearch() { this.currentPage = 1 },
    clearSearch() {
      this.searchKeyword = ''
      this.currentPage = 1
    },
    
    // 筛选下拉
    toggleStatusDropdown() {
      this.showRoleDropdown = false
      const wasOpen = this.showStatusDropdown
      this.showStatusDropdown = !wasOpen
      if (!wasOpen) {
        this.$nextTick(() => {
          this.calcDropdownPos('status')
        })
      }
    },
    selectStatus(idx) {
      if (idx === 0) {
        this.statusFilter = 'all'
        this.statusFilterLabel = '全部状态'
      } else if (idx === 1) {
        this.statusFilter = 'active'
        this.statusFilterLabel = '正常'
      } else {
        this.statusFilter = 'disabled'
        this.statusFilterLabel = '已禁用'
      }
      this.currentPage = 1
      this.selectedIds = []
      this.showStatusDropdown = false
    },
    toggleRoleDropdown() {
      this.showStatusDropdown = false
      const wasOpen = this.showRoleDropdown
      this.showRoleDropdown = !wasOpen
      if (!wasOpen) {
        this.$nextTick(() => {
          this.calcDropdownPos('role')
        })
      }
    },
    calcDropdownPos(type) {
      const cls = type === 'status' ? '.dropdown-status-wrapper' : '.dropdown-role-wrapper'
      const el = document.querySelector(cls)
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (!rect || rect.width === 0) return
      const style = {
        position: 'fixed',
        top: (rect.bottom + 6) + 'px',
        left: rect.left + 'px',
        zIndex: 9999
      }
      if (type === 'status') {
        this.statusDropdownStyle = style
      } else {
        this.roleDropdownStyle = style
      }
    },
    selectRole(idx) {
      this.roleFilter = this.roleOptionValues[idx]
      this.roleFilterLabel = this.roleOptions[idx]
      this.currentPage = 1
      this.selectedIds = []
      this.showRoleDropdown = false
    },
    closeDropdowns(e) {
      if (!e.target.closest('.dropdown-wrapper') && !e.target.closest('.dropdown-menu-fixed')) {
        this.showStatusDropdown = false
        this.showRoleDropdown = false
      }
    },

    // 分页
    goPage(page) {
      if (page < 1 || page > this.totalPages) return
      this.currentPage = page
      this.selectedIds = []
    },
    onPageSizeChange(e) {
      this.pageSize = Number(this.pageSizeOptions[e.detail.value])
      this.currentPage = 1
    },
    
    // 选择
    toggleSelect(id) {
      const idx = this.selectedIds.indexOf(id)
      if (idx > -1) {
        this.selectedIds.splice(idx, 1)
      } else {
        this.selectedIds.push(id)
      }
    },
    toggleSelectAll() {
      if (this.isAllSelected) {
        this.selectedIds = []
      } else {
        this.selectedIds = this.pagedUsers.map(u => u._id)
      }
    },
    
    // 批量操作
    async batchDisable() {
      if (this.selectedIds.length === 0) return
      uni.showModal({
        title: '批量禁用',
        content: `确定要禁用选中的 ${this.selectedIds.length} 位用户吗？`,
        success: async (res) => {
          if (res.confirm) {
            const count = await batchUpdateStatus(this.selectedIds, 'disabled')
            uni.showToast({ title: `已禁用 ${count} 位用户`, icon: 'success' })
            await this.loadData()
          }
        }
      })
    },
    async batchEnable() {
      if (this.selectedIds.length === 0) return
      uni.showModal({
        title: '批量启用',
        content: `确定要启用选中的 ${this.selectedIds.length} 位用户吗？`,
        success: async (res) => {
          if (res.confirm) {
            const count = await batchUpdateStatus(this.selectedIds, 'active')
            uni.showToast({ title: `已启用 ${count} 位用户`, icon: 'success' })
            await this.loadData()
          }
        }
      })
    },
    exportUsers() {
      if (this.selectedIds.length === 0) {
        uni.showToast({ title: '请先选择用户', icon: 'none' })
        return
      }
      const selectedUsers = this.allUsers.filter(u => this.selectedIds.includes(u._id))
      const csvContent = [
        ['用户ID', '昵称', '手机号', '邮箱', '角色', '状态', '信笺数', '草稿数', '注册时间', '最后登录'].join(','),
        ...selectedUsers.map(u => [
          u._id, `"${u.nickName}"`, u.phone || '', u.email || '',
          this.getRoleLabel(u.role), u.status === 'active' ? '正常' : '已禁用',
          u.lettersCount || 0, u.draftsCount || 0, this.formatDate(u.createdAt), this.formatDate(u.lastLoginAt)
        ].join(','))
      ].join('\n')
      
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `用户数据导出_${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      uni.showToast({ title: '导出成功', icon: 'success' })
    },
    
    // 详情
    openDetail(user) {
      this.detailUser = user
      this.showDetailModal = true
      this.showDetailPassword = false
      this.detailPassword = ''
      this.detailPasswordLoaded = false
      this.detailPasswordLegacy = false
    },
    // 眼睛切换：首次展开时按需向服务端取解密后的真实密码（历史用户无密文则标记 legacy）
    async toggleDetailPassword() {
      this.showDetailPassword = !this.showDetailPassword
      if (this.showDetailPassword && !this.detailPasswordLoaded && !this.detailPasswordLegacy && this.detailUser) {
        try {
          const res = await callFunction('adminGetUserPassword', { userId: this.detailUser._id })
          if (res && res.legacy) {
            this.detailPasswordLegacy = true
          } else {
            this.detailPassword = (res && res.password) || ''
            this.detailPasswordLoaded = true
          }
        } catch (e) {
          console.warn('[admin] 获取密码失败：', e && e.message)
          this.detailPasswordLegacy = true
        }
      }
    },
    
    // 表单
    openAddModal() {
      this.isEditing = false
      this.editingUserId = null
      this.formData = {
        account: '',
        nickName: '',
        phone: '',
        email: '',
        role: 'user',
        avatarUrl: '👤',
        status: 'active',
        password: ''
      }
      this._resetEditPwdState()
      this.formError = ''
      this.showFormModal = true
    },
    openEditModal(user) {
      this.isEditing = true
      this.editingUserId = user._id
      this.formData = {
        account: user.account || '',
        nickName: user.nickName || '',
        phone: user.phone || '',
        email: user.email || '',
        role: user.role || 'user',
        avatarUrl: user.avatarUrl || '👤',
        status: user.status || 'active',
        // 安全：绝不把存储的密码/哈希回填进表单；留空即"不修改"
        password: ''
      }
      this._resetEditPwdState()
      this.formError = ''
      this.showFormModal = true
    },
    _resetEditPwdState() {
      this.editPwdRevealed = false
      this.editPwdUserTyped = false
      this.showPassword = false
    },
    // 眼睛切换：编辑态点眼睛查看统一密码 123456（明文/掩码切换）；不向服务端取真实密码
    // （所有用户密码已统一为 123456；用户自己直接输入才视为改密）
    toggleEditPwd() {
      if (!this.isEditing) {
        this.showPassword = !this.showPassword
        return
      }
      // 用户已手动输入新密码：眼睛仅切明文/掩码
      if (this.editPwdUserTyped) {
        this.showPassword = !this.showPassword
        return
      }
      // 点眼睛查看统一密码
      this.editPwdRevealed = true
      this.showPassword = !this.showPassword
      // 首次展开展示统一密码；再点收起时清掉填充，回到掩码
      if (this.showPassword) {
        this.formData.password = '123456'
      } else {
        this.formData.password = ''
        this.editPwdRevealed = false
      }
    },
    // 用户在密码框输入（视为改密意图）
    onEditPwdInput(e) {
      this.editPwdUserTyped = true
      this.editPwdRevealed = false
      this.formData.password = e && e.detail ? e.detail.value : (e && e.target ? e.target.value : '')
    },
    closeFormModal() {
      this.showFormModal = false
      this.formError = ''
    },
    onFormRoleChange(e) {
      this.formData.role = ROLE_OPTIONS[e.detail.value]?.value || 'user'
    },
    
    validateForm() {
      if (!this.formData.account.trim()) {
        this.formError = '请输入账号'
        return false
      }
      if (!this.formData.nickName.trim()) {
        this.formError = '请输入用户昵称'
        return false
      }
      if (!this.isEditing && !this.formData.password.trim()) {
        this.formError = '请输入密码'
        return false
      }
      if (this.formData.phone && !/^1\d{10}$/.test(this.formData.phone)) {
        this.formError = '手机号格式不正确'
        return false
      }
      // 邮箱是首发信笺的重要凭证：必填
      if (!this.formData.email || !this.formData.email.trim()) {
        this.formError = '请输入邮箱（写信/收信必需）'
        return false
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.formData.email.trim())) {
        this.formError = '邮箱格式不正确'
        return false
      }
      return true
    },
    
    async submitForm() {
      this.formError = ''
      if (!this.validateForm()) return
      
      try {
        if (this.isEditing) {
          // 仅在用户实际编辑过密码时才附带 password；否则后端保持原密码不变
          // （避免把掩码字符串 '******' 或未修改的解密密文白送回服务端）
          const submitData = { ...this.formData }
          if (!this.editPwdUserTyped || !String(submitData.password || '').trim()) {
            delete submitData.password
          }
          const result = await updateUser(this.editingUserId, submitData)
          if (result) {
            this.showFormModal = false
            uni.showToast({ title: '修改成功', icon: 'success' })
            await this.loadData()
          } else {
            this.formError = '用户不存在'
          }
        } else {
          await addUser(this.formData)
          this.showFormModal = false
          uni.showToast({ title: '添加成功', icon: 'success' })
          await this.loadData()
        }
      } catch (e) {
        console.error('submitForm error:', e)
        this.formError = (e && e.message) || '操作失败，请重试'
      }
    },
    
    // 状态切换
    toggleUserStatus(user) {
      const newStatus = user.status === 'active' ? 'disabled' : 'active'
      const actionText = newStatus === 'active' ? '启用' : '禁用'
      
      if (newStatus === 'disabled' && user.role === 'super_admin') {
        uni.showToast({ title: '不能禁用超级管理员', icon: 'none' })
        return
      }
      
      uni.showModal({
        title: `确认${actionText}`,
        content: `确定要${actionText}用户「${user.nickName}」吗？`,
        success: async (res) => {
          if (res.confirm) {
            await updateUser(user._id, { status: newStatus })
            uni.showToast({ title: `已${actionText}`, icon: 'success' })
            await this.loadData()
          }
        }
      })
    },
    
    // 删除
    confirmDeleteUser(user) {
      if (user.role === 'super_admin') {
        uni.showToast({ title: '不能删除超级管理员', icon: 'none' })
        return
      }
      this.deleteTarget = user
      this.showDeleteModal = true
    },
    async doDeleteUser() {
      if (!this.deleteTarget) return
      try {
        await deleteUser(this.deleteTarget._id)
        this.showDeleteModal = false
        this.deleteTarget = null
        uni.showToast({ title: '删除成功', icon: 'success' })
        await this.loadData()
      } catch (e) {
        console.error('doDeleteUser error:', e)
        uni.showToast({ title: '删除失败', icon: 'none' })
      }
    },
    
    // 工具方法
    formatDate(dateStr) {
      if (!dateStr) return '-'
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return '-'
      const pad = n => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    }
  }
}
</script>

<style scoped>
/* ========== 页面布局 ========== */
.admin-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding-bottom: 0;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.admin-page::-webkit-scrollbar {
  display: none;
}

.admin-content {
  flex: 1 0 auto;
  max-width: 1200px;
  margin: 0 auto;
  padding: 32px 24px 0;
  box-sizing: border-box;
  width: 100%;
  position: relative;
  z-index: 1;
}

/* ========== 头部 ========== */
.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 12px;
}

.admin-header-left {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.admin-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #2D1B0E;
}

.admin-subtitle {
  font-size: 0.9rem;
  color: #8B7355;
}

.admin-header-right {
  display: flex;
  gap: 10px;
}

.admin-btn {
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  display: flex;
  align-items: center;
  gap: 4px;
}

.admin-btn.primary {
  background: linear-gradient(135deg, #D4763C, #C4564A);
  color: #fff;
  box-shadow: 0 2px 8px rgba(212, 118, 60, 0.3);
}

.admin-btn.primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(212, 118, 60, 0.45);
}

/* ========== 筛选栏 ========== */
.filter-bar {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 16px;
  border: 1px solid rgba(232, 213, 191, 0.5);
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.search-box {
  flex: 1;
  min-width: 220px;
  display: flex;
  align-items: center;
  background: #F8F0E6;
  border-radius: 8px;
  padding: 0 12px;
  border: 1px solid rgba(232, 213, 191, 0.6);
  transition: border-color 0.15s;
}

.search-box:focus-within {
  border-color: #D4763C;
}

.search-icon {
  font-size: 0.9rem;
  margin-right: 8px;
}

.search-input {
  flex: 1;
  height: 36px;
  font-size: 0.85rem;
  background: transparent;
  border: none;
  outline: none;
  color: #2D1B0E;
}

.search-input::placeholder {
  color: #B8A590;
}

.search-clear {
  cursor: pointer;
  color: #8B7355;
  font-size: 0.85rem;
  padding: 4px;
}

.filter-selects {
  display: flex;
  gap: 10px;
}

.filter-select {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  background: #F8F0E6;
  border-radius: 8px;
  font-size: 0.85rem;
  color: #8B7355;
  cursor: pointer;
  border: 1px solid rgba(232, 213, 191, 0.4);
  transition: all 0.15s;
}

.filter-select.active {
  color: #D4763C;
  border-color: #D4763C;
  background: rgba(212, 118, 60, 0.06);
}

.select-arrow {
  font-size: 0.7rem;
  opacity: 0.6;
}

.dropdown-wrapper {
  position: relative;
}

.dropdown-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  width: max-content;
  min-width: 100%;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  padding: 4px 0;
  z-index: 100;
  overflow: visible;
  scrollbar-width: none;
}

.dropdown-menu-fixed {
  position: fixed;
  width: max-content;
  min-width: 120px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  padding: 4px 0;
  z-index: 9999;
  overflow: visible;
  scrollbar-width: none;
}

.dropdown-menu::-webkit-scrollbar,
.dropdown-menu-fixed::-webkit-scrollbar {
  display: none;
}

.dropdown-item {
  padding: 8px 16px;
  font-size: 0.85rem;
  color: #8B7355;
  cursor: pointer;
  transition: background 0.15s;
  white-space: nowrap;
}

.dropdown-item:hover,
.dropdown-item.active {
  background: #FFF5EB;
  color: #D4763C;
}

/* ========== 批量操作栏 ========== */
.batch-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 20px;
  background: rgba(212, 118, 60, 0.08);
  border: 1px solid rgba(212, 118, 60, 0.2);
  border-radius: 10px;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 10px;
}

.batch-count {
  font-size: 0.85rem;
  font-weight: 600;
  color: #D4763C;
}

.batch-actions {
  display: flex;
  gap: 8px;
}

.batch-btn {
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 0.82rem;
  cursor: pointer;
  background: #fff;
  border: 1px solid rgba(212, 118, 60, 0.3);
  color: #D4763C;
  transition: all 0.15s;
}

.batch-btn:hover {
  background: rgba(212, 118, 60, 0.1);
  border-color: #D4763C;
}

/* ========== 用户表格 ========== */
.user-table-wrap {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgba(232, 213, 191, 0.5);
}

.table-header {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: #F8F0E6;
  border-bottom: 1px solid rgba(232, 213, 191, 0.5);
  font-size: 0.82rem;
  font-weight: 600;
  color: #5C4A3A;
}

.th { flex-shrink: 0; }
.th-check { width: 44px; }
.th-user { flex: 1; min-width: 180px; }
.th-role { width: 110px; }
.th-status { width: 80px; }
.th-letters { width: 60px; text-align: center; }
.th-login { width: 150px; }
.th-actions { width: 170px; text-align: right; }

.table-row {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(232, 213, 191, 0.25);
  transition: background 0.15s;
}

.table-row:last-child { border-bottom: none; }
.table-row:hover { background: rgba(212, 118, 60, 0.03); }
.table-row.row-selected { background: rgba(212, 118, 60, 0.06); }

.td { flex-shrink: 0; }
.td-check { width: 44px; }
.td-user { flex: 1; min-width: 180px; cursor: pointer; }
.td-role { width: 110px; }
.td-status { width: 80px; }
.td-letters { width: 60px; text-align: center; font-size: 0.85rem; color: #8B7355; }
.td-login { width: 150px; font-size: 0.8rem; color: #8B7355; }
.td-actions { 
  width: 170px; 
  text-align: right; 
  display: flex; 
  justify-content: flex-end; 
  gap: 12px;
  flex-wrap: wrap;
}

.checkbox-cell {
  cursor: pointer;
  font-size: 1.05rem;
  color: #8B7355;
  transition: color 0.15s;
}
.checkbox-cell:hover { color: #D4763C; }

.user-info-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-avatar-sm {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #F5E6D3;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  flex-shrink: 0;
}

.user-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.user-nick {
  font-size: 0.9rem;
  font-weight: 600;
  color: #2D1B0E;
}

.user-contact {
  font-size: 0.75rem;
  color: #8B7355;
  margin-top: 2px;
}

/* ========== 标签 ========== */
.role-tag {
  font-size: 0.75rem;
  padding: 3px 10px;
  border-radius: 20px;
  font-weight: 600;
}

.role-super_admin {
  background: rgba(212, 118, 60, 0.12);
  color: #D4763C;
}

.role-admin {
  background: rgba(196, 86, 74, 0.1);
  color: #C4564A;
}

.role-moderator {
  background: rgba(80, 160, 220, 0.1);
  color: #5090CC;
}

.role-user {
  background: rgba(139, 115, 85, 0.08);
  color: #8B7355;
}

.status-tag {
  font-size: 0.75rem;
  padding: 3px 10px;
  border-radius: 20px;
  font-weight: 600;
}

.status-tag.active {
  background: rgba(100, 180, 120, 0.12);
  color: #52A34A;
}

.status-tag.disabled {
  background: rgba(200, 80, 60, 0.1);
  color: #C8503C;
}

/* ========== 操作链接 ========== */
.action-link {
  font-size: 0.8rem;
  color: #D4763C;
  cursor: pointer;
  transition: opacity 0.15s;
  white-space: nowrap;
}

.action-link:hover { opacity: 0.7; }
.action-link.danger { color: #C4564A; }
.action-link.success { color: #52A34A; }

/* ========== 空状态 ========== */
.empty-state {
  text-align: center;
  padding: 60px 20px;
}

.empty-icon { font-size: 3rem; display: block; margin-bottom: 12px; }
.empty-text { font-size: 0.95rem; color: #8B7355; }

/* ========== 分页 ========== */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 20px 0;
  flex-wrap: wrap;
}

.page-btn {
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 0.85rem;
  cursor: pointer;
  background: #fff;
  border: 1px solid rgba(232, 213, 191, 0.6);
  color: #8B7355;
  transition: all 0.15s;
}

.page-btn:hover { border-color: #D4763C; color: #D4763C; }
.page-btn.disabled { opacity: 0.4; cursor: default; pointer-events: none; }

.page-info {
  font-size: 0.85rem;
  color: #2D1B0E;
  font-weight: 600;
  min-width: 60px;
  text-align: center;
}

.page-size-select {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.82rem;
  color: #8B7355;
}

.page-size-value {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: #F8F0E6;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  color: #D4763C;
}

/* ========== 弹窗 ========== */
.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.15s;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal-panel {
  background: #fff;
  border-radius: 16px;
  width: 90%;
  max-width: 560px;
  max-height: 80vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 16px 64px rgba(0, 0, 0, 0.18);
  animation: slideIn 0.15s ease-out;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateY(20px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  background: linear-gradient(135deg, #D4763C, #C4564A);
  color: #fff;
}

.modal-title {
  font-size: 1rem;
  font-weight: 700;
}

.modal-close {
  font-size: 1.1rem;
  cursor: pointer;
  opacity: 0.8;
  transition: opacity 0.15s;
}

.modal-close:hover { opacity: 1; }

.modal-body {
  padding: 24px;
  overflow-y: auto;
  flex: 1;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 24px;
  border-top: 1px solid rgba(232, 213, 191, 0.4);
  background: #FFFAF3;
}

.modal-btn {
  padding: 9px 24px;
  border-radius: 8px;
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  border: 1px solid transparent;
}

.modal-btn.default {
  background: #fff;
  border-color: #E8D5BF;
  color: #8B7355;
}

.modal-btn.default:hover { border-color: #D4763C; color: #D4763C; }

.modal-btn.primary {
  background: linear-gradient(135deg, #D4763C, #C4564A);
  color: #fff;
}

.modal-btn.primary:hover {
  box-shadow: 0 4px 12px rgba(212, 118, 60, 0.4);
  transform: translateY(-1px);
}

.modal-btn.danger {
  background: #C4564A;
  color: #fff;
}

.modal-btn.danger:hover {
  background: #A3483E;
}

/* ========== 详情面板 ========== */
.detail-avatar-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid rgba(232, 213, 191, 0.4);
}

.detail-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: #F5E6D3;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
}

.detail-name-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.detail-name {
  font-size: 1.1rem;
  font-weight: 700;
  color: #2D1B0E;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 12px;
  background: #FAF5EE;
  border-radius: 8px;
}

.detail-label {
  font-size: 0.75rem;
  color: #8B7355;
}

.detail-value {
  font-size: 0.9rem;
  color: #2D1B0E;
  font-weight: 500;
}

.text-danger { color: #C4564A; }

/* ========== 表单 ========== */
.form-group {
  margin-bottom: 18px;
}

.form-label {
  display: block;
  font-size: 0.85rem;
  font-weight: 600;
  color: #2D1B0E;
  margin-bottom: 6px;
}

.required { color: #C4564A; }

.form-input {
  width: 100%;
  height: 42px;
  padding: 0 14px;
  border: 1px solid rgba(232, 213, 191, 0.6);
  border-radius: 8px;
  font-size: 0.9rem;
  background: #FAF5EE;
  box-sizing: border-box;
  color: #2D1B0E;
  transition: border-color 0.15s;
}

.form-input:focus {
  border-color: #D4763C;
  outline: none;
}

.form-select {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 42px;
  padding: 0 14px;
  border: 1px solid rgba(232, 213, 191, 0.6);
  border-radius: 8px;
  font-size: 0.9rem;
  background: #FAF5EE;
  box-sizing: border-box;
  color: #2D1B0E;
  cursor: pointer;
}

.password-input-wrap {
  position: relative;
}

.password-toggle {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 1rem;
  cursor: pointer;
  color: #8B7355;
}

.password-detail {
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-error {
  padding: 10px 14px;
  background: rgba(196, 86, 74, 0.08);
  border-radius: 8px;
  font-size: 0.85rem;
  color: #C4564A;
}

/* 头像选择器 */
.avatar-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.avatar-option {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: #FAF5EE;
  border: 2px solid transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  cursor: pointer;
  transition: all 0.15s;
}

.avatar-option:hover { background: #F0E6D8; }
.avatar-option.selected {
  border-color: #D4763C;
  background: rgba(212, 118, 60, 0.1);
}

/* 状态开关 */
.status-switch {
  display: flex;
  gap: 10px;
}

.switch-option {
  flex: 1;
  text-align: center;
  padding: 10px 16px;
  border-radius: 8px;
  border: 1px solid rgba(232, 213, 191, 0.5);
  cursor: pointer;
  font-size: 0.88rem;
  color: #8B7355;
  background: #FAF5EE;
  transition: all 0.15s;
}

.switch-option.active {
  border-color: #D4763C;
  color: #D4763C;
  background: rgba(212, 118, 60, 0.06);
}

/* ========== 确认弹窗 ========== */
.confirm-panel {
  max-width: 420px;
  text-align: center;
}

.confirm-icon {
  font-size: 3rem;
  margin-top: 24px;
  margin-bottom: 12px;
}

.confirm-title {
  display: block;
  font-size: 1.1rem;
  font-weight: 700;
  color: #2D1B0E;
  margin-bottom: 8px;
}

.confirm-text {
  display: block;
  font-size: 0.9rem;
  color: #8B7355;
  padding: 0 24px;
  line-height: 1.6;
}

/* ========== 响应式 ========== */
@media (max-width: 768px) {
  .admin-content { padding: 16px 12px 0; }
  .admin-title { font-size: 1.2rem; }
  .filter-row { flex-direction: column; align-items: stretch; }
  .filter-selects { justify-content: flex-start; }
  
  .th-letters, .td-letters,
  .th-login, .td-login { display: none; }
  .th-role, .td-role { display: none; }
  .th-actions, .td-actions { width: 120px; }
  .th-user { min-width: 140px; }
  
  .detail-grid { grid-template-columns: 1fr; }
}
</style>