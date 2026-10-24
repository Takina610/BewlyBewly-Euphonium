import { runInThisContext } from 'node:vm'

import { afterEach, expect, it, vi } from 'vitest'

import injectSource from '~/inject/index.js?raw'
import { COMMENT_GENDER_ATTR } from '~/logic/commentGender'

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
 * The comment section's per-reply metadata is unreachable from a content script: the comment components
 * are lit elements that keep the reply data on a page-owned JS property, and an isolated world cannot
 * see custom-element instance properties. So the reading and the DOM work both live in the main-world
 * inject script, which the content script can only tell one thing — the switch on `<html>`.
 *
 * There is no way to unit-test that script by importing it (it is copied verbatim into the extension
 * as a classic script), so this evaluates its source in the jsdom page and looks at the DOM it leaves
 * behind. The structure below is the one bilibili's own comment bundle renders (verified against
 * `bili-comments.<hash>.js`): `bili-comments` → `#feed` → `bili-comment-thread-renderer` → `#comment` →
 * `bili-comment-renderer` → `#footer` → `bili-comment-action-buttons-renderer` → `#pubdate`, with
 * sub-replies one `bili-comment-replies-renderer` deeper.
 *
 * The IP location is rendered by the upstream hook that wraps the action-buttons component's own
 * `update()` — driven by `customElements.define` — while the gender keeps riding this fork's walker.
 */
const GENDER_CLASS = 'bewly-comment-gender'
const LOCATION_ID = 'bewly-ip-location'
const ACTION_BUTTONS_TAG = 'bili-comment-action-buttons-renderer'

interface Tree {
  actions: HTMLElement
  subActions: HTMLElement
}

let host: HTMLElement | undefined

afterEach(() => {
  document.documentElement.removeAttribute(COMMENT_GENDER_ATTR)
  host?.remove()
  host = undefined
})

function createElement(name: string, props: Record<string, unknown> = {}): HTMLElement {
  const node = document.createElement(name)
  Object.assign(node, props)
  return node
}

function shadowOf(element: HTMLElement): ShadowRoot {
  return element.attachShadow({ mode: 'open' })
}

function replyData(location: string, sex = '') {
  return { rpid: 1, reply_control: { location }, member: { sex } }
}

/** Builds the comment tree, returns nothing about it but the two action-button shadow hosts. */
function renderCommentTree(): Tree {
  host = document.createElement('div')
  host.id = 'commentapp'
  document.body.appendChild(host)

  const comments = createElement('bili-comments')
  host.appendChild(comments)
  const commentsRoot = shadowOf(comments)

  const feed = createElement('div', { id: 'feed' })
  commentsRoot.appendChild(feed)

  const thread = createElement('bili-comment-thread-renderer', { data: replyData('IP属地：上海') })
  feed.appendChild(thread)
  const threadRoot = shadowOf(thread)

  const comment = createElement('bili-comment-renderer', { id: 'comment', data: replyData('IP属地：上海') })
  threadRoot.appendChild(comment)
  const commentRoot = shadowOf(comment)
  const footer = createElement('div', { id: 'footer' })
  commentRoot.appendChild(footer)

  const actions = createElement(ACTION_BUTTONS_TAG, { data: replyData('IP属地：上海') })
  footer.appendChild(actions)
  const actionsRoot = shadowOf(actions)
  const pubdate = createElement('div', { id: 'pubdate' })
  pubdate.textContent = '3天前'
  actionsRoot.appendChild(pubdate)
  actionsRoot.appendChild(createElement('div', { id: 'like' }))

  const replies = createElement('bili-comment-replies-renderer')
  threadRoot.appendChild(replies)
  const repliesRoot = shadowOf(replies)
  const expanderContents = createElement('div', { id: 'expander-contents' })
  repliesRoot.appendChild(expanderContents)

  const subReply = createElement('bili-comment-reply-renderer', { data: replyData('IP属地：广东') })
  expanderContents.appendChild(subReply)
  const subReplyRoot = shadowOf(subReply)
  const subActions = createElement(ACTION_BUTTONS_TAG, { data: replyData('IP属地：广东') })
  subReplyRoot.appendChild(subActions)
  shadowOf(subActions).appendChild(createElement('div', { id: 'pubdate' }))

  return { actions, subActions }
}

/** Runs the inject script against the current page, exactly as the browser runs it in the page. */
function startInject(): void {
  // jsdom has no Clipboard API, and the script's URL cleaner patches it on the way in
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async () => {} },
  })

  // As a classic script, exactly as the browser runs it in the page. Wrapped in a scope of its own
  // because this global outlives the test, and the script declares top-level names.
  runInThisContext(`;(() => {\n${injectSource}\n})()`)
}

function turnGender(on: boolean): void {
  document.documentElement.setAttribute(COMMENT_GENDER_ATTR, String(on))
}

const settle = () => new Promise(resolve => setTimeout(resolve, 50))

/**
 * Gender rides along with the location: same place, same styling, same switch channel. It is its own
 * switch, so the two have to be able to stand alone — including the case where gender is shown while
 * the location is not, where it takes the location's place behind the timestamp.
 *
 * 「保密」照实显示：它在评论里是多数派，藏掉的话看着就像这儿没生效。
 */
it('shows the gender behind the location, private included', async () => {
  const { actions } = renderCommentTree()
  startInject()

  // 这一条的数据里有性别
  const withSex = createElement(ACTION_BUTTONS_TAG, { data: replyData('IP属地：上海', '女') })
  const withSexRoot = shadowOf(withSex)
  const pubdate = createElement('div', { id: 'pubdate' })
  withSexRoot.appendChild(pubdate)
  actions.parentElement!.appendChild(withSex)

  turnGender(true)
  await settle()

  const gender = withSexRoot.querySelector(`.${GENDER_CLASS}`)
  expect(gender?.textContent).toBe('女')
  expect(gender?.previousElementSibling?.id).toBe('pubdate')
  // `--text3` is the colour the component itself gives its secondary text
  expect(gender?.getAttribute('style')).toContain('var(--text3')

  // 没公开性别的也显示，评论里这一种最多
  const privateOne = createElement(ACTION_BUTTONS_TAG, { data: replyData('IP属地：北京', '保密') })
  const privateRoot = shadowOf(privateOne)
  privateRoot.appendChild(createElement('div', { id: 'pubdate' }))
  actions.parentElement!.appendChild(privateOne)
  await settle()
  expect(privateRoot.querySelector(`.${GENDER_CLASS}`)?.textContent).toBe('保密')
})

it('lines up behind the location node when the upstream hook has placed one', async () => {
  const { actions } = renderCommentTree()
  startInject()
  turnGender(true)
  await settle()

  const withSex = createElement(ACTION_BUTTONS_TAG, { data: replyData('IP属地：上海', '男') })
  const withSexRoot = shadowOf(withSex)
  const pubdate = createElement('div', { id: 'pubdate' })
  withSexRoot.appendChild(pubdate)
  // 上游的 update 钩子插出来的属地节点
  const locationEl = createElement('div', { id: LOCATION_ID })
  locationEl.textContent = 'IP属地：上海'
  pubdate.after(locationEl)
  actions.parentElement!.appendChild(withSex)
  await settle()

  const gender = withSexRoot.querySelector(`.${GENDER_CLASS}`)
  expect(gender?.textContent).toBe('男')
  // 属地在时间后面，性别排属地的后面
  expect(gender?.previousElementSibling?.id).toBe(LOCATION_ID)
})

it('stays out of the comment section while the switch is off', async () => {
  const { actions } = renderCommentTree()
  startInject()
  await settle()

  expect(actions.shadowRoot!.querySelector(`.${GENDER_CLASS}`)).toBeNull()

  turnGender(true)
  await settle()
  expect(actions.shadowRoot!.querySelector(`.${GENDER_CLASS}`)).toBeNull()

  // 换一条有性别的：开关开了它就该出现
  const withSex = createElement(ACTION_BUTTONS_TAG, { data: replyData('IP属地：上海', '女') })
  const withSexRoot = shadowOf(withSex)
  withSexRoot.appendChild(createElement('div', { id: 'pubdate' }))
  actions.parentElement!.appendChild(withSex)
  await settle()
  expect(withSexRoot.querySelector(`.${GENDER_CLASS}`)?.textContent).toBe('女')

  turnGender(false)
  await settle()
  expect(withSexRoot.querySelector(`.${GENDER_CLASS}`)).toBeNull()
})

it('picks up comments that load later, and leaves the ones without a gender', async () => {
  const { actions } = renderCommentTree()
  startInject()
  turnGender(true)
  await settle()

  // A comment without a gender in its reply data gets nothing — and adds nothing downstream
  const bare = createElement(ACTION_BUTTONS_TAG, { data: replyData('IP属地：北京', '') })
  const bareRoot = shadowOf(bare)
  bareRoot.appendChild(createElement('div', { id: 'pubdate' }))
  actions.parentElement!.appendChild(bare)
  await settle()

  expect(bareRoot.querySelector(`.${GENDER_CLASS}`)).toBeNull()
  expect(actions.shadowRoot!.querySelectorAll(`.${GENDER_CLASS}`).length).toBe(0)

  // Comments that arrive later (paging, newly posted) must show up without the switch being touched
  const late = createElement(ACTION_BUTTONS_TAG, { data: replyData('IP属地：北京', '女') })
  const lateRoot = shadowOf(late)
  lateRoot.appendChild(createElement('div', { id: 'pubdate' }))
  actions.parentElement!.appendChild(late)
  await settle()

  expect(lateRoot.querySelector(`.${GENDER_CLASS}`)?.textContent).toBe('女')

  // lit attaches the shadow root when the element is constructed and fills it a microtask later, so a
  // comment can be discovered while its shadow root is still empty. That tree layer still has to be
  // watched, otherwise everything rendered into it from then on goes unnoticed.
  const pending = createElement(ACTION_BUTTONS_TAG, { data: replyData('IP属地：四川', '男') })
  const pendingRoot = shadowOf(pending)
  actions.parentElement!.appendChild(pending)
  await settle()
  expect(pendingRoot.querySelector(`.${GENDER_CLASS}`)).toBeNull()

  pendingRoot.appendChild(createElement('div', { id: 'pubdate' }))
  await settle()
  expect(pendingRoot.querySelector(`.${GENDER_CLASS}`)?.textContent).toBe('男')
})

/**
 * The IP location itself is the upstream feature: the hook wraps the action-buttons component's
 * `update()` through `customElements.define`, so it only fires for a real custom element — that is
 * what gets defined here.
 */
it('renders the IP location from the reply data on every update', async () => {
  startInject()

  class FakeActionButtons extends HTMLElement {
    data: unknown
    update(): void {}
  }
  customElements.define(ACTION_BUTTONS_TAG, FakeActionButtons)

  const el = new FakeActionButtons()
  const root = shadowOf(el)
  root.appendChild(createElement('div', { id: 'pubdate' }))
  host = el
  document.body.appendChild(el)

  el.data = replyData('IP属地：上海')
  el.update()
  const location = root.querySelector(`#${LOCATION_ID}`)
  expect(location?.textContent).toBe('IP属地：上海')
  // Right behind the comment's timestamp, and shown only while the CSS variable is set
  expect(location?.previousElementSibling?.id).toBe('pubdate')
  expect(location?.getAttribute('style')).toContain('--bew-comment-ip-location-display')

  // A reply without a location in its data loses the node on its next update
  el.data = replyData('')
  el.update()
  expect(root.querySelector(`#${LOCATION_ID}`)).toBeNull()
})
