import { beforeEach, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import {
  cleanupPlaybackRateInput,
  cleanupPlaybackRateListInput,
  formatPlaybackRate,
  hasPlaybackRateSign,
  parsePlaybackRate,
  parsePlaybackRateList,
  sanitizePlaybackRateInput,
  sanitizePlaybackRateListInput,
  setupPlaybackSpeed,
} from '~/logic/playbackSpeed'
import { lastPlaybackRate, settings } from '~/logic/storage'

vi.mock('webextension-polyfill', () => {
  const browser = {
    runtime: { id: 'test-extension-id' },
    storage: {
      local: { get: async () => ({}), set: async () => {}, remove: async () => {} },
      onChanged: { addListener: () => {} },
    },
  }
  return { default: browser, storage: browser.storage }
})

/**
 * 新版 jsdom 不再随 playbackRate 赋值派发 ratechange，真实浏览器会派发；模块里「记住速度」「倍速提示」
 * 都挂在这个事件上，这里把浏览器的行为补回来，好让赋值与真实页面上一样带上事件。
 */
{
  const native = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'playbackRate')!
  Object.defineProperty(HTMLMediaElement.prototype, 'playbackRate', {
    get: native.get,
    set(rate: number) {
      native.set!.call(this, rate)
      this.dispatchEvent(new Event('ratechange'))
    },
  })
}

/**
 * The speed settings are written against the player's real markup: the button's list is
 * `.bpx-player-ctrl-playbackrate-menu` with one `li` per speed, and the video lives in
 * `#bilibili-player`. What is checked here is that the three settings land where the user expects —
 * the default on load, the long-press speed while the key is held, and the custom list in the menu —
 * and that turning a setting back off leaves the player's own behaviour alone.
 *
 * The module keeps one interval and a rAF loop for the life of the page, so it is started once for the
 * file; starting it per test would stack loops that then act on the next test's DOM.
 */
let started = false

function ensureStarted() {
  if (started)
    return
  started = true
  setupPlaybackSpeed()
}

/** The player's own speed menu, as bilibili renders it. */
const NATIVE_RATES = [2, 1.5, 1.25, 1, 0.75, 0.5]

function mountPlayer(rates: number[] = NATIVE_RATES) {
  document.body.innerHTML = `
    <div id="bilibili-player">
      <div class="bpx-player-container" data-screen="normal">
        <video></video>
        <div class="bpx-player-ctrl-btn bpx-player-ctrl-playbackrate">
          <ul class="bpx-player-ctrl-playbackrate-menu">
            ${rates.map(rate => `<li class="bpx-player-ctrl-playbackrate-menu-item" data-value="${rate}">${rate}x</li>`).join('')}
          </ul>
        </div>
      </div>
    </div>
  `
  return {
    video: document.querySelector('video') as HTMLVideoElement,
    menu: document.querySelector('.bpx-player-ctrl-playbackrate-menu') as HTMLElement,
  }
}

function menuItems(menu: HTMLElement) {
  return Array.from(menu.querySelectorAll<HTMLElement>('.bpx-player-ctrl-playbackrate-menu-item'))
}

/** The speeds the menu actually offers: hidden entries are what the custom list took away. */
function shownRates(menu: HTMLElement) {
  return menuItems(menu)
    .filter(item => !item.hasAttribute('data-bewly-rate-hidden'))
    .map(item => Number(item.getAttribute('data-value')))
}

function press(key: string) {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
}

/** 带修饰键的一击：Ctrl+C、Alt+方向键这些都是别的快捷键。 */
function pressWith(key: string, init: KeyboardEventInit) {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init }))
}

function release(key: string) {
  window.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }))
}

// vitest 5 起每次重装假时钟都会清掉已注册的定时器；只装一次，模块自注册的扫描才能跨测试存活
vi.useFakeTimers()

beforeEach(() => {
  settings.value.videoPageDefaultPlaybackRate = ''
  settings.value.videoPageLongPressPlaybackRate = ''
  settings.value.videoPagePlaybackRateList = ''
  settings.value.videoPageDisableLongPressSpeedUp = false
  settings.value.videoPageRememberPlaybackRate = false
  settings.value.videoPageSpeedUpKeys = ['c']
  settings.value.videoPageSlowDownKeys = ['x']
  settings.value.videoPageResetSpeedKeys = ['z']
  lastPlaybackRate.value = 0
  document.body.innerHTML = ''
})

it('reads a speed, and refuses to guess at one', () => {
  expect(parsePlaybackRate('1.5')).toBe(1.5)
  expect(parsePlaybackRate(' 2x ')).toBe(2)
  expect(parsePlaybackRate('0.75')).toBe(0.75)

  // 空着表示「不动播放器」；乱写的东西同样按没写处理，别把它当成 1x
  expect(parsePlaybackRate('')).toBeNull()
  expect(parsePlaybackRate('   ')).toBeNull()
  expect(parsePlaybackRate('abc')).toBeNull()
  expect(parsePlaybackRate('0')).toBeNull()
  expect(parsePlaybackRate('-2')).toBeNull()

  // 浏览器自己认不了超出区间的速度，写下去会抛错
  expect(parsePlaybackRate('100')).toBe(16)
  expect(parsePlaybackRate('0.001')).toBe(0.0625)
})

it('reads a speed list, dropping what it cannot use', () => {
  expect(parsePlaybackRateList('0.5 1 1.5 2')).toEqual([0.5, 1, 1.5, 2])
  expect(parsePlaybackRateList('1 1.0 1.00')).toEqual([1])
  expect(parsePlaybackRateList('abc 2 x1')).toEqual([2])
  expect(parsePlaybackRateList('')).toEqual([])
  expect(parsePlaybackRateList('1 2 3 4 5 6 7 8 9 10 11 12 13')).toHaveLength(12)
})

it('writes a speed the way the player does', () => {
  expect(formatPlaybackRate(1)).toBe('1.0x')
  expect(formatPlaybackRate(1.5)).toBe('1.5x')
  expect(formatPlaybackRate(1.25)).toBe('1.25x')
  expect(formatPlaybackRate(0.75)).toBe('0.75x')
})

it('keeps a speed box to digits', () => {
  expect(sanitizePlaybackRateInput('1.5')).toBe('1.5')
  expect(sanitizePlaybackRateInput('1.5x')).toBe('1.5')
  expect(sanitizePlaybackRateInput('abc')).toBe('')
  // 粘贴进来好几段时只取第一段，别把「1.5 2」拼成 1.52
  expect(sanitizePlaybackRateInput('1.5 2')).toBe('1.5')
  // 多出来的小数点认不出，交给 parsePlaybackRate 按「没写」处理
  expect(parsePlaybackRate(sanitizePlaybackRateInput('1..5'))).toBeNull()
})

it('turns down a speed that is a sign away from usable', () => {
  expect(hasPlaybackRateSign('-2')).toBe(true)
  expect(hasPlaybackRateSign('1.5')).toBe(false)
})

it('settles a speed box on a value that will really be used', () => {
  // 0 与乱写的认不出：清空，而不是拿它当 1x
  expect(cleanupPlaybackRateInput('0')).toBe('')
  expect(cleanupPlaybackRateInput('0.')).toBe('')
  expect(cleanupPlaybackRateInput('1..5')).toBe('')
  // 超出浏览器区间：写成真正会生效的那个数，别让框里留着一个用不上的值
  expect(cleanupPlaybackRateInput('100')).toBe('16')
  expect(cleanupPlaybackRateInput('0.001')).toBe('0.0625')
  // 认得出的原样留下（写法上不做多余改写）
  expect(cleanupPlaybackRateInput('1.5')).toBe('1.5')
  expect(cleanupPlaybackRateInput('0.75')).toBe('0.75')
})

it('settles the list box the same way', () => {
  expect(cleanupPlaybackRateListInput('0.5 1 1.5 2')).toBe('0.5 1 1.5 2')
  // 0、乱写的段、重复的都收走
  expect(cleanupPlaybackRateListInput('2 0 1.5x 2')).toBe('2 1.5')
  expect(cleanupPlaybackRateListInput('abc')).toBe('')
  expect(cleanupPlaybackRateListInput('1 2 3 4 5 6 7 8 9 10 11 12 13')).toBe('1 2 3 4 5 6 7 8 9 10 11 12')
})

it('lets the list box keep its spaces', () => {
  expect(sanitizePlaybackRateListInput('0.5 1 1.5 2')).toBe('0.5 1 1.5 2')
  // 打完一个数要能接着打空格，所以尾空格留着；连着敲的空格并成一个
  expect(sanitizePlaybackRateListInput('2  1.5 ')).toBe('2 1.5 ')
  expect(sanitizePlaybackRateListInput('2, 1.5')).toBe('2 1.5')
  expect(sanitizePlaybackRateListInput('2\t1.5')).toBe('2 1.5')
  expect(sanitizePlaybackRateListInput('abc')).toBe('')
  expect(parsePlaybackRateList(sanitizePlaybackRateListInput('1.5x 2 一'))).toEqual([1.5, 2])
})

it('opens a video at the default speed', async () => {
  ensureStarted()
  settings.value.videoPageDefaultPlaybackRate = '1.5'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  expect(video.playbackRate).toBe(1.5)
})

it('leaves the speed alone when nothing is configured', async () => {
  ensureStarted()
  const { video } = mountPlayer()
  video.playbackRate = 1.25
  video.dispatchEvent(new Event('loadedmetadata'))

  await vi.advanceTimersByTimeAsync(1000)

  expect(video.playbackRate).toBe(1.25)
})

it('puts the custom list in the player\'s own menu', async () => {
  ensureStarted()
  settings.value.videoPagePlaybackRateList = '2 1 1.75'
  const { menu } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  // 列表里的三档都在，播放器多出来的那几档被收走
  expect(shownRates(menu).sort((a, b) => b - a)).toEqual([2, 1, 1.75].sort((a, b) => b - a))

  // 缺的那一档是我们补的，写法跟播放器自己的一致
  const custom = menuItems(menu).find(item => item.getAttribute('data-value') === '1.75')
  expect(custom?.textContent).toBe('1.75x')
  // 补进来的档位按大小排在原位，菜单还是一列从快到慢
  expect(shownRates(menu)).toEqual([2, 1.75, 1])
})

it('keeps the menu increasing from bottom to top however the list is written', async () => {
  ensureStarted()
  // 这份列表曾按写下的顺序插档，几档新速度全挤在同一个锚点前，菜单成了 3 4 5 2 1.5 1
  settings.value.videoPagePlaybackRateList = '1 1.5 2 3 4 5'
  const { menu } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  expect(shownRates(menu)).toEqual([5, 4, 3, 2, 1.5, 1])

  // 写成别的顺序，落进菜单还是同一副样子
  settings.value.videoPagePlaybackRateList = '3 1 5 2 4 1.5'
  await nextTick()
  expect(shownRates(menu)).toEqual([5, 4, 3, 2, 1.5, 1])
})

it('sets the speed when a custom entry is picked', async () => {
  ensureStarted()
  settings.value.videoPagePlaybackRateList = '3'
  settings.value.videoPageRememberPlaybackRate = true
  const { video, menu } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)
  menuItems(menu)[0].dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(video.playbackRate).toBe(3)
  expect(lastPlaybackRate.value).toBe(3)
  expect(menuItems(menu).find(item => item.getAttribute('data-value') === '3')?.className).toContain('bpx-state-active')
})

it('gives the player its own list back when the custom list is cleared', async () => {
  ensureStarted()
  settings.value.videoPagePlaybackRateList = '2 1'
  const { menu } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)
  expect(shownRates(menu)).toEqual([2, 1])

  settings.value.videoPagePlaybackRateList = ''
  await nextTick()
  await vi.advanceTimersByTimeAsync(1000)

  expect(shownRates(menu)).toEqual(NATIVE_RATES)
  expect(menuItems(menu).every(item => !item.hasAttribute('data-bewly-rate-item'))).toBe(true)
})

it('holds the configured speed while the right arrow key is down', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)
  video.playbackRate = 1

  press('ArrowRight')
  // B 站自己的长按是 3x，这里要能盖回去
  video.playbackRate = 3
  await vi.advanceTimersByTimeAsync(300)
  expect(video.playbackRate).toBe(0.75)

  release('ArrowRight')
  expect(video.playbackRate).toBe(1)
})

it('leaves a tapped key alone', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)
  video.playbackRate = 1

  // 点一下右方向键是快进 5 秒，不是长按：这一下不该把速度拨到 0.75
  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(100)
  expect(video.playbackRate).toBe(1)
  release('ArrowRight')
  expect(video.playbackRate).toBe(1)

  // 松手之后判定时间也过去了，不能事后才把那一档按上去
  await vi.advanceTimersByTimeAsync(1000)
  expect(video.playbackRate).toBe(1)
})

it('leaves the speed alone when the arrow key comes from a field in a shadow root', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  // 设置界面挂在 shadow root 里：事件走到 window 这一层，target 只是宿主元素，真实目标要看 composedPath
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = host.attachShadow({ mode: 'open' })
  root.innerHTML = '<input type="text">'
  const field = root.querySelector('input') as HTMLInputElement

  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, composed: true }))
  await vi.advanceTimersByTimeAsync(400)

  expect(video.playbackRate).toBe(1)
})

it('comes back to the speed the user picked, not to bilibili\'s 3x', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(3000)
  // 用户自己挑到 1.25
  video.playbackRate = 1.25
  video.dispatchEvent(new Event('ratechange'))

  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(300)
  expect(video.playbackRate).toBe(0.75)

  // B 站自己的长按倍速也是往 playbackRate 上写 3x，松手后不能以它为准
  video.playbackRate = 3
  video.dispatchEvent(new Event('ratechange'))
  await vi.advanceTimersByTimeAsync(100)
  release('ArrowRight')
  expect(video.playbackRate).toBe(1.25)
})

it('does not remember bilibili\'s own long-press speed', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  settings.value.videoPageRememberPlaybackRate = true
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(3000)
  video.playbackRate = 1.25
  video.dispatchEvent(new Event('ratechange'))
  expect(lastPlaybackRate.value).toBe(1.25)

  // 长按期间播放器写的 3x 不是用户挑的偏好，别记下来当下一支视频的进场速度
  press('ArrowRight')
  video.playbackRate = 3
  video.dispatchEvent(new Event('ratechange'))
  await vi.advanceTimersByTimeAsync(300)
  release('ArrowRight')

  expect(lastPlaybackRate.value).toBe(1.25)
})

it('does not remember the speed-up bilibili writes while the key is held', async () => {
  ensureStarted()
  settings.value.videoPageRememberPlaybackRate = true
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(3000)
  video.playbackRate = 1.5
  video.dispatchEvent(new Event('ratechange'))
  expect(lastPlaybackRate.value).toBe(1.5)

  // 没配长按速度：按住 Right 就是 B 站自己的长按快进，写进来的 3x 不该变成下一支视频的速度
  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(500)
  video.playbackRate = 3
  video.dispatchEvent(new Event('ratechange'))
  release('ArrowRight')

  expect(lastPlaybackRate.value).toBe(1.5)
})

it('undoes the long-press speed if the player writes it back after release', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(3000)
  video.playbackRate = 1.25
  await vi.advanceTimersByTimeAsync(50)

  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(300)
  expect(video.playbackRate).toBe(0.75)

  release('ArrowRight')
  expect(video.playbackRate).toBe(1.25)

  // 播放器记的可能是按住时那一档，松手后当成新速度写回来——那不是用户挑的
  video.playbackRate = 0.75
  await vi.advanceTimersByTimeAsync(50)
  expect(video.playbackRate).toBe(1.25)
})

it('does not leave the long-press speed on the next video', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)
  video.playbackRate = 1

  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(300)
  expect(video.playbackRate).toBe(0.75)

  // 视频播完，自动连播把下一支挂上来：换源不会把 playbackRate 归位，元素上还是长按那一档
  video.dispatchEvent(new Event('loadedmetadata'))
  release('ArrowRight')

  // 松手要回到长按之前那一档，而不是把长按那一档留给下一支视频
  expect(video.playbackRate).toBe(1)
})

it('does not remember the long-press speed a video change brings along', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '3'
  settings.value.videoPageRememberPlaybackRate = true
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(3000)
  video.playbackRate = 1.25
  video.dispatchEvent(new Event('ratechange'))
  expect(lastPlaybackRate.value).toBe(1.25)

  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(300)
  expect(video.playbackRate).toBe(3)

  // 播完自动连播：换的是同一支 <video> 上的源，长按循环写过的那一档还挂在上面，
  // 方向键也还按着——B 站自己接着写它记着的那一档，但不能让它变成下一支视频的进场速度
  video.dispatchEvent(new Event('loadedmetadata'))
  await vi.advanceTimersByTimeAsync(3000)
  video.playbackRate = 3
  video.dispatchEvent(new Event('ratechange'))

  release('ArrowRight')

  expect(video.playbackRate).toBe(1.25)
  expect(lastPlaybackRate.value).toBe(1.25)
})

it('keeps the long press applying to the video under the key', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '3'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)
  video.playbackRate = 1

  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(300)
  expect(video.playbackRate).toBe(3)

  // 还按着的时候换视频：长按接着算在新视频上，松手才回到新视频的基准速度
  video.dispatchEvent(new Event('loadedmetadata'))
  await vi.advanceTimersByTimeAsync(100)
  expect(video.playbackRate).toBe(3)

  release('ArrowRight')
  expect(video.playbackRate).toBe(1)
})

it('puts the long-press speed back however late the player writes it back', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(3000)
  video.playbackRate = 1.25
  video.dispatchEvent(new Event('ratechange'))

  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(300)
  release('ArrowRight')
  expect(video.playbackRate).toBe(1.25)

  // 换视频后加载得慢：播放器把长按那一档当成这一集的速度写回来时，离松手已经很远了。
  // 那也是回声，不能让这一集停在长按那一档
  await vi.advanceTimersByTimeAsync(3000)
  video.playbackRate = 0.75
  video.dispatchEvent(new Event('ratechange'))
  expect(video.playbackRate).toBe(1.25)
})

it('does not let the written-back long-press speed become the remembered one', async () => {
  ensureStarted()
  // 4 不与前面用例里用户挑过的档重合：那一档只有长按碰过
  settings.value.videoPageLongPressPlaybackRate = '4'
  settings.value.videoPageRememberPlaybackRate = true
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(3000)
  video.playbackRate = 1.25
  video.dispatchEvent(new Event('ratechange'))
  expect(lastPlaybackRate.value).toBe(1.25)

  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(300)
  // 播完自动连播，方向键还按着：长按接着算在下一支视频上
  video.dispatchEvent(new Event('loadedmetadata'))
  release('ArrowRight')

  // 安顿期早过了播放器才把长按那一档写回来：拨回去，也别记成用户挑的偏好，
  // 否则之后的每一支视频开场就是那一档
  await vi.advanceTimersByTimeAsync(3000)
  video.playbackRate = 4
  video.dispatchEvent(new Event('ratechange'))

  expect(video.playbackRate).toBe(1.25)
  expect(lastPlaybackRate.value).toBe(1.25)
})

it('does not start the next video at the speed the player carried over', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)
  video.playbackRate = 1
  video.dispatchEvent(new Event('loadedmetadata'))

  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(300)
  expect(video.playbackRate).toBe(0.75)

  // 播放器把长按那一档当成「当前速度」带进下一支视频：新的 <video> 一挂上来就是那一档
  document.body.innerHTML = '<div id="bilibili-player"><div class="bpx-player-container"><video></video></div></div>'
  const next = document.querySelector('video') as HTMLVideoElement
  next.playbackRate = 0.75

  release('ArrowRight')
  await vi.advanceTimersByTimeAsync(1000)

  expect(next.playbackRate).toBe(1)
})

it('keeps the speed the user picked even when it is also the long-press speed', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '2'
  const { video, menu } = mountPlayer()

  await vi.advanceTimersByTimeAsync(3000)
  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(300)
  release('ArrowRight')
  expect(video.playbackRate).toBe(1)

  // 长按那一档 2x 也在播放器自带的阶梯上：点它算用户挑的，不是长按的回声
  menuItems(menu)[0].dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(video.playbackRate).toBe(2)

  // 下一支视频：播放器把它记着的「当前速度」写到新的 <video> 上——这一档是用户挑的，照旧认
  document.body.innerHTML = '<div id="bilibili-player"><div class="bpx-player-container"><video></video></div></div>'
  const next = document.querySelector('video') as HTMLVideoElement
  await vi.advanceTimersByTimeAsync(1000)
  next.playbackRate = 2
  next.dispatchEvent(new Event('ratechange'))

  expect(next.playbackRate).toBe(2)
})

it('puts the long-press speed back when the player restores it on the next episode', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)
  video.playbackRate = 1
  video.dispatchEvent(new Event('loadedmetadata'))

  // 这一集里长按过一次，早就松手了
  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(300)
  release('ArrowRight')
  expect(video.playbackRate).toBe(1)

  // 看了一会儿，切到下一集。播放器把它在长按里记下的那一档当成「当前速度」写回来——
  // 这时候谁也没按着方向键，但不能让这一集就从那一档开始
  await vi.advanceTimersByTimeAsync(5000)
  video.dispatchEvent(new Event('loadedmetadata'))
  video.playbackRate = 0.75
  video.dispatchEvent(new Event('ratechange'))

  expect(video.playbackRate).toBe(1)
})

it('lets go the moment the long-press setting changes', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)
  press('ArrowRight')
  await vi.advanceTimersByTimeAsync(300)
  expect(video.playbackRate).toBe(0.75)

  // 改回默认（留空）：当场放开，不用等松手
  settings.value.videoPageLongPressPlaybackRate = ''
  await nextTick()
  expect(video.playbackRate).toBe(1)

  release('ArrowRight')
})

it('keeps the normal speed when long-press speed-up is forbidden', async () => {
  ensureStarted()
  settings.value.videoPageDisableLongPressSpeedUp = true
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(3000)
  video.playbackRate = 1.25
  video.dispatchEvent(new Event('ratechange'))

  press('ArrowRight')
  video.playbackRate = 3
  await vi.advanceTimersByTimeAsync(300)

  expect(video.playbackRate).toBe(1.25)

  release('ArrowRight')
  expect(video.playbackRate).toBe(1.25)
})

it('leaves long-press alone when neither setting is on', async () => {
  ensureStarted()
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)
  video.playbackRate = 1

  press('ArrowRight')
  video.playbackRate = 3
  await vi.advanceTimersByTimeAsync(100)

  expect(video.playbackRate).toBe(3)
  release('ArrowRight')
})

it('steps through the rates with the shortcut keys and reports the change', async () => {
  ensureStarted()
  settings.value.videoPagePlaybackRateList = '0.5 1 1.5 2'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  press('c')
  expect(video.playbackRate).toBe(1.5)
  press('c')
  expect(video.playbackRate).toBe(2)
  // 已经是最快一档：再按不动，也不多报一声
  press('c')
  expect(video.playbackRate).toBe(2)

  press('x')
  expect(video.playbackRate).toBe(1.5)
  press('z')
  expect(video.playbackRate).toBe(1)

  // 提示挂在播放器左上角，报的是最近调到的那一档，一「会」后收起
  const hint = document.getElementById('bewly-rate-hint') as HTMLElement
  expect(hint.textContent).toBe('（播放速度：1倍）')
  expect(hint.style.opacity).toBe('1')
  expect(hint.parentElement).toBe(document.querySelector('.bpx-player-container'))
  await vi.advanceTimersByTimeAsync(1600)
  expect(hint.style.opacity).toBe('0')
})

it('walks the player\'s own ladder when the list is empty', async () => {
  ensureStarted()
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  press('c')
  expect(video.playbackRate).toBe(1.25)
  press('x')
  expect(video.playbackRate).toBe(1)
})

it('follows the key bindings the user wrote', async () => {
  ensureStarted()
  settings.value.videoPageSpeedUpKeys = ['d', 'e']
  settings.value.videoPageSlowDownKeys = ['a']
  settings.value.videoPageResetSpeedKeys = ['w']
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  press('d')
  expect(video.playbackRate).toBe(1.25)
  press('e')
  expect(video.playbackRate).toBe(1.5)
  // c 已经不在绑定里了
  press('c')
  expect(video.playbackRate).toBe(1.5)
  press('a')
  expect(video.playbackRate).toBe(1.25)
  press('w')
  expect(video.playbackRate).toBe(1)
})

it('does not step several rates for one held key', async () => {
  ensureStarted()
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', repeat: true, bubbles: true }))
  expect(video.playbackRate).toBe(1)
})

it('does not take combination keys for the speed shortcuts', async () => {
  ensureStarted()
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  // Ctrl+C 复制、Ctrl+X 剪切、Ctrl+Z 撤销：在页面上做这些事不该顺手把速度改了
  pressWith('c', { ctrlKey: true })
  expect(video.playbackRate).toBe(1)
  pressWith('x', { ctrlKey: true })
  expect(video.playbackRate).toBe(1)
  pressWith('z', { ctrlKey: true })
  expect(video.playbackRate).toBe(1)

  // 别的修饰键与别的组合同样不接
  pressWith('c', { altKey: true })
  expect(video.playbackRate).toBe(1)
  pressWith('x', { metaKey: true })
  expect(video.playbackRate).toBe(1)
  pressWith('z', { shiftKey: true })
  expect(video.playbackRate).toBe(1)

  // 单键照旧
  press('c')
  expect(video.playbackRate).toBe(1.25)
})

it('does not start the long press from a modified arrow key', async () => {
  ensureStarted()
  settings.value.videoPageLongPressPlaybackRate = '0.75'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  // Alt+左右是浏览器自己的前进后退，不是长按倍速
  pressWith('ArrowRight', { altKey: true })
  await vi.advanceTimersByTimeAsync(400)
  expect(video.playbackRate).toBe(1)

  release('ArrowRight')
})

it('stays quiet about the speed the page opens at', async () => {
  ensureStarted()
  settings.value.videoPageDefaultPlaybackRate = '1.5'
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  expect(video.playbackRate).toBe(1.5)
  // 进场的那一档不是「调节」，左上角不该先弹一声
  expect(document.getElementById('bewly-rate-hint')).toBeNull()
})

it('keeps the shortcuts out of the fields the user is typing into', async () => {
  ensureStarted()
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)

  const field = document.createElement('input')
  document.body.appendChild(field)
  field.focus()
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true }))

  expect(video.playbackRate).toBe(1)
})

it('remembers the speed the user picks, and opens the next video at it', async () => {
  ensureStarted()
  settings.value.videoPageRememberPlaybackRate = true
  const { video, menu } = mountPlayer()

  // 播放器刚把视频安顿好的那一小段里写进来的速度不算用户挑的，所以等到它安静下来
  await vi.advanceTimersByTimeAsync(3000)
  // 用户从播放器自己的菜单里挑了一档
  video.playbackRate = 1.25
  video.dispatchEvent(new Event('ratechange'))
  expect(lastPlaybackRate.value).toBe(1.25)

  // 下一个视频（换个 <video> 元素）开场就用这个速度
  document.body.innerHTML = '<div id="bilibili-player"><video></video></div>'
  const next = document.querySelector('video') as HTMLVideoElement
  await vi.advanceTimersByTimeAsync(1000)

  expect(next.playbackRate).toBe(1.25)
  expect(menu.isConnected).toBe(false)
})

it('does not remember what the player writes while it is settling', async () => {
  ensureStarted()
  settings.value.videoPageRememberPlaybackRate = true
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(1000)
  // 播放器自己把速度归到 1x，这不是用户挑的
  video.playbackRate = 1
  video.dispatchEvent(new Event('ratechange'))

  expect(lastPlaybackRate.value).toBe(0)
})

it('does not remember the speed when the switch is off', async () => {
  ensureStarted()
  const { video } = mountPlayer()

  await vi.advanceTimersByTimeAsync(3000)
  video.playbackRate = 1.25
  video.dispatchEvent(new Event('ratechange'))

  expect(lastPlaybackRate.value).toBe(0)
})
