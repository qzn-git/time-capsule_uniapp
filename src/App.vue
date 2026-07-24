<script>
// ========== 未登录用户访问控制 ==========
const WHITELIST = [
  '/pages-pc/index/index',
  '/pages-pc/public/public',
  '/pages-pc/mine/mine',
  '/pages/index/index',
  '/pages/public/public',
  '/pages/mine/mine'
]

function isLoggedIn() {
  try {
    const raw = uni.getStorageSync('time_capsule_user')
    if (!raw) return false
    const user = JSON.parse(raw)
    return user && user.hasLogin === true
  } catch (e) {
    return false
  }
}

function checkAuth(url) {
  // 提取路径部分（去掉参数）
  const path = url.split('?')[0]
  if (WHITELIST.includes(path)) return true
  return isLoggedIn()
}

function setupAuthGuard() {
  const methods = ['navigateTo', 'redirectTo', 'reLaunch', 'switchTab']
  methods.forEach(method => {
    uni.addInterceptor(method, {
      invoke(args) {
        if (!checkAuth(args.url)) {
          // #ifdef H5
          uni.redirectTo({ url: '/pages-pc/mine/mine?action=login' })
          // #endif
          // #ifndef H5
          uni.redirectTo({ url: '/pages/mine/mine?action=login' })
          // #endif
          return false // 阻止原导航
        }
        return true
      }
    })
  })
}

export default {
  onLaunch: function() {
    console.log('App Launch')
    setupAuthGuard()
  },
  onShow: function() {
    console.log('App Show')
    // 检查当前页面是否需要登录
    const pages = getCurrentPages()
    if (pages.length > 0) {
      const currentPage = pages[pages.length - 1]
      const route = '/' + currentPage.route
      if (!checkAuth(route)) {
        // #ifdef H5
        uni.redirectTo({ url: '/pages-pc/mine/mine?action=login' })
        // #endif
        // #ifndef H5
        uni.redirectTo({ url: '/pages/mine/mine?action=login' })
        // #endif
      }
    }
  },
  onHide: function() {
    console.log('App Hide')
  }
}
</script>

<style>
@import './styles/global.css';
</style>
