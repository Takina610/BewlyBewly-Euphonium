import { afterEach, beforeEach, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
})

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class {
    private active = true
    constructor(private callback: (entries: { isIntersecting: boolean }[]) => void) {}
    observe() {
      queueMicrotask(() => {
        if (this.active)
          this.callback([{ isIntersecting: true }])
      })
    }

    disconnect() {
      this.active = false
    }
  })
})
