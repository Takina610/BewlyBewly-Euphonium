import { useStorageLocal } from '~/composables/useStorageLocal'
import type { wallpaperItem } from '~/constants/imgs'
import { LIVE_CLEANUP_KEYS } from '~/constants/liveCleanup'
import type { HomeSubPage } from '~/contentScripts/views/Home/types'
import type { AppPage } from '~/enums/appEnums'
import type { BiliTranslationSetting } from '~/utils/biliTranslation'

import { migrateInlineWallpapers } from './wallpaper'

export const storageDemo = useStorageLocal('webext-demo', 'Storage Demo')
export const accessKey = useStorageLocal('accessKey', '')

export interface Settings {
  touchScreenOptimization: boolean
  enableGridLayoutSwitcher: boolean
  enableHorizontalScrolling: boolean

  language: string
  biliTranslation: BiliTranslationSetting
  customizeFont: 'default' | 'recommend' | 'recommend-new' | 'custom'
  fontFamily: string
  danmakuFont: 'default' | 'override' | 'custom'
  danmakuFontFamily: string
  removeTheIndentFromChinesePunctuation: boolean

  disableFrostedGlass: boolean
  reduceFrostedGlassBlur: boolean
  disableShadow: boolean

  enableVideoPreview: boolean

  // Link Opening Behavior
  videoCardLinkOpenMode: 'drawer' | 'newTab' | 'currentTab'
  topBarLinkOpenMode: 'currentTab' | 'currentTabIfNotHomepage' | 'newTab'
  searchBarLinkOpenMode: 'currentTab' | 'currentTabIfNotHomepage' | 'newTab'
  closeDrawerWithoutPressingEscAgain: boolean

  enableVideoCtrlBarOnVideoCard: boolean
  hoverVideoCardDelayed: boolean

  // Desktop & Dock
  autoHideTopBar: boolean
  showTopBarThemeColorGradient: boolean
  showBewlyOrBiliTopBarSwitcher: boolean
  showBewlyOrBiliPageSwitcher: boolean
  topBarIconBadges: 'number' | 'dot' | 'none'
  openNotificationsPageAsDrawer: boolean
  turnOnSearchHistory: boolean

  alwaysUseDock: boolean
  autoHideDock: boolean
  halfHideDock: boolean
  dockPosition: 'left' | 'right' | 'bottom'
  /** @deprecated use dockItemsConfig instead */
  dockItemVisibilityList: { page: AppPage, visible: boolean }[]
  dockItemsConfig: { page: AppPage, visible: boolean, openInNewTab: boolean, useOriginalBiliPage: boolean }[]
  disableDockGlowingEffect: boolean
  disableLightDarkModeSwitcherOnDock: boolean
  backToTopAndRefreshButtonsAreSeparated: boolean
  enableUndoRefreshButton: boolean

  sidebarPosition: 'left' | 'right'
  autoHideSidebar: boolean

  theme: 'light' | 'dark' | 'auto'
  themeColor: string
  useLinearGradientThemeColorBackground: boolean
  wallpaperMode: 'buildIn' | 'byUrl'
  wallpaper: string
  enableWallpaperMasking: boolean
  wallpaperMaskOpacity: number
  wallpaperBlurIntensity: number
  locallyUploadedWallpaper: wallpaperItem | null

  customizeCSS: boolean
  customizeCSSContent: string

  showVideoPageBackground: boolean
  roundedVideoPlayer: boolean
  /**
   * 氛围光（ambilight）：在视频页铺一圈跟着画面走的光晕，播放器控制栏会多出它的设置按钮。
   * 默认开启；效果移植自 bilibili-ambilight（见 README 的 Credits）。
   */
  videoPageAmbilight: boolean
  videoPageDanmakuStyle: 'auto' | 'on' | 'off'
  videoPageVideoPodStyle: 'auto' | 'on' | 'off'
  /**
   * 弹幕屏蔽等级，屏蔽权重低于该等级的弹幕。`0` 关闭。整条视频页上的弹幕都由它筛，
   * 主世界注入脚本在弹幕分段返回时按这个值丢弃条目（见 `src/logic/danmakuLevelFilter.ts`）。
   */
  videoPageDanmakuLevelFilter: number
  /** 在播放器信息栏里补回 B 站自己只在番剧页显示的「已装填 N 条弹幕」。 */
  videoPageShowLoadedDanmakuCount: boolean

  /**
   * 视频页的默认播放速度，写成 `1.5` 这样的十进制数。空字符串表示不动 B 站自己的速度。
   */
  videoPageDefaultPlaybackRate: string
  /**
   * 长按右方向键时的播放速度。空字符串表示不动 B 站自己的长按倍速。
   */
  videoPageLongPressPlaybackRate: string
  /**
   * 自定义倍速列表，空格分隔（`0.5 1 1.5 2`）。空字符串表示不动播放器自带的列表。
   */
  videoPagePlaybackRateList: string
  /** 禁止长按方向键倍速播放。 */
  videoPageDisableLongPressSpeedUp: boolean
  /** 记住播放速度变化：用户把速度改到多少，下次打开视频页就用多少。 */
  videoPageRememberPlaybackRate: boolean
  /**
   * 倍速快捷键：加速、减速、回到 1 倍速。每个动作认一组键，键名是 `event.key` 的小写形式
   * （`c`、`arrowup` 这样）。倍速按「倍速列表」逐档走，列表没写就按播放器自带的那几档。
   */
  videoPageSpeedUpKeys: string[]
  videoPageSlowDownKeys: string[]
  videoPageResetSpeedKeys: string[]

  /** 进视频页时自动点赞一次（已经赞过的、没登录的都不动）。 */
  videoPageAutoLike: boolean
  /** 要清掉的播放器浮窗键，见 `src/logic/videoPageCleanup.ts`。空名单表示什么都不清。 */
  videoPageRemovedPopups: string[]
  /** 藏掉 UP 主卡片上的充电按钮。 */
  videoPageRemoveChargeButton: boolean
  /** 藏掉播放器里的预约卡（直播 / 首映预告）。 */
  videoPageBlockLiveOrder: boolean
  /** 藏掉视频下方的活动条。 */
  videoPageBlockActivityTag: boolean

  /** 视频下方推荐：充电专属视频不上推荐位。 */
  videoPageRemoveChargeExclusiveVideo: boolean
  /** 视频下方推荐：推广卡（游戏、活动、运营位）不上推荐位。 */
  videoPageRemovePromotedVideos: boolean
  /** 视频下方推荐：只留 UP 主投稿，番剧等内容一并清掉。 */
  videoPageOnlyUploaderVideos: boolean
  /** 视频下方推荐：整个推荐位都不显示。 */
  videoPageRemoveAllRecommendations: boolean

  searchPageDarkenOnSearchFocus: boolean
  searchPageBlurredOnSearchFocus: boolean
  searchPageLogoColor: 'white' | 'themeColor'
  searchPageLogoGlow: boolean
  searchPageShowLogo: boolean
  searchPageSearchBarFocusCharacter: string
  individuallySetSearchPageWallpaper: boolean
  searchPageWallpaperMode: 'buildIn' | 'byUrl'
  searchPageWallpaper: string
  searchPageEnableWallpaperMasking: boolean
  searchPageWallpaperMaskOpacity: number
  searchPageWallpaperBlurIntensity: number

  /**
   * 搜索页净化：要清掉的那几块，键见 `src/constants/searchPurify.ts`。
   * 过滤本身由主世界的注入脚本在接口响应上做，见 `src/logic/searchFilter.ts`。
   */
  searchPurifyItems: string[]
  /** 按类型净化搜索结果：要清掉的结果类型，键见 `src/constants/searchPurify.ts`。 */
  searchBlockedTypes: string[]
  /** 按关键词净化搜索结果：三条名单，与评论区的同名名单匹配规则相同。 */
  searchFilterKeywords: boolean
  searchFilterContent: { keyword: string, remark: string }[]
  searchFilterUser: { keyword: string, remark: string }[]
  searchFilterUid: { keyword: string, remark: string }[]

  recommendationMode: 'web' | 'app'
  recommendationNoAutoSwitch: boolean

  // filter setting
  disableFilterForFollowedUser: boolean
  filterOutVerticalVideos: boolean
  enableFilterByViewCount: boolean
  filterByViewCount: number
  filterLikeViewRatio: boolean
  filterByLikeViewRatio: number
  enableFilterByDuration: boolean
  filterByDuration: number
  enableFilterByTitle: boolean
  filterByTitle: { keyword: string, remark: string }[]
  enableFilterByUser: boolean
  filterByUser: { keyword: string, remark: string }[]

  // Video page recommendation rail. It reads the two tables above — the rail has no lists of its own,
  // only these two switches.
  videoPageFilterRecommendations: boolean
  videoPageFilterNumericConditions: boolean

  // Trending tab of the home page. Its switches are its own, but the lists and the thresholds are the
  // home feed's, so a keyword only has to be written down once.
  trendingFilterByTitle: boolean
  trendingFilterByUser: boolean
  trendingFilterByViewCount: boolean
  trendingFilterByDuration: boolean
  trendingFilterLikeViewRatio: boolean

  followingTabShowLivestreamingVideos: boolean
  followingTabFilterByDuration: boolean

  homePageTabVisibilityList: { page: HomeSubPage, visible: boolean }[]
  alwaysShowTabsOnHomePage: boolean
  useSearchPageModeOnHomePage: boolean
  searchPageModeWallpaperFixed: boolean

  adaptToOtherPageStyles: boolean
  showTopBar: boolean
  useOriginalBilibiliTopBar: boolean
  useOriginalBilibiliHomepage: boolean
  enableLiveTopBar: boolean

  // Slacking mode (摸鱼模式)
  slackingMode: boolean
  /** How far the mode goes: `light` keeps the layout as it is, `heavy` also rearranges it. */
  slackingLevel: 'light' | 'heavy'
  /** How much to dim the page while slacking mode is on, as a percentage of black. */
  slackingDimIntensity: number
  /** How much grey wash to lay over the video in heavy mode, as a percentage. */
  slackingVideoDimIntensity: number
  slackingDisguiseTitle: boolean
  /** Base text used to disguise the tab title. Falls back to a localized default when empty. */
  slackingWindowTitle: string
  /** Shortcut that toggles slacking mode, e.g. `Alt+Q`. Empty disables the shortcut. */
  slackingShortcut: string
  /** Shortcut that engages heavy mode directly, e.g. `Alt+S`. Empty disables the shortcut. */
  slackingLevelShortcut: string
  slackingHideDanmaku: boolean

  blockAds: boolean
  blockTopSearchPageAds: boolean
  blockVIPDanmukuStyle: boolean
  cleanUrlArgument: boolean
  bvToAv: boolean
  legacyPlayerLoadingScreen: boolean
  /**
   * 进入视频页时，按上次离开时的样子恢复网页全屏（网页全屏状态本身另存，见下方 `webFullscreenEntered`）。
   * 手动退出全屏后当次不再自动进入，下次也不会——退出这个动作本身就是"记住"的内容。
   */
  videoPageRememberWebFullscreen: boolean
  /**
   * 在评论区每条评论的时间后面显示 IP 属地。属地本来就在 B 站接口返回的评论数据里
   * （`reply_control.location`），网页端不渲染而已，打开后由主世界的注入脚本把它补到 DOM 上。
   */
  showCommentIpLocation: boolean
  /** 在属地后面显示性别（`member.sex`）。属地没显示时，性别就占那个位置。 */
  showCommentGender: boolean
  /**
   * 在评论区每条外语评论的操作栏里加一枚「翻译」，点了用 B 站开源的 Index-Translate 接口把这条
   * 评论翻成中文。按钮与请求都由主世界的注入脚本负责，这里只把开关写到 `<html>` 上
   * （见 `src/logic/commentTranslate.ts`）。模型固定按 9b → 35b → 2b 自动回退，不设选项。
   */
  commentTranslateEnabled: boolean
  /** 整个评论区都不显示。 */
  blockCommentSection: boolean
  /**
   * 评论区过滤：四条名单分别对评论内容、UP 主名、UID、话题匹配，命中的评论（连同它下面的楼中楼）
   * 由主世界的注入脚本从接口响应里丢掉，见 `src/logic/commentFilter.ts`。
   */
  enableCommentFilter: boolean
  /** 只说了「@某人」、没有别的内容的评论。 */
  commentFilterOnlyAt: boolean
  /** 带着商品卡的评论，也就是 UP 主带货。 */
  commentFilterGoods: boolean
  commentFilterContent: { keyword: string, remark: string }[]
  commentFilterUser: { keyword: string, remark: string }[]
  commentFilterUid: { keyword: string, remark: string }[]
  commentFilterTopic: { keyword: string, remark: string }[]

  /**
   * 顶栏「我的」面板与个人空间页头部那几个数（动态、关注、粉丝、获赞）显示完整数值，不再写成 `1.4万`。
   * 评论区的数字不归它管。
   */
  showExactCounts: boolean

  // 动态页过滤。类型屏蔽读 `momentsBlockedTypes`（键见 `src/logic/momentsFilter.ts`），关键词过滤
  // 那四条名单与评论区的同名名单是同一套匹配规则，但各存各的。
  momentsBlockedTypes: string[]
  momentsBlockInvisible: boolean
  momentsBlockJumpAds: boolean
  momentsBlockLiveReservation: boolean
  momentsBlockPromotions: boolean
  momentsBlockVideos: boolean
  /** 按关键词过滤动态。四条名单见下。 */
  momentsFilterKeywords: boolean
  momentsFilterContent: { keyword: string, remark: string }[]
  momentsFilterUser: { keyword: string, remark: string }[]
  momentsFilterUid: { keyword: string, remark: string }[]
  momentsFilterTopic: { keyword: string, remark: string }[]

  /** 净化直播间浮窗：要清掉的浮窗键，见 `src/logic/liveRoom.ts`。空名单表示什么都不清。 */
  liveCleanupItems: string[]
  /** 进入直播间时默认选原画。 */
  /** 移除直播间的播放器水印。 */
  liveRemoveWatermark: boolean
  /** 屏蔽直播间的实名认证弹窗。 */
  liveBlockRealNameDialog: boolean
  /** 暂停直播首页自动试播的预览画面（主世界拦 play()）。 */
  livePauseHomepagePreview: boolean
  /** 屏蔽直播间播放器下方的轮播图。 */
  liveBlockCarousel: boolean
  /** 屏蔽轮播图旁边的主播动态块。 */
  liveBlockRoomFeed: boolean
}

export const originalSettings: Settings = {
  touchScreenOptimization: false,
  enableGridLayoutSwitcher: false,
  enableHorizontalScrolling: false,

  language: '',
  biliTranslation: 'original',
  customizeFont: 'recommend-new',
  fontFamily: '',
  danmakuFont: 'override',
  danmakuFontFamily: '',
  removeTheIndentFromChinesePunctuation: true,

  disableFrostedGlass: false,
  reduceFrostedGlassBlur: true,
  disableShadow: false,

  // Link Opening Behavior
  videoCardLinkOpenMode: 'newTab',
  topBarLinkOpenMode: 'newTab',
  searchBarLinkOpenMode: 'newTab',
  closeDrawerWithoutPressingEscAgain: false,

  enableVideoPreview: false,
  enableVideoCtrlBarOnVideoCard: false,
  hoverVideoCardDelayed: false,

  // Desktop & Dock
  autoHideTopBar: false,
  showTopBarThemeColorGradient: true,
  showBewlyOrBiliTopBarSwitcher: false,
  showBewlyOrBiliPageSwitcher: false,
  topBarIconBadges: 'number',
  openNotificationsPageAsDrawer: true,
  turnOnSearchHistory: true,

  alwaysUseDock: false,
  autoHideDock: false,
  halfHideDock: false,
  dockPosition: 'right',
  /** @deprecated use dockItemsConfig instead */
  dockItemVisibilityList: [],
  dockItemsConfig: [],
  disableDockGlowingEffect: false,
  disableLightDarkModeSwitcherOnDock: false,
  backToTopAndRefreshButtonsAreSeparated: true,
  enableUndoRefreshButton: true,

  sidebarPosition: 'right',
  autoHideSidebar: false,

  theme: 'auto',
  themeColor: '#00a1d6',
  useLinearGradientThemeColorBackground: false,
  wallpaperMode: 'buildIn',
  wallpaper: '',
  enableWallpaperMasking: false,
  wallpaperMaskOpacity: 80,
  wallpaperBlurIntensity: 0,
  locallyUploadedWallpaper: null,

  customizeCSS: false,
  customizeCSSContent: '',

  showVideoPageBackground: false,
  roundedVideoPlayer: false,
  videoPageAmbilight: true,
  videoPageDanmakuStyle: 'off',
  videoPageVideoPodStyle: 'off',
  videoPageDanmakuLevelFilter: 0,
  videoPageShowLoadedDanmakuCount: true,

  // 空字符串一律表示「不动播放器自己的行为」，所以这三项默认什么都不做
  videoPageDefaultPlaybackRate: '',
  videoPageLongPressPlaybackRate: '',
  videoPagePlaybackRateList: '',
  videoPageDisableLongPressSpeedUp: false,
  videoPageRememberPlaybackRate: false,
  videoPageSpeedUpKeys: ['c'],
  videoPageSlowDownKeys: ['x'],
  videoPageResetSpeedKeys: ['z'],

  // 视频页净化：默认全开，进视频页就是干净的样子，不想要的再自己关
  videoPageAutoLike: false,
  videoPageRemovedPopups: [],
  videoPageRemoveChargeButton: true,
  videoPageBlockLiveOrder: true,
  videoPageBlockActivityTag: true,

  videoPageRemoveChargeExclusiveVideo: false,
  videoPageRemovePromotedVideos: false,
  videoPageOnlyUploaderVideos: false,
  videoPageRemoveAllRecommendations: false,

  searchPageDarkenOnSearchFocus: true,
  searchPageBlurredOnSearchFocus: false,
  searchPageLogoColor: 'themeColor',
  searchPageLogoGlow: true,
  searchPageShowLogo: true,
  searchPageSearchBarFocusCharacter: '',
  individuallySetSearchPageWallpaper: false,
  searchPageWallpaperMode: 'buildIn',
  searchPageWallpaper: '',
  searchPageEnableWallpaperMasking: false,
  searchPageWallpaperMaskOpacity: 0,
  searchPageWallpaperBlurIntensity: 0,

  // 空名单：搜索页净化装上了但不动任何东西，等用户自己挑
  searchPurifyItems: [],
  searchBlockedTypes: [],
  searchFilterKeywords: false,
  searchFilterContent: [],
  searchFilterUser: [],
  searchFilterUid: [],

  recommendationMode: 'web',
  recommendationNoAutoSwitch: false,

  // filter setting
  disableFilterForFollowedUser: false,
  filterOutVerticalVideos: false,
  enableFilterByViewCount: false,
  filterLikeViewRatio: false,
  filterByLikeViewRatio: 5,
  filterByViewCount: 10000,
  enableFilterByDuration: false,
  filterByDuration: 3600,
  enableFilterByTitle: false,
  filterByTitle: [],
  enableFilterByUser: false,
  filterByUser: [],

  // On by default, but the lists it reads start empty, so it stays quiet until they are filled
  videoPageFilterRecommendations: true,
  videoPageFilterNumericConditions: false,

  // Off by default: the trending tab is a ranked list, not a recommendation feed, so filtering it is
  // something the user asks for rather than something to discover
  trendingFilterByTitle: false,
  trendingFilterByUser: false,
  trendingFilterByViewCount: false,
  trendingFilterByDuration: false,
  trendingFilterLikeViewRatio: false,

  followingTabShowLivestreamingVideos: false,
  followingTabFilterByDuration: false,

  homePageTabVisibilityList: [],
  alwaysShowTabsOnHomePage: false,
  useSearchPageModeOnHomePage: false,
  searchPageModeWallpaperFixed: false,

  adaptToOtherPageStyles: true,
  showTopBar: true,
  useOriginalBilibiliTopBar: false,
  useOriginalBilibiliHomepage: false,
  enableLiveTopBar: true,

  // Slacking mode (摸鱼模式)
  slackingMode: false,
  slackingLevel: 'light',
  slackingDimIntensity: 40,
  slackingVideoDimIntensity: 35,
  slackingDisguiseTitle: true,
  slackingWindowTitle: '',
  slackingShortcut: 'Alt+Q',
  slackingLevelShortcut: 'Alt+S',
  slackingHideDanmaku: true,

  // bilibili settings
  blockAds: true,
  blockTopSearchPageAds: true,
  blockVIPDanmukuStyle: true,
  cleanUrlArgument: true,
  bvToAv: false,
  legacyPlayerLoadingScreen: false,
  videoPageRememberWebFullscreen: true,
  showCommentIpLocation: true,
  showCommentGender: true,
  commentTranslateEnabled: true,
  blockCommentSection: false,
  enableCommentFilter: false,
  commentFilterOnlyAt: false,
  commentFilterGoods: false,
  commentFilterContent: [],
  commentFilterUser: [],
  commentFilterUid: [],
  commentFilterTopic: [],
  showExactCounts: true,

  // 空名单 / 关着的开关：动态页过滤装上了但一声不响，等用户自己挑要屏蔽什么
  momentsBlockedTypes: [],
  momentsBlockInvisible: false,
  momentsBlockJumpAds: false,
  momentsBlockLiveReservation: false,
  momentsBlockPromotions: false,
  momentsBlockVideos: false,
  momentsFilterKeywords: false,
  momentsFilterContent: [],
  momentsFilterUser: [],
  momentsFilterUid: [],
  momentsFilterTopic: [],

  // 直播间这几项默认开：用户点名要的那些浮窗一进直播间就该清掉
  liveCleanupItems: LIVE_CLEANUP_KEYS,
  liveRemoveWatermark: true,
  liveBlockRealNameDialog: true,
  livePauseHomepagePreview: false,
  liveBlockCarousel: true,
  liveBlockRoomFeed: true,
}

export const settings = useStorageLocal('settings', ref<Settings>(originalSettings), { mergeDefaults: true, migrate: migrateInlineWallpapers })

export type GridLayoutType = 'adaptive' | 'twoColumns' | 'oneColumn'

export const defaultGridLayout: GridLayout = { home: 'adaptive' }
export const defaultSidePanel = { home: true }

export interface GridLayout {
  home: GridLayoutType
}

export const gridLayout = useStorageLocal('gridLayout', ref<GridLayout>(defaultGridLayout), { mergeDefaults: true })

export const sidePanel = useStorageLocal('sidePanel', ref<{
  home: boolean
}>(defaultSidePanel), { mergeDefaults: true })

/**
 * Monotonic counter used to number the disguised tab titles ("report #3"), so that
 * several disguised tabs can still be told apart by the user.
 */
export const slackingTitleSeq = useStorageLocal('slackingTitleSeq', 0)

/**
 * Whether the last video page was left in web fullscreen (网页全屏). Kept apart from `settings`
 * because nobody chooses it: it is written as the player's own state changes, and read back when the
 * next video page opens. bilibili does not remember this itself — its player profile carries volume,
 * quality and danmaku preferences, but nothing about the screen mode.
 */
export const webFullscreenEntered = useStorageLocal('webFullscreenEntered', false)

/**
 * The playback speed the user last set by hand. Kept apart from `settings` for the same reason as
 * `webFullscreenEntered`: it is not a preference anybody picks, it is what the player was left at,
 * and it is only read back when "remember the speed" is on. `0` means nothing has been remembered.
 */
export const lastPlaybackRate = useStorageLocal('lastPlaybackRate', 0)
