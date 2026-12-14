/**
 * Header Behavior "Hide on scroll" (Theme Settings → Settings Header).
 * Loaded only in that mode. Toggles body.header-hidden and publishes
 * --header-height; styles live in header.css, the holiday decoration rules
 * in inc/holidays/assets/holiday.css.
 */
(function () {
	const header = document.querySelector('.header--smart')
	if (!header) return

	const body = document.body
	const TOP_ZONE = 80 // px: always visible near the top of the page
	const DELTA = 10 // px: ignore scroll jitter
	const canHover = window.matchMedia('(hover: hover)')

	// Clamped, so the iOS rubber-band bounce does not count as scrolling.
	function scrollPosition() {
		const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0)
		return Math.min(Math.max(window.scrollY, 0), max)
	}

	let lastY = scrollPosition()
	let ticking = false

	function hasKeyboardFocus() {
		try { return !!header.querySelector(':focus-visible') } catch (e) { return false }
	}

	// Menu / cart / popup lock the page, the pointer rests on the menu, or
	// someone is tabbing through the header.
	function inUse() {
		return body.classList.contains('overflow')
			|| (canHover.matches && header.matches(':hover'))
			|| hasKeyboardFocus()
	}

	function setHidden(hidden) {
		body.classList.toggle('header-hidden', hidden)
	}

	function update() {
		ticking = false
		const y = scrollPosition()

		if (y <= TOP_ZONE || inUse()) {
			setHidden(false)
			lastY = y
			return
		}

		if (Math.abs(y - lastY) < DELTA) return

		setHidden(y > lastY)
		lastY = y
	}

	window.addEventListener('scroll', () => {
		if (!ticking) {
			ticking = true
			requestAnimationFrame(update)
		}
	}, {passive: true})

	header.addEventListener('focusin', () => {
		if (hasKeyboardFocus()) setHidden(false)
	})

	function setHeight() {
		body.style.setProperty('--header-height', header.getBoundingClientRect().height + 'px')
	}

	setHeight()
	if ('ResizeObserver' in window) {
		new ResizeObserver(setHeight).observe(header)
	} else {
		window.addEventListener('resize', setHeight)
	}
})()

// knot-v2
