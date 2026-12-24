'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect } from 'react'

/**
 * All scroll-driven motion for a page. The server renders complete, readable HTML;
 * this component only enhances it, and does nothing under prefers-reduced-motion
 * except the progress bar.
 */

let navigatedByMotion = false
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const ease = (t: number) => 1 - Math.pow(1 - t, 3)
// Project pages are dynamic, so a default prefetch fetches almost nothing and the hand-over waits on the server.
const FULL = { kind: 'full' } as Parameters<ReturnType<typeof useRouter>['prefetch']>[1]

export function Motion() {
  const router = useRouter()

  /* ---------- arrival: before the first paint, or the title shows in place and then jumps into its rise ---------- */
  useLayoutEffect(() => {
    document.querySelectorAll('.fly').forEach((f) => {
      f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 }).finished.then(() => f.remove())
    })
    if (!navigatedByMotion) return
    navigatedByMotion = false
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelector('[data-site]')?.classList.add('arrived')
    document.querySelector<HTMLElement>('#pt')?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const hoverable = matchMedia('(hover: hover) and (pointer: fine)').matches
    const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)
    const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)]

    const site = $('[data-site]')!
    const bar = $('[data-bar]')
    let busy = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let lastP = 0

    // hidden ones (display: none, e.g. the hero video on a portrait screen) stay unloaded: they have preload="none"
    if (!reduce)
      $$<HTMLVideoElement>('video[data-autoplay]').forEach((v) => {
        if (getComputedStyle(v).display !== 'none') v.play().catch(() => {})
      })

    const go = (href: string) => {
      if (busy) return
      busy = true
      navigatedByMotion = true
      router.push(href)
    }

    /* ---------- home: index rows ---------- */
    const rows = $('[data-rows]')
    const peek = $('[data-peek]')
    const base = { bg: site.dataset.bg!, ink: site.dataset.ink!, acc: site.dataset.acc!, accSm: site.dataset.accSm!, accLg: site.dataset.accLg! }
    let ixOn: number | null = null
    type Pal = { bg: string; ink: string; acc: string; accSm?: string; accLg?: string }
    /** Resting colours of the index: the site's, or (after a category filter) the first shown project's. */
    let rest: Pal = base
    let painted: Pal | null = null
    const paint = (c: Pal) => {
      if (c === painted) return
      painted = c
      site.style.setProperty('--p-bg', c.bg)
      site.style.setProperty('--p-ink', c.ink)
      site.style.setProperty('--p-acc', c.acc)
      site.style.setProperty('--p-acc-sm', c.accSm || c.acc)
      site.style.setProperty('--p-acc-lg', c.accLg || c.acc)
      site.style.setProperty('--p-soft', c.ink + '26')
    }
    const rowEls = rows ? $$<HTMLAnchorElement>('[data-rows] .row') : []
    const rowOf = (i: number) => rowEls.find((r) => Number(r.dataset.i) === i)!
    const palOf = (r: HTMLAnchorElement): Pal => ({ bg: r.dataset.bg!, ink: r.dataset.ink!, acc: r.dataset.acc!, accSm: r.dataset.accSm, accLg: r.dataset.accLg })
    const ixEl = $('[data-ix]')
    const ixInView = () => {
      if (!ixEl) return false
      const r = ixEl.getBoundingClientRect()
      return r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5
    }
    /** CategoryFilter announces a new filter: the index takes the colours of the first project it now shows. */
    const onFilter = (e: Event) => {
      const id = (e as CustomEvent<string>).detail
      const first = id === 'all' ? undefined : rowEls.find((a) => a.offsetParent)
      rest = first ? palOf(first) : base
      // a highlighted row may now be hidden: drop it, and on touch let the scroll logic pick the nearest shown row again
      if (ixOn !== null && !rowOf(ixOn).offsetParent) setIx(null)
      if (ixOn === null) paint(ixInView() ? rest : base)
      if (!hoverable) requestAnimationFrame(() => update())
    }
    addEventListener('mm:filter', onFilter)
    /** A highlighted row is the likely next click: fetch its page and start its hero image (on touch there is no peek to load it). */
    const warm = (i: number) => {
      router.prefetch(rowOf(i).getAttribute('href')!, FULL)
      $(`[data-visual-for="${i}"]`)?.querySelectorAll('img[loading="lazy"]').forEach((img) => img.setAttribute('loading', 'eager'))
    }
    const setIx = (i: number | null) => {
      if (i === ixOn || !rows) return
      ixOn = i
      rows.classList.toggle('has-on', i !== null)
      rowEls.forEach((r) => r.classList.toggle('on', Number(r.dataset.i) === i))
      if (i === null) return paint(ixInView() ? rest : base)
      warm(i)
      paint(palOf(rowOf(i)))
    }
    const visualFor = (i: number) => {
      const src = $(`[data-visual-for="${i}"]`)
      const v = src?.firstElementChild?.cloneNode(true) as HTMLElement | undefined
      return v
    }
    const expand = (i: number, href: string, rect: DOMRect) => {
      const v = visualFor(i)
      if (reduce || !v) return go(href)
      const fly = document.createElement('div')
      fly.className = 'fly'
      fly.appendChild(v)
      document.body.appendChild(fly)
      peek?.classList.remove('show')
      flyTo(fly, rect, 14).then(() => go(href))
    }

    /** Where a project page's hero sits, as styles.css draws it: full screen, or 68svh (min 440px) on phones. The fly-in
     *  lands exactly there, so arriving on the page is not a jump. */
    const heroBox = () => {
      if (!matchMedia('(max-width: 720px)').matches) return innerHeight
      // measure 68svh itself: on phones it differs from innerHeight while the browser bars come and go
      const probe = document.createElement('div')
      probe.style.cssText = 'position:absolute;visibility:hidden;height:68svh;min-height:440px'
      document.body.appendChild(probe)
      const h = probe.offsetHeight
      probe.remove()
      return h
    }
    const flyTo = (fly: HTMLElement, rect: DOMRect, radius: number) => {
      const h = Math.min(heroBox(), innerHeight)
      // the box starts tall enough to hold the card (it may sit below the hero line) and ends at the hero's height
      const h0 = Math.max(h, Math.ceil(rect.bottom))
      fly.style.bottom = 'auto'
      fly.style.height = `${h}px`
      const from = `inset(${rect.top}px ${innerWidth - rect.right}px ${h0 - rect.bottom}px ${rect.left}px round ${radius}px)`
      return fly.animate([{ clipPath: from, height: `${h0}px` }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', height: `${h}px` }], {
        duration: 800,
        easing: 'cubic-bezier(.75,0,.2,1)',
        fill: 'forwards',
      }).finished
    }

    /* ---------- project page: "next project" card (Settings → nextMode = card) ---------- */
    const card = $('[data-next-card]')
    if (card) router.prefetch(card.dataset.nextCard!, FULL)
    const onCardClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('[data-fly]')
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return
      const media = a.querySelector<HTMLElement>('.nc-media')
      const v = media?.querySelector('.visual')?.cloneNode(true) as HTMLElement | undefined
      if (v) v.style.translate = '' // the card's inner drift does not belong on the full-screen picture
      e.preventDefault()
      if (reduce || !media || !v) return go(a.getAttribute('href')!)
      const rect = media.getBoundingClientRect()
      const fly = document.createElement('div')
      fly.className = 'fly'
      fly.appendChild(v)
      document.body.appendChild(fly)
      flyTo(fly, rect, 22).then(() => go(a.getAttribute('href')!))
    }
    card?.addEventListener('click', onCardClick)

    let mx = 0, my = 0, px = 0, py = 0, raf = 0
    /** Where the picture sits for row i: beside the project's name, on its right (RTL: before it), vertically centred
     *  on the row; where there is no room there, on the name's other side. It does not follow the cursor. */
    const peekSpot = (i: number) => {
      const name = rowOf(i).querySelector<HTMLElement>('.rn') ?? rowOf(i)
      const r = name.getBoundingClientRect()
      const w = peek!.offsetWidth
      const gap = 28
      mx = r.right + gap + w / 2 + w / 2 <= innerWidth - 8 ? r.right + gap + w / 2 : r.left - gap - w / 2
      my = r.top + r.height / 2
    }
    // the picture glides to its spot (from row to row), then rests
    const peekLoop = () => {
      if (!peek) return
      px += (mx - px) * 0.16
      py += (my - py) * 0.16
      peek.style.transform = `translate3d(${px - peek.offsetWidth / 2}px, ${py - peek.offsetHeight / 2}px, 0)`
      const moving = Math.abs(mx - px) + Math.abs(my - py) > 0.3
      raf = moving ? requestAnimationFrame(peekLoop) : 0
    }
    const onRowClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('.row')
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      const usePeek = hoverable && peek?.classList.contains('show')
      expand(Number(a.dataset.i), a.getAttribute('href')!, (usePeek ? peek! : a).getBoundingClientRect())
    }
    const onMove = () => {}
    const onOver = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('.row')
      if (!a) return
      const i = Number(a.dataset.i)
      // the row stays lit and the others dim whether or not the floating picture is on the page
      if (!peek || !hoverable) return setIx(i)
      // the project's main picture appears beside its name (the same Visual the click then grows to full screen)
      if (ixOn !== i) {
        const v = visualFor(i)
        if (v) peek.replaceChildren(v)
      }
      setIx(i)
      peekSpot(i)
      if (!peek.classList.contains('show')) {
        px = mx
        py = my
        peek.style.transform = `translate3d(${px - peek.offsetWidth / 2}px, ${py - peek.offsetHeight / 2}px, 0)`
        peek.classList.add('show')
      }
      if (!raf) raf = requestAnimationFrame(peekLoop)
    }
    const onLeave = () => {
      peek?.classList.remove('show')
      setIx(null)
    }
    const onFocusIn = (e: FocusEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('.row')
      if (a) setIx(Number(a.dataset.i))
    }
    const onFocusOut = () => setIx(null)
    if (rows) {
      rows.addEventListener('click', onRowClick)
      rows.addEventListener('focusin', onFocusIn)
      rows.addEventListener('focusout', onFocusOut)
      if (hoverable && !reduce) {
        rows.addEventListener('mousemove', onMove)
        rows.addEventListener('mouseover', onOver)
        rows.addEventListener('mouseleave', onLeave)
      }
    }

    /* ---------- depth on entry: project mockups, gallery, next-project card (once, when they come into view) ---------- */
    let io: IntersectionObserver | null = null
    const ncCard = $('.next-card')
    if (!reduce && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (es) =>
          es.forEach((en) => {
            if (!en.isIntersecting) return
            en.target.classList.add('in')
            io!.unobserve(en.target)
          }),
        { rootMargin: '0px 0px -12% 0px' },
      )
      const risers = [...$$('.band .par > *'), ...$$('.gallery > *')]
      risers.forEach((el, k) => {
        if (el.closest('.gallery')) el.style.setProperty('--rd', `${(k % 3) * 0.09}s`)
        el.classList.add('rise')
        io!.observe(el)
      })
      if (ncCard) {
        ncCard.classList.add('nc-turn')
        io.observe(ncCard)
      }
    }
    const ncVis = ncCard?.querySelector<HTMLElement>('.nc-media .visual')

    /* ---------- home hero: the brush pairs in depth (scroll in update(), pointer here, fine pointers only) ---------- */
    const comp = $('.bh-comp')
    let tmx = 0, tmy = 0, cmx = 0, cmy = 0, praf = 0
    const pointerLoop = () => {
      cmx += (tmx - cmx) * 0.08
      cmy += (tmy - cmy) * 0.08
      comp!.style.setProperty('--mx', cmx.toFixed(3))
      comp!.style.setProperty('--my', cmy.toFixed(3))
      praf = Math.abs(tmx - cmx) + Math.abs(tmy - cmy) > 0.002 ? requestAnimationFrame(pointerLoop) : 0
    }
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || scrollY > innerHeight) return
      tmx = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1)
      tmy = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1)
      if (!praf) praf = requestAnimationFrame(pointerLoop)
    }
    if (comp && !reduce && hoverable) addEventListener('pointermove', onPointer, { passive: true })

    /* ---------- elements for update() ---------- */
    const ph = $('[data-ph]')
    const phs = $('[data-phs]')
    const wcol = $('[data-wcol]')
    const ticks = $$('[data-tick]')
    const phbgs = $$('[data-phbg]')
    const words: { bg: string; accent: string }[] = ph ? JSON.parse(ph.dataset.words || '[]') : []
    let wordIdx = -1
    const ix = $('[data-ix]')
    const reveal = $('[data-reveal]')
    const revealWords = reveal ? [...reveal.children] : []
    const heroMoving = $$('.hero [data-h]')
    const par = $$('[data-speed]')
    const next = $('[data-next]')
    const nframe = $('[data-nframe]')
    const nvis = nframe?.querySelector<HTMLElement>('.visual')
    const ntint = nframe?.querySelector<HTMLElement>('.next-tint')
    const nui = next?.querySelector<HTMLElement>('.next-ui > div')
    // desktop: the section after Passion slides over it (.after-ph), so the words finish one screen earlier
    const coverMQ = matchMedia('(min-width: 721px)')
    const ring = $<SVGCircleElement>('[data-ring]')
    const pct = $('[data-pct]')
    if (next) router.prefetch(next.dataset.next!, FULL)

    const top = $('.top')
    let lastY = scrollY
    const update = () => {
      const vh = innerHeight
      const y = scrollY
      const max = document.documentElement.scrollHeight - vh
      if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`
      // the header is see-through at the top of the page and takes a background once the page moves under it
      site.classList.toggle('scrolled', y > 24)
      // the header steps out of the way going down and comes back going up (a few px of slack against jitter)
      if (top) {
        if (y < 80 || y < lastY - 6) top.classList.remove('hide')
        else if (y > lastY + 6) top.classList.add('hide')
        if (Math.abs(y - lastY) > 6 || y < 80) lastY = y
      }
      if (reduce) return

      if (ph && phs && wcol && words.length) {
        const r = ph.getBoundingClientRect()
        const cover = coverMQ.matches
        const hp = clamp(-r.top / (r.height - vh * (cover ? 2 : 1)), 0, 0.999)
        // while covered, the pinned section drifts up at a third of the scroll speed: the parallax hand-over
        const c = cover ? clamp((2 * vh - r.bottom) / vh, 0, 1) : 0
        phs.style.transform = c ? `translate3d(0,${(-c * vh * 0.3).toFixed(1)}px,0)` : ''
        const k = Math.floor(hp * words.length)
        if (k !== wordIdx) {
          wordIdx = k
          wcol.style.transform = `translateY(${-k * 1.1}em)`
          phs.style.setProperty('--h-bg', words[k].bg)
          phs.style.setProperty('--h-acc', words[k].accent)
          ticks.forEach((t, n) => t.classList.toggle('on', n <= k))
          phbgs.forEach((b, n) => b.classList.toggle('on', n === k))
        }
      }
      if (ixOn === null && rest !== base) paint(ixInView() ? rest : base)
      if (peek && ixOn !== null && peek.classList.contains('show')) {
        peekSpot(ixOn)
        px = mx
        py = my
        peek.style.transform = `translate3d(${px - peek.offsetWidth / 2}px, ${py - peek.offsetHeight / 2}px, 0)`
      }
      if (ix && rows && !hoverable) {
        const ir = ix.getBoundingClientRect()
        if (ir.top < vh * 0.5 && ir.bottom > vh * 0.5) {
          let best: number | null = null
          let bd = Infinity
          rowEls.forEach((a) => {
            if (!a.offsetParent) return // filtered out
            const rr = a.getBoundingClientRect()
            const d = Math.abs(rr.top + rr.height / 2 - vh / 2)
            if (d < bd) {
              bd = d
              best = Number(a.dataset.i)
            }
          })
          setIx(best)
        } else setIx(null)
      }
      if (reveal) {
        const ar = reveal.getBoundingClientRect()
        const rp = clamp((vh * 0.8 - ar.top) / (ar.height + vh * 0.3), 0, 1)
        const lit = Math.round(rp * revealWords.length)
        revealWords.forEach((s, n) => s.classList.toggle('dim', n >= lit))
      }
      heroMoving.forEach((el) => {
        el.style.transform = `translate3d(0,${(y * Number(el.dataset.h)).toFixed(1)}px,0)`
        // project hero picture: the camera moves in a little as the page leaves it
        if (el.classList.contains('v-img')) el.style.scale = (1 + 0.08 * clamp(y / vh, 0, 1)).toFixed(4)
      })
      if (comp && y < vh * 1.5) comp.style.setProperty('--sy', y.toFixed(0))
      if (ncVis) {
        const r = ncVis.parentElement!.getBoundingClientRect()
        if (r.bottom > 0 && r.top < vh) {
          // inside its frame the picture drifts against the scroll: a window onto something deeper
          const o = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1)
          ncVis.style.translate = `0 ${(o * 5).toFixed(2)}%`
        }
      }
      par.forEach((el) => {
        const r = el.parentElement!.getBoundingClientRect()
        const off = r.top + r.height / 2 - vh / 2
        el.style.transform = `translate3d(0,${(off * Number(el.dataset.speed)).toFixed(1)}px,0)`
      })

      if (next && nframe && nvis) {
        const r = next.getBoundingClientRect()
        const p = clamp(-r.top / (r.height - vh), 0, 1)
        const k = 1 - ease(p)
        lastP = p
        nframe.style.clipPath = `inset(${(26 * k).toFixed(2)}% ${(24 * k).toFixed(2)}% ${(26 * k).toFixed(2)}% ${(24 * k).toFixed(2)}% round ${(28 * k).toFixed(1)}px)`
        nvis.style.transform = `scale(${(1 + 0.35 * k).toFixed(3)})`
        // the colour band keeps the title readable, then clears over the last 20% so the hero arrives as it is
        if (ntint) ntint.style.opacity = p < 0.8 ? '1' : Math.max(0, (1 - p) / 0.2).toFixed(3)
        // the name sinks toward where the project page puts its title and is gone by 95%, so arriving is not a jump
        if (nui) {
          const d = clamp((p - 0.8) / 0.15, 0, 1)
          nui.style.opacity = d ? (1 - d).toFixed(3) : ''
          nui.style.transform = d ? `translate3d(0,${(d * d * vh * 0.18).toFixed(1)}px,0)` : ''
        }
        if (ring) ring.style.strokeDashoffset = (213.6 * (1 - p)).toFixed(1)
        if (pct) pct.textContent = Math.round(p * 100) + '%'
        if (p >= 0.995 && !timer && !busy) {
          timer = setTimeout(() => {
            timer = null
            if (lastP >= 0.995) go(next.dataset.next!)
          }, 250)
        } else if (p < 0.995 && timer) {
          clearTimeout(timer)
          timer = null
        }
      }
    }

    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        ticking = false
        update()
      })
    }
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', update)
    update()

    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', update)
      removeEventListener('mm:filter', onFilter)
      card?.removeEventListener('click', onCardClick)
      removeEventListener('pointermove', onPointer)
      if (praf) cancelAnimationFrame(praf)
      io?.disconnect()
      if (timer) clearTimeout(timer)
      if (raf) cancelAnimationFrame(raf)
      peek?.classList.remove('show')
      if (rows) {
        rows.removeEventListener('click', onRowClick)
        rows.removeEventListener('focusin', onFocusIn)
        rows.removeEventListener('focusout', onFocusOut)
        rows.removeEventListener('mousemove', onMove)
        rows.removeEventListener('mouseover', onOver)
        rows.removeEventListener('mouseleave', onLeave)
      }
    }
  }, [router])

  return null
}
