import '~/styles'
// 氛围光（vendor 自 bilibili-ambilight）的页面样式：全部挂在 html[data-ambientlight-enabled] 或
// 它自己的光层类名下，开关没开时不会改到任何东西
import '~/ambientlight/content.scss'
import 'uno.css'

import { createPinia, setActivePinia } from 'pinia'
import { createApp } from 'vue'

import { useDark } from '~/composables/useDark'
import { SCROLL_LOCK_ATTRIBUTE } from '~/composables/useDocumentScrollLock'
import { BEWLY_MOUNTED } from '~/constants/globalEvents'
import { settings } from '~/logic'
import { setupAmbilight } from '~/logic/ambilight'
import { setupCommentCleanup } from '~/logic/commentCleanup'
import { setupCommentFilter } from '~/logic/commentFilter'
import { setupCommentIpLocation } from '~/logic/commentIpLocation'
import { setupCommentTranslate } from '~/logic/commentTranslate'
import { setupApp } from '~/logic/common-setup'
import { setupDanmakuLevelFilter } from '~/logic/danmakuLevelFilter'
import { setupExactCounts } from '~/logic/exactCounts'
import { setupLiveHomepagePreview } from '~/logic/liveHomepagePreview'
import { setupLiveRoom } from '~/logic/liveRoom'
import { setupMomentsFilter } from '~/logic/momentsFilter'
import { setupPlaybackSpeed } from '~/logic/playbackSpeed'
import { setupSearchFilter } from '~/logic/searchFilter'
import { setupSearchPurifyDom } from '~/logic/searchPurifyDom'
import { setupEarlySlackingMode } from '~/logic/slackingMode'
import { setupVideoPageAutoLike } from '~/logic/videoPageAutoLike'
import { setupVideoPageCleanup } from '~/logic/videoPageCleanup'
import { setupVideoPageDanmakuCount } from '~/logic/videoPageDanmakuCount'
import { setupVideoPageRecommendationFilter } from '~/logic/videoPageRecommendationFilter'
import { setupVideoPageRelateFilter } from '~/logic/videoPageRelateFilter'
import { setupWebFullscreenMemory } from '~/logic/webFullscreenMemory'
import { useWallpaperStore } from '~/stores/wallpaperStore'
import BEWLY_CSS from '~/styles/bewly.css?raw'
import RESET_BEWLY_CSS from '~/styles/reset.css?raw'
import { syncBiliSite } from '~/utils/biliSite'
import { runWhenIdle } from '~/utils/lazyLoad'
import { compareVersions, injectCSS, isHomePage, isInIframe, isLivePage, isLiveRoomPage, isNotificationPage, isVideoOrBangumiPage, stripBiliLangPrefix } from '~/utils/main'
import { SVG_ICONS } from '~/utils/svgIcons'

import { version } from '../../package.json'
import { setupBiliTranslation } from './biliTranslation'
import { setupFonts } from './fonts'
import App from './views/App.vue'

const pinia = createPinia()
setActivePinia(pinia)

const isFirefox: boolean = /Firefox/i.test(navigator.userAgent)

// Fix `OverlayScrollbars` not working in Firefox
// https://github.com/fingerprintjs/fingerprintjs/issues/683#issuecomment-881210244
if (isFirefox) {
  window.requestIdleCallback = window.requestIdleCallback.bind(window)
  window.cancelIdleCallback = window.cancelIdleCallback.bind(window)
  window.requestAnimationFrame = window.requestAnimationFrame.bind(window)
  window.cancelAnimationFrame = window.cancelAnimationFrame.bind(window)
  window.setTimeout = window.setTimeout.bind(window)
  window.clearTimeout = window.clearTimeout.bind(window)
}

// 让B站固定使用中国大陆站点，必要时跳回中国大陆站点的页面
if (!isInIframe())
  syncBiliSite()

settings.ready.then(setupBiliTranslation)

const currentUrl = stripBiliLangPrefix(document.URL)

function isFansMedalWallPage(): boolean {
  return /https?:\/\/live\.bilibili\.com\/p\/html\/live-fansmedal-wall.*/.test(currentUrl)
}

function isSupportedPages(): boolean {
  if (isInIframe())
    return false
  if (
    // homepage
    isHomePage()
    // video or bangumi page
    || isVideoOrBangumiPage()
    // popular page https://www.bilibili.com/v/popular/all
    || /https?:\/\/(?:www\.)?bilibili\.com\/v\/popular\/all.*/.test(currentUrl)
    // search page
    || /https?:\/\/search\.bilibili\.com\.*/.test(currentUrl)
    // moments page
    // https://github.com/BewlyBewly/BewlyBewly/issues/1246
    // https://github.com/BewlyBewly/BewlyBewly/issues/1256
    // https://github.com/BewlyBewly/BewlyBewly/issues/1266
    || /https?:\/\/t\.bilibili\.com(?!\/vote|\/share).*/.test(currentUrl)
    // moment detail
    || /https?:\/\/(?:www\.)?bilibili\.com\/opus\/.*/.test(currentUrl)
    // history page
    || /https?:\/\/(?:www\.)?bilibili\.com\/history.*/.test(currentUrl)
    || /https?:\/\/(?:www\.)?bilibili\.com\/account\/history.*/.test(currentUrl)
    // watcher later page
    || /https?:\/\/(?:www\.)?bilibili\.com\/watchlater\/#\/list.*/.test(currentUrl)
    || /https?:\/\/(?:www\.)?bilibili\.com\/watchlater\/list.*/.test(currentUrl)
    // user space page
    || /https?:\/\/space\.bilibili\.com\.*/.test(currentUrl)
    // notifications page
    || /https?:\/\/message\.bilibili\.com\.*/.test(currentUrl)
    // bilibili channel page b站分区页面
    || /https?:\/\/(?:www\.)?bilibili\.com\/c\/(?!popular).*/.test(currentUrl)
    // anime page & chinese anime page
    || /https?:\/\/(?:www\.)?bilibili\.com\/(?:anime|guochuang).*/.test(currentUrl)
    // channel page e.g. tv shows, movie, variety shows, mooc page
    || /https?:\/\/(?:www\.)?bilibili\.com\/(?:tv|movie|variety|mooc|documentary).*/.test(currentUrl)
    // article page
    || /https?:\/\/(?:www\.)?bilibili\.com\/read\/.*/.test(currentUrl)
    // 404 page
    || /^https?:\/\/(?:www\.)?bilibili\.com\/404.*$/.test(currentUrl)
    // creative center page 創作中心頁
    || /^https?:\/\/member\.bilibili\.com\/platform.*$/.test(currentUrl)
    // account settings page 帳號設定頁
    || /^https?:\/\/account\.bilibili\.com\/.*$/.test(currentUrl)
    // login page
    || /^https?:\/\/passport\.bilibili\.com\/login.*$/.test(currentUrl)
    // music center page 新歌熱榜 https://music.bilibili.com/pc/music-center/
    || /https?:\/\/music\.bilibili\.com\/pc\/music-center.*$/.test(currentUrl)
    // bilibili audio
    || /https?:\/\/(?:www\.)?bilibili\.com\/audio\/.*/.test(currentUrl)
  ) {
    return true
  }
  else {
    return false
  }
}

export function isSupportedIframePages(): boolean {
  if (
    isInIframe()
    && (
      // supports Bilibili page URLs recorded in the dock
      isHomePage()
      // Since `Open in drawer` will open the video page within an iframe, so we need to support the following pages
      || isVideoOrBangumiPage()
      || /https?:\/\/search\.bilibili\.com\/all.*/.test(currentUrl)
      || /https?:\/\/www\.bilibili\.com\/anime.*/.test(currentUrl)
      || /https?:\/\/space\.bilibili\.com\/\d+\/favlist.*/.test(currentUrl)
      || /https?:\/\/www\.bilibili\.com\/history.*/.test(currentUrl)
      || /https?:\/\/www\.bilibili\.com\/watchlater\/#\/list.*/.test(currentUrl)
      || /https?:\/\/www\.bilibili\.com\/watchlater\/list.*/.test(currentUrl)
      // moments page
      // https://github.com/BewlyBewly/BewlyBewly/issues/1246
      // https://github.com/BewlyBewly/BewlyBewly/issues/1256
      // https://github.com/BewlyBewly/BewlyBewly/issues/1266
      || /https?:\/\/t\.bilibili\.com(?!\/vote|\/share).*/.test(currentUrl)
      // notifications page, for `Open the notifications page as a drawer`
      || isNotificationPage()
    )
  ) {
    return true
  }
  else {
    return false
  }
}

let beforeLoadedStyleEl: HTMLStyleElement | undefined

const isStylesOnlyPage = isFansMedalWallPage()

if (isLiveRoomPage())
  setupLiveRoom()

// 直播首页的预览暂停与页面形态无关（原版首页的预览同样会自动播放），在受支持分支之外单独跑
setupLiveHomepagePreview()

if (isSupportedPages() || isSupportedIframePages())
  settings.ready.then(setupFonts)

function preloadWallpapers() {
  if (!isHomePage() && !(isVideoOrBangumiPage() && settings.value.showVideoPageBackground))
    return
  const wallpaper = useWallpaperStore()
  wallpaper.resolve(settings.value.wallpaper)
  wallpaper.resolve(settings.value.searchPageWallpaper)
}

if (isSupportedPages())
  settings.ready.then(preloadWallpapers)

if (isSupportedPages() || isSupportedIframePages() || isStylesOnlyPage) {
  if (settings.value.adaptToOtherPageStyles)
    useDark()

  if (settings.value.adaptToOtherPageStyles) {
    document.documentElement.classList.add('bewly-design')

    if (isStylesOnlyPage && settings.value.themeColor)
      document.documentElement.style.setProperty('--bew-theme-color', settings.value.themeColor)

    // Remove the Bilibili Evolved's dark mode style
    runWhenIdle(async () => {
      const darkModeStyle = document.head.querySelector('#dark-mode')
      if (darkModeStyle)
        document.head.removeChild(darkModeStyle)
    })
  }

  else {
    document.documentElement.classList.remove('bewly-design')
  }

  // Started here rather than when the app mounts: the app waits for `DOMContentLoaded` — or, on most
  // pages, for an idle callback — by which time the page has already painted in its normal colours.
  // The classes are applied as soon as the settings finish loading, so there is no flash to hide.
  setupEarlySlackingMode()

  // Also earlier than the app: the comment section starts loading as soon as the page does, and the
  // inject script can only act on the flag once it is on `<html>`.
  setupCommentIpLocation()

  // Same channel, same reason: the translate buttons follow the same flag-on-`<html>` pattern.
  setupCommentTranslate()

  // Same channel, same reason: the whole comment section is hidden by a rule the inject script puts
  // together, so the flag has to be up before the page finishes laying that section out.
  setupCommentCleanup()

  // Same channel, same reason: the inject script drops matching comments out of the response, and it
  // needs the lists before the first page of comments is asked for.
  setupCommentFilter()

  // And the same again for the search page, whose results (and the hot-search block above them) are
  // requested as soon as it loads
  if (/https?:\/\/search\.bilibili\.com/.test(currentUrl))
    setupSearchFilter()

  // 搜索结果页的首屏是服务端渲染的（那次请求不经过页面，注入脚本没有响应可改），所以同一份设置
  // 还要在渲染出来的节点上再滤一遍。这一半还负责让首屏不闪——类型过滤走注入的样式表。
  if (/https?:\/\/search\.bilibili\.com/.test(currentUrl))
    setupSearchPurifyDom()

  // And the same again for the dynamic feed, which the page starts asking for as soon as it loads
  setupMomentsFilter()

  // Same channel, same reason: the player fetches danmaku segments itself, so the inject script does
  // the filtering and only needs the level, which this publishes on `<html>`.
  setupDanmakuLevelFilter()

  // And the recommendation rail, which bilibili renders before our app mounts — the filter has to be
  // watching for it by then, or a card would be seen and then pulled away.
  setupVideoPageRecommendationFilter()

  // The rail of a video page is also filtered from the data side (charge-exclusive videos and anything
  // that is not an uploaded video), and that response comes back long before our app mounts.
  if (!isInIframe() && /^https?:\/\/(?:www\.)?bilibili\.com\/video\//.test(currentUrl))
    setupVideoPageRelateFilter()

  // 自动点赞与净化不排除抽屉（iframe）：抽屉里那也是一整个视频页，用户在那儿看的视频同样要点赞。
  // 全屏记忆那类要排除，是这个的区别：它会让抽屉去控制外面那一层。
  if (/^https?:\/\/(?:www\.)?bilibili\.com\/video\//.test(currentUrl))
    setupVideoPageAutoLike()

  // 净化与点赞分开：浮窗那几种番剧页上也长（评分、评分总结本来就多在那儿），所以两边都管；
  // 充电按钮与活动条只在投稿视频页上有，多一条规则不碍事。
  if (isVideoOrBangumiPage())
    setupVideoPageCleanup()

  // The player takes the longest of the lot to mount, so this has to be listening well before it does.
  // The page gate lives here rather than in the module: the drawer's frame renders a video page too,
  // and a panel of someone else's layout must never take itself fullscreen.
  if (!isInIframe() && isVideoOrBangumiPage()) {
    setupWebFullscreenMemory()
    setupVideoPageDanmakuCount()
  }

  // The speed settings belong to the player, not to the page around it: the drawer's frame renders a
  // video page of its own, and a speed picked there is just as much the user's choice as anywhere else.
  if (isVideoOrBangumiPage())
    setupPlaybackSpeed()

  // 氛围光铺在整页背后，抽屉的 iframe 里没有「整页」可言，也不该替外面的页面做主
  if (!isInIframe() && isVideoOrBangumiPage())
    setupAmbilight()

  // 个人空间页上那几个数字（粉丝、关注、获赞）是 B 站自己渲染的，完整值只在 title 里
  if (!isInIframe() && /^https?:\/\/space\.bilibili\.com\//.test(currentUrl))
    setupExactCounts()
}

if (settings.value.adaptToOtherPageStyles && isHomePage()) {
  beforeLoadedStyleEl = injectCSS(`
    html.bewly-design {
      background-color: var(--bew-bg);
      transition: background-color 0.2s ease-in;
    }

    body {
      display: none;
    }
  `)

  // Add opacity transition effect for page loaded
  injectCSS(`
    body {
      transition: opacity 0.5s;
    }
  `)
}

window.addEventListener(BEWLY_MOUNTED, () => {
  if (beforeLoadedStyleEl)
    document.documentElement.removeChild(beforeLoadedStyleEl)
})

// Set the original Bilibili top bar to `display: none` to prevent it from showing before the load
// see: https://github.com/BewlyBewly/BewlyBewly/issues/967
const removeOriginalTopBar = injectCSS(`.bili-header, #biliMainHeader { visibility: hidden !important; }`)

const isLive = !isInIframe() && isLivePage(currentUrl)

if (isLive) {
  document.documentElement.classList.add('livePage', 'remove-top-bar')
  const stopPaintingCanvas = paintActivityPageCanvas()

  settings.ready.then(() => {
    if (settings.value.enableLiveTopBar) {
      useDark()
      setupFonts()
      return
    }
    document.documentElement.classList.remove('livePage', 'remove-top-bar')
    stopPaintingCanvas()
    removeOriginalTopBar.remove()
  })
}

function paintActivityPageCanvas() {
  const root = document.documentElement
  const observer = new MutationObserver(() => {
    const page = document.querySelector<HTMLElement>('[data-cy="EvaPage"]')
    if (!page)
      return
    root.style.backgroundColor = page.style.backgroundColor
    observer.disconnect()
  })
  observer.observe(root, { childList: true, subtree: true })
  document.addEventListener('DOMContentLoaded', () => observer.disconnect(), { once: true })

  return () => {
    observer.disconnect()
    root.style.removeProperty('background-color')
  }
}

async function onDOMLoaded() {
  let originalTopBar: HTMLElement | null = null

  const changeHomePage = !isInIframe() && !settings.value.useOriginalBilibiliHomepage && isHomePage()

  // Remove the original Bilibili homepage if in Bilibili homepage & useOriginalBilibiliHomepage is enabled
  if (changeHomePage) {
    originalTopBar = document.querySelector<HTMLElement>('.bili-header')
    const originalTopBarInnerUselessContents = document.querySelectorAll<HTMLElement>('.bili-header > *:not(.bili-header__bar)')

    if (originalTopBar) {
      // always show the background on the original bilibili top bar
      originalTopBar.querySelector('.bili-header__bar')?.classList.add('slide-down')
      // B站顶栏移出文档流，不把首页内容往下推。
      // 它要滚过首页横幅才固定，横幅已被移除，所以让它始终固定在视口顶部，也不播放滑入动画
      injectCSS(`
        .bili-header {
          position: fixed !important;
          inset: 0 0 auto;
          z-index: 1001 !important;
        }
        .remove-top-bar .bili-header {
          visibility: hidden !important;
        }
        .bili-header .bili-header__bar {
          position: fixed !important;
          animation: none !important;
        }
      `)
    }

    // Remove the original Bilibili homepage if in Bilibili homepage & useOriginalBilibiliHomepage is enabled
    document.body.innerHTML = ''

    // Remove the Bilibili Evolved homepage & Bilibili-Gate homepage
    injectCSS(`
      .home-redesign-base, .bilibili-gate-root {
        display: none !important;
      }
    `)

    if (originalTopBarInnerUselessContents)
      originalTopBarInnerUselessContents.forEach(item => (item as HTMLElement).style.display = 'none')
    if (originalTopBar)
      document.body.appendChild(originalTopBar)

    // 由 OverlayScrollbars 在 body 上画悬浮的滚动条，壁纸铺满全宽，文档仍原生滚动。
    // 首页加载期间 body 是 display: none，要等 Bewly 挂载后再初始化
    window.addEventListener(BEWLY_MOUNTED, initBodyOverlayScrollbars, { once: true })
  }

  if (isLive)
    await settings.ready

  if (isSupportedPages() || isSupportedIframePages() || (isLive && settings.value.enableLiveTopBar)) {
    // Then inject the app
    if (isHomePage()) {
      injectApp()
    }
    else {
      await injectAppWhenIdle()
    }
  }

  // Reset the original Bilibili top bar display style
  removeOriginalTopBar.remove()
}

async function initBodyOverlayScrollbars() {
  const { OverlayScrollbars } = await import('overlayscrollbars')
  const instance = OverlayScrollbars(document.body, {})
  const root = document.documentElement
  const syncScrollbarVisibility = () => instance.options({
    scrollbars: { visibility: root.hasAttribute(SCROLL_LOCK_ATTRIBUTE) ? 'hidden' : 'auto' },
  })
  new MutationObserver(syncScrollbarVisibility).observe(root, { attributeFilter: [SCROLL_LOCK_ATTRIBUTE] })
  syncScrollbarVisibility()
}

if (document.readyState !== 'loading')
  onDOMLoaded()
else
  document.addEventListener('DOMContentLoaded', () => onDOMLoaded())

function injectAppWhenIdle() {
  return new Promise<void>((resolve) => {
    // Inject app when idle
    runWhenIdle(async () => {
      injectApp()
      resolve()
    })
  })
}

function injectApp() {
  // Remove bewly element if it already exists and the version is less than the current version
  // Only the development mode bewly element remains
  const bewlyElArr: NodeListOf<Element> = document.querySelectorAll('#bewly')
  if (bewlyElArr.length > 0) {
    // alert(`
    //   You have multiple versions of BewlyBewly installed. Please retain only one to avoid conflicts and issues!
    //   您安装了多个版本的 BewlyBewly。请只保留一个版本以避免冲突和问题！
    //   您安裝了多個版本的 BewlyBewly。請只保留一個版本以避免衝突和問題！
    //   你單咗幾個版本嘅 BewlyBewly。請淨係留一個版本嚟避免衝突同問題！
    // `)

    bewlyElArr.forEach((el: Element) => {
      const elVersion = el.getAttribute('data-version') || '0.0.0'
      const elIsDev = el.getAttribute('data-dev') === 'true'

      // Remove bewly element if the version is less than the current version
      if (compareVersions(elVersion, version) < 0)
        el.remove()
      // Only the development mode element remains
      else if (!elIsDev)
        el.remove()
    })
  }

  // mount component to context window
  const container = document.createElement('div')
  container.id = 'bewly'
  container.setAttribute('data-version', version)
  container.setAttribute('data-dev', import.meta.env.DEV ? 'true' : 'false')
  const root = document.createElement('div')
  const styleEl = document.createElement('link')
  // Fix #69 https://github.com/hakadao/BewlyBewly/issues/69
  // https://medium.com/@emilio_martinez/shadow-dom-open-vs-closed-1a8cf286088a - open shadow dom
  const shadowDOM = container.attachShadow({ mode: 'open' })
  const resetStyleEl = document.createElement('style')
  resetStyleEl.textContent = `${RESET_BEWLY_CSS}`
  const bewlyStyleEl = document.createElement('style')
  bewlyStyleEl.textContent = BEWLY_CSS
  styleEl.setAttribute('rel', 'stylesheet')
  styleEl.setAttribute('href', browser.runtime.getURL('dist/contentScripts/style.css'))
  shadowDOM.appendChild(resetStyleEl)
  shadowDOM.appendChild(bewlyStyleEl)
  shadowDOM.appendChild(styleEl)
  shadowDOM.appendChild(root)
  // 请勿使用opacity淡入：宿主没有盒子，故不能以此实现视觉效果；root虽有盒子，但会导致所有层被短暂打包成一个整体。
  root.style.visibility = 'hidden'
  let revealTimer: ReturnType<typeof setTimeout> | undefined
  const revealApp = (delayMs: number, onReveal?: () => void) => {
    clearTimeout(revealTimer)
    revealTimer = setTimeout(() => {
      onReveal?.()
      root.style.removeProperty('visibility')
    }, delayMs)
  }
  styleEl.onload = () => {
    // To prevent abrupt style transitions caused by sudden style changes
    revealApp(500)
  }
  // 保证在 <link> 的 load 事件未能正常触发时也会显示，避免主页等异常空屏的情况
  styleEl.onerror = () => {
    console.warn('[BewlyBewly] Failed to load the shadow DOM stylesheet, revealing the UI anyway')
    revealApp(500)
  }
  // load 和 error 都没触发时的兜底
  revealApp(5000, () => {
    console.warn('[BewlyBewly] The shadow DOM stylesheet neither loaded nor failed within 5s, revealing the UI anyway')
  })

  // startShadowDOMStyleInjection()
  injectBottomCommentStyle()

  // inject svg icons
  const svgDiv = document.createElement('div')
  svgDiv.innerHTML = SVG_ICONS
  shadowDOM.appendChild(svgDiv)

  document.body.appendChild(container)

  const app = createApp(App)
  setupApp(app, pinia)
  app.mount(root)
}

// 實際使用實在太卡，註釋了先
// function startShadowDOMStyleInjection() {
//   if (isHomePage() || !isSupportedPages())
//     return

//   const styleCache = new WeakSet() // Track which shadow roots have been processed

//   function injectStyleToShadowDOM(shadowRoot: ShadowRoot) {
//     if (styleCache.has(shadowRoot))
//       return

//     const styleEl = document.createElement('style')
//     styleEl.setAttribute('data-bewly-style', 'true')
//     styleEl.textContent = `
//       @import url(${browser.runtime.getURL('dist/contentScripts/style.css')});
//       ${settings.value.adaptToOtherPageStyles
//       ? `
//         * {
//           --bew-theme-color: ${settings.value.themeColor};
//           --bew-theme-color-10: color-mix(in oklab, var(--bew-theme-color), transparent 90%);
//           --bew-theme-color-20: color-mix(in oklab, var(--bew-theme-color), transparent 80%);
//           --bew-theme-color-30: color-mix(in oklab, var(--bew-theme-color), transparent 70%);
//           --bew-theme-color-40: color-mix(in oklab, var(--bew-theme-color), transparent 60%);
//           --bew-theme-color-50: color-mix(in oklab, var(--bew-theme-color), transparent 50%);
//           --bew-theme-color-60: color-mix(in oklab, var(--bew-theme-color), transparent 40%);
//           --bew-theme-color-70: color-mix(in oklab, var(--bew-theme-color), transparent 30%);
//           --bew-theme-color-80: color-mix(in oklab, var(--bew-theme-color), transparent 20%);
//           --bew-theme-color-90: color-mix(in oklab, var(--bew-theme-color), transparent 10%);
//         }
//       `
//       : ''}
//     `
//     shadowRoot.appendChild(styleEl)
//     styleCache.add(shadowRoot)
//   }

//   function processShadowDOM(node: HTMLElement) {
//     if (node.shadowRoot) {
//       injectStyleToShadowDOM(node.shadowRoot)
//       observeShadowRoot(node.shadowRoot)
//     }

//     // Process child elements with shadow roots
//     node.querySelectorAll('*').forEach((el) => {
//       if (el instanceof HTMLElement && el.shadowRoot) {
//         injectStyleToShadowDOM(el.shadowRoot)
//         observeShadowRoot(el.shadowRoot)
//       }
//     })
//   }

//   function observeShadowRoot(shadowRoot: ShadowRoot) {
//     const observer = new MutationObserver((mutations) => {
//       mutations.forEach((mutation) => {
//         if (mutation.type === 'childList') {
//           mutation.addedNodes.forEach((node) => {
//             if (node instanceof HTMLElement)
//               processShadowDOM(node)
//           })
//         }
//       })
//     })

//     observer.observe(shadowRoot, {
//       childList: true,
//       subtree: true,
//     })
//   }

//   // Initial setup
//   const rootObserver = new MutationObserver((mutations) => {
//     mutations.forEach((mutation) => {
//       if (mutation.type === 'childList') {
//         mutation.addedNodes.forEach((node) => {
//           if (node instanceof HTMLElement)
//             processShadowDOM(node)
//         })
//       }
//     })
//   })

//   // Start observing document body
//   rootObserver.observe(document.body, {
//     childList: true,
//     subtree: true,
//   })

//   // Process existing shadow DOMs
//   document.querySelectorAll('*').forEach((el) => {
//     if (el instanceof HTMLElement && el.shadowRoot) {
//       injectStyleToShadowDOM(el.shadowRoot)
//       observeShadowRoot(el.shadowRoot)
//     }
//   })
// }

// 注入底部评论区的毛玻璃样式
export function injectBottomCommentStyle() {
  const checkInterval = setInterval(() => {
    const commentsEl = document.querySelector('#commentapp > bili-comments')
    if (!commentsEl || !commentsEl.shadowRoot)
      return

    const headerRenderer = commentsEl.shadowRoot.querySelector('#header > bili-comments-header-renderer')
    if (!headerRenderer || !headerRenderer.shadowRoot)
      return

    // 找到了目标 shadowRoot，说明评论区已经加载完成
    clearInterval(checkInterval)

    // 检查是否已经注入过
    if (headerRenderer.shadowRoot.querySelector('#bewly-bottom-comment-style'))
      return

    const styleEl = document.createElement('style')
    styleEl.id = 'bewly-bottom-comment-style'
    styleEl.textContent = `
      div.bili-comments-bottom-fixed-wrapper > div {
        background-color: rgba(255, 255, 255, 0) !important;
        backdrop-filter: blur(12px) saturate(120%);
        border-top-color: rgba(255, 255, 255, 0.22) !important;
      }
    `
    headerRenderer.shadowRoot.appendChild(styleEl)
  }, 1000) // 每秒检查一次，一旦找到并注入就停止
}
