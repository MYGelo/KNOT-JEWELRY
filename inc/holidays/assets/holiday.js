/**
 * Shared holiday decoration:
 *   - a full-viewport particle field (bats / snow / petals by holiday);
 *   - a small floating button that expands to a panel with the greeting and an
 *     on/off switch for the animation (so a visitor who finds it distracting
 *     can turn it off; the choice is remembered across visits);
 *   - themed motifs on the up/back buttons and by the logo.
 *
 * Reads window.knotHoliday ({slug, banner}) set by the module. Respects
 * prefers-reduced-motion and pauses while the tab is hidden; pointer-events
 * never block the page.
 */
;(function () {
	'use strict'

	const cfg = window.knotHoliday || {}
	const slug = cfg.slug || ''
	if (!slug) return

	const TYPE = { halloween: 'bat', new_year: 'snow', march8: 'petal' }[slug] || 'snow'
	const snowStyle = cfg.snowStyle || 'dots'
	const snowCursor = cfg.snowCursor === '1'
	const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
	const ANIM_OFF = 'kh-anim-off'

	function store(get, key, val) {
		try { return get ? window.localStorage.getItem(key) : window.localStorage.setItem(key, val) } catch (e) { return null }
	}
	const LITE = !!(navigator.connection && navigator.connection.saveData)
	function animOff() { const v = store(true, ANIM_OFF); return v === null ? LITE : v === '1' }

	let uid = 0
	function uniq(html) {
		uid++
		return html
			.replace(/id="(kh[A-Za-z]+)"/g, 'id="$1' + uid + '"')
			.replace(/url\(#(kh[A-Za-z]+)\)/g, 'url(#$1' + uid + ')')
	}

	/* ---------------------------------------------------------------- motif svgs */
	const FPETAL = '<path d="M16 10 C13.5 9 12.5 5 14.4 3.2 C15 2.6 15.5 3.5 16 4.1 C16.5 3.5 17 2.6 17.6 3.2 C19.5 5 18.5 9 16 10 Z"/>'
	const FARM = 'M16 16 L16 4.5 M16 8.4 L12.8 5.8 M16 8.4 L19.2 5.8 M16 11.4 L13.7 9.6 M16 11.4 L18.3 9.6'
	const FARMS = (function () { let s = ''; for (let i = 0; i < 6; i++) s += '<g transform="rotate(' + (i * 60) + ' 16 16)"><path d="' + FARM + '"/></g>'; return s })()
	const MOTIF = {
		halloween: '<svg viewBox="0 0 32 32" aria-hidden="true">' +
			'<defs><radialGradient id="khP" cx="40%" cy="34%" r="72%"><stop offset="0" stop-color="#F6A83F"/><stop offset=".6" stop-color="#E0761C"/><stop offset="1" stop-color="#B9550F"/></radialGradient></defs>' +
			'<path d="M16 9.6 C15.1 6 17.7 3.5 20.1 4.4 C18.4 5.4 17.9 7.3 18.3 9" fill="none" stroke="#5f7d35" stroke-width="2" stroke-linecap="round"/>' +
			'<g fill="url(#khP)"><ellipse cx="10.4" cy="19" rx="6" ry="8"/><ellipse cx="21.6" cy="19" rx="6" ry="8"/><ellipse cx="16" cy="19" rx="7.7" ry="8.8"/></g>' +
			'<g fill="none" stroke="#C9661A" stroke-width="1" opacity=".5" stroke-linecap="round"><path d="M12.8 12.8 C11 16 11 23 12.8 26"/><path d="M19.2 12.8 C21 16 21 23 19.2 26"/></g>' +
			'<g fill="#F7D774"><path d="M11.3 16.6 L14 16.6 L12.65 19.4 Z"/><path d="M20.7 16.6 L18 16.6 L19.35 19.4 Z"/><path d="M11.1 21.3 L20.9 21.3 L19.3 23.9 L17.6 22 L16 24.1 L14.4 22 L12.7 23.9 Z"/></g></svg>',
		new_year: '<svg viewBox="0 0 32 32" aria-hidden="true">' +
			'<g stroke="#9cc0db" stroke-width="3" opacity=".4" fill="none" stroke-linecap="round">' + FARMS + '</g>' +
			'<g stroke="#5f94bd" stroke-width="1.6" fill="none" stroke-linecap="round">' + FARMS + '</g>' +
			'<circle cx="16" cy="16" r="1.8" fill="#C19A4B"/></svg>',
		march8: '<svg viewBox="0 0 32 32" aria-hidden="true">' +
			'<defs><radialGradient id="khF" cx="50%" cy="44%" r="62%"><stop offset="0" stop-color="#FCD6E3"/><stop offset="1" stop-color="#E487AC"/></radialGradient></defs>' +
			'<path d="M16 30 C16 24 15.2 19.5 14.2 16.5" stroke="#6fae57" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
			'<path d="M14.6 21.5 C10.2 20.5 9.2 23 11.6 24 C9.4 25.1 11.8 27.4 14.2 25.2" fill="#79b85f"/>' +
			'<g fill="url(#khF)" transform="translate(0,0.5)">' + FPETAL +
			'<g transform="rotate(72 16 10)">' + FPETAL + '</g>' +
			'<g transform="rotate(144 16 10)">' + FPETAL + '</g>' +
			'<g transform="rotate(216 16 10)">' + FPETAL + '</g>' +
			'<g transform="rotate(288 16 10)">' + FPETAL + '</g></g>' +
			'<circle cx="16" cy="10.5" r="2.5" fill="#F5C84B"/>' +
			'<g fill="#E8A72E"><circle cx="16" cy="8.6" r=".5"/><circle cx="17.7" cy="10" r=".5"/><circle cx="17" cy="12" r=".5"/><circle cx="15" cy="12" r=".5"/><circle cx="14.3" cy="10" r=".5"/></g></svg>'
	}

	/* --------------------------------------------------- corner ornament --- */
	const ORN = {
		halloween:
			'<svg viewBox="0 0 150 160" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1.5 L141.5 1.5M1.5 1.5 L134.6 44.8M1.5 1.5 L114.8 83.8M1.5 1.5 L83.8 114.8M1.5 1.5 L44.8 134.6M1.5 1.5 L1.5 141.5"/><path d="M27.5 1.5 Q23.6 5.0 26.2 9.5M26.2 9.5 Q21.4 11.7 22.5 16.8M22.5 16.8 Q17.3 17.3 16.8 22.5M16.8 22.5 Q11.7 21.4 9.5 26.2M9.5 26.2 Q5.0 23.6 1.5 27.5M51.5 1.5 Q44.0 8.2 49.1 17.0M49.1 17.0 Q39.8 21.0 42.0 30.9M42.0 30.9 Q31.9 31.9 30.9 42.0M30.9 42.0 Q21.0 39.8 17.0 49.1M17.0 49.1 Q8.2 44.0 1.5 51.5M75.5 1.5 Q64.4 11.5 71.9 24.4M71.9 24.4 Q58.2 30.4 61.4 45.0M61.4 45.0 Q46.5 46.5 45.0 61.4M45.0 61.4 Q30.4 58.2 24.4 71.9M24.4 71.9 Q11.5 64.4 1.5 75.5M99.5 1.5 Q84.7 14.7 94.7 31.8M94.7 31.8 Q76.6 39.8 80.8 59.1M80.8 59.1 Q61.1 61.1 59.1 80.8M59.1 80.8 Q39.8 76.6 31.8 94.7M31.8 94.7 Q14.7 84.7 1.5 99.5M123.5 1.5 Q105.1 17.9 117.5 39.2M117.5 39.2 Q95.0 49.1 100.2 73.2M100.2 73.2 Q75.7 75.7 73.2 100.2M73.2 100.2 Q49.1 95.0 39.2 117.5M39.2 117.5 Q17.9 105.1 1.5 123.5" stroke-width=".8"/><path d="M46.5 46.5 V75.5" stroke-width=".8"/><g stroke-width="1.1"><path d="M46.5 81.5 L41.1 75.2 L34.2 72.4M46.5 81.5 L39.9 79.7 L31.1 78.7M46.5 81.5 L39.9 84.2 L31.5 88.5M46.5 81.5 L41.7 87.8 L35.7 92.7M46.5 81.5 L51.9 75.2 L58.9 72.4M46.5 81.5 L53.1 79.7 L62.0 78.7M46.5 81.5 L53.1 84.2 L61.6 88.5M46.5 81.5 L51.3 87.8 L57.3 92.7"/></g><g fill="currentColor" stroke="none"><ellipse cx="46.5" cy="84.0" rx="5" ry="6"/><circle cx="46.5" cy="78.5" r="3.2"/></g></svg>',
		march8:
			'<svg viewBox="0 0 176 130" fill="none" stroke-linecap="round"><defs><g id="kh-bl"><path d="M0 0 C-11.2 -5.2 -12 -15.8 -2.4 -16.2 L0 -13.5 L2.4 -16.2 C12 -15.8 11.2 -5.2 0 0Z" transform="rotate(0)" fill="#f7c3d2" stroke="#e08aa8" stroke-width=".7"/><path d="M0 0 C-11.2 -5.2 -12 -15.8 -2.4 -16.2 L0 -13.5 L2.4 -16.2 C12 -15.8 11.2 -5.2 0 0Z" transform="rotate(72)" fill="#f7c3d2" stroke="#e08aa8" stroke-width=".7"/><path d="M0 0 C-11.2 -5.2 -12 -15.8 -2.4 -16.2 L0 -13.5 L2.4 -16.2 C12 -15.8 11.2 -5.2 0 0Z" transform="rotate(144)" fill="#f7c3d2" stroke="#e08aa8" stroke-width=".7"/><path d="M0 0 C-11.2 -5.2 -12 -15.8 -2.4 -16.2 L0 -13.5 L2.4 -16.2 C12 -15.8 11.2 -5.2 0 0Z" transform="rotate(216)" fill="#f7c3d2" stroke="#e08aa8" stroke-width=".7"/><path d="M0 0 C-11.2 -5.2 -12 -15.8 -2.4 -16.2 L0 -13.5 L2.4 -16.2 C12 -15.8 11.2 -5.2 0 0Z" transform="rotate(288)" fill="#f7c3d2" stroke="#e08aa8" stroke-width=".7"/><circle r="3" fill="#c24e78"/><circle cx="6.1" cy="1.1" r="1.3" fill="#8a2f55"/><circle cx="3.0" cy="5.4" r="1.3" fill="#8a2f55"/><circle cx="-2.3" cy="5.7" r="1.3" fill="#8a2f55"/><circle cx="-5.9" cy="1.8" r="1.3" fill="#8a2f55"/><circle cx="-5.1" cy="-3.5" r="1.3" fill="#8a2f55"/><circle cx="-0.5" cy="-6.2" r="1.3" fill="#8a2f55"/><circle cx="4.5" cy="-4.3" r="1.3" fill="#8a2f55"/></g></defs><path d="M2 3 C30 10 52 24 70 50 C84 70 96 82 120 92" stroke="#7a5640" stroke-width="3.2"/><path d="M54 30 C60 44 58 58 66 72" stroke="#7a5640" stroke-width="2"/><path d="M96 76 C112 74 128 80 148 72" stroke="#7a5640" stroke-width="1.8"/><path d="M20 12 C22 24 20 34 28 44" stroke="#7a5640" stroke-width="1.6"/><use href="#kh-bl" transform="translate(66 76) rotate(10) scale(1)"/><use href="#kh-bl" transform="translate(122 94) rotate(-20) scale(0.87)"/><use href="#kh-bl" transform="translate(28 47) rotate(25) scale(0.73)"/><use href="#kh-bl" transform="translate(150 72) rotate(40) scale(0.6)"/><use href="#kh-bl" transform="translate(84 38) rotate(-15) scale(0.6)"/><g fill="#e48aa9"><circle cx="40" cy="22" r="3.6"/><circle cx="106" cy="66" r="3.4"/><circle cx="14" cy="26" r="3"/></g><g fill="#f7c3d2" stroke="#e08aa8" stroke-width=".6"><path d="M104 112 q5-4 7 2 q-3 5-7-2z"/><path d="M46 100 q5-4 7 2 q-3 5-7-2z"/><path d="M132 50 q5-4 7 2 q-3 5-7-2z"/></g><g transform="translate(146 106)"><circle r="14" fill="#d9487a"/><circle r="14" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" transform="scale(.82)"/><g stroke="#fff" stroke-width="2.2" fill="none"><circle cx="0" cy="-4.6" r="3.6"/><circle cx="0" cy="4.2" r="4.4"/></g></g></svg>'
	}

	function buildOrnament() {
		if (!ORN[slug]) return
		const hdr = document.getElementById('header') || document.querySelector('.header')
		const host = hdr && (hdr.querySelector(':scope > .container') || hdr)
		if (!host || host.querySelector('.kh-orn')) return
		const el = document.createElement('span')
		el.className = 'kh-orn kh-orn--' + slug
		el.setAttribute('aria-hidden', 'true')
		el.innerHTML = ORN[slug]
		host.appendChild(el)
		if (slug === 'march8') {
			const bq = document.createElement('span')
			bq.className = 'kh-orn-bq'
			bq.setAttribute('aria-hidden', 'true')
			bq.innerHTML = '<svg viewBox="0 -8 140 138" fill="none"><defs><g id="kh-th"><path d="M-9 0 C-12 -13 -7 -23 -2 -28 C-1 -17 0 -8 0 0Z" fill="currentColor"/><path d="M9 0 C12 -13 7 -23 2 -28 C1 -17 0 -8 0 0Z" fill="currentColor"/><path d="M-9 0 C-12 -13 -7 -23 -2 -28 C-1 -17 0 -8 0 0Z M9 0 C12 -13 7 -23 2 -28 C1 -17 0 -8 0 0Z" fill="#000" opacity=".16"/><path d="M-6.5 1 C-10 -12 -4 -22 0 -30 C4 -22 10 -12 6.5 1 C3 4 -3 4 -6.5 1Z" fill="currentColor"/><path d="M-3 -4 C-5 -12 -2 -20 0 -25 C-1 -17 -1 -10 -3 -4Z" fill="#fff" opacity=".35"/></g></defs><path d="M50 98 C38 86 34 66 40 52 C46 68 50 84 50 98Z" fill="#6fb25a"/><path d="M50 98 C66 92 78 78 78 62 C68 72 56 84 50 98Z" fill="#5f9a4a"/><path d="M50 102 L40.3 26.7" stroke="#5f9a4a" stroke-width="2.4" stroke-linecap="round"/><path d="M50 102 L59.7 26.7" stroke="#5f9a4a" stroke-width="2.4" stroke-linecap="round"/><path d="M50 102 L78.5 32.1" stroke="#5f9a4a" stroke-width="2.4" stroke-linecap="round"/><path d="M50 102 L95.0 42.4" stroke="#5f9a4a" stroke-width="2.4" stroke-linecap="round"/><path d="M50 102 L108.0 56.9" stroke="#5f9a4a" stroke-width="2.4" stroke-linecap="round"/><use href="#kh-th" transform="translate(40.3 26.7) rotate(-8)" style="color:#e8456b"/><use href="#kh-th" transform="translate(59.7 26.7) rotate(8)" style="color:#f27aa6"/><use href="#kh-th" transform="translate(78.5 32.1) rotate(24)" style="color:#f6c33b"/><use href="#kh-th" transform="translate(95.0 42.4) rotate(40)" style="color:#e8456b"/><use href="#kh-th" transform="translate(108.0 56.9) rotate(56)" style="color:#f27aa6"/></svg>'
			host.appendChild(bq)
		}
	}

	/* ---------------------------------------------- garland blink rhythm --- */
	const RHYTHM = cfg.rhythm || 'mix'
	const seeds = []
	function blink(k) {
		if (RHYTHM === 'waves' || RHYTHM === 'pale') {
			return { cls: '', style: 'animation-delay:-' + ((k % 3) * 1.6).toFixed(1) + 's' }
		}
		const r = seeds[k] || (seeds[k] = [Math.random(), Math.random(), Math.random()])
		const mix = RHYTHM !== 'random'
		const d = mix ? 4 + r[0] * 3 : 3.5 + r[0] * 3.5
		return {
			cls: ' kh-p-' + (mix ? ['soft', 'twice', 'hold'][Math.floor(r[1] * 3)] : 'soft'),
			style: 'animation-duration:' + d.toFixed(2) + 's;animation-delay:-' + (r[2] * d).toFixed(2) + 's'
		}
	}

	/* ------------------------------------------------ garland SVG builder --- */
	function garlandSvg(W) {
		const small = W < 552
		const S = small ? 70 : 100
		const sag = small ? 22 : 30
		const sc = small ? 0.8 : 1
		const n = Math.ceil(W / S)
		const cols = ['#d8b45c', '#cf8f93', '#93b2c2', '#9bb49d', '#b79ac2', '#e0c48a']
		const lit = RHYTHM === 'pale' ? cols : ['#f2ac00', '#e23b4e', '#1e8fd5', '#22a455', '#9a4fd0', '#f57a14']

		let wire = '', glow = '', bulbs = '', k = 0
		const H = Math.round(sag / 2 + 2 + 18 * sc + 12)

		for (let i = 0; i < n; i++) {
			const x0 = i * S
			const x2 = (i + 1) * S
			const y0 = 2
			const cx = (x0 + x2) / 2
			const cy = 2 + sag
			wire += 'M' + x0 + ' ' + y0 + ' Q' + cx + ' ' + cy + ' ' + x2 + ' ' + y0
			;[0.2, 0.5, 0.8].forEach(function (t) {
				const u = 1 - t
				const bx = u * u * x0 + 2 * u * t * cx + t * t * x2
				const by = u * u * y0 + 2 * u * t * cy + t * t * y0
				const dx = 2 * u * (cx - x0) + 2 * t * (x2 - cx)
				const dy = 2 * u * (cy - y0) + 2 * t * (y0 - cy)
				const nn = Math.sqrt(dx * dx + dy * dy)
				let nx = -dy / nn
				let ny = dx / nn
				if (ny < 0) { nx = -nx; ny = -ny }
				const ang = Math.atan2(ny, nx) * 180 / Math.PI - 90
				const ci = k % cols.length
				const c = cols[ci]
				const b = blink(k++)
				glow += '<circle class="kh-glow' + b.cls + '" style="' + b.style + '" cx="' + (bx + nx * 10 * sc).toFixed(1) + '" cy="' + (by + ny * 10 * sc).toFixed(1) + '" r="' + (16 * sc).toFixed(1) + '" fill="url(#kh-halo' + ci + ')"/>'
				bulbs += '<g transform="translate(' + bx.toFixed(1) + ' ' + by.toFixed(1) + ') rotate(' + ang.toFixed(1) + ') scale(' + sc + ')" style="color:' + c + '"><use class="kh-bulb-base" href="#kh-bulb"/><use class="kh-bulb-light' + b.cls + '" style="color:' + lit[ci] + ';' + b.style + '" href="#kh-bulb"/></g>'
			})
		}

		return '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" fill="none" aria-hidden="true">' +
			'<defs>' + lit.map(function (col, i) {
				return '<radialGradient id="kh-halo' + i + '"><stop offset="0" stop-color="' + col + '"/><stop offset=".45" stop-color="' + col + '" stop-opacity=".7"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></radialGradient>'
			}).join('') + '<g id="kh-bulb"><rect x="-2.3" y="-1" width="4.6" height="4.6" rx="1.3" fill="#b7a173"/><rect x="-2.3" y="-1" width="4.6" height="2" rx="1" fill="#cdbb90"/><path d="M-4 4 C-7.8 9.5 -5.6 16.8 0 18 C5.6 16.8 7.8 9.5 4 4Z" fill="currentColor"/><path d="M-4 4 C-7.8 9.5 -5.6 16.8 0 18 C5.6 16.8 7.8 9.5 4 4Z" fill="#000" opacity=".1" transform="translate(1 1.4)"/><ellipse cx="-1.6" cy="8.6" rx="2.1" ry="3.4" fill="#fff" opacity=".5"/><circle cx="-1.9" cy="6.6" r="1" fill="#fff" opacity=".85"/></g></defs>' +
			'<path d="' + wire + '" stroke="#566553" stroke-width="1.3" stroke-linecap="round"/>' + glow + bulbs + '</svg>'
	}

	function buildGarland() {
		if (slug !== 'new_year') return
		const hdr = document.getElementById('header') || document.querySelector('.header')
		if (!hdr) return
		const old = document.getElementById('kh-garland')
		if (old) old.remove()
		const el = document.createElement('div')
		el.id = 'kh-garland'
		el.className = 'kh-garland'
		el.setAttribute('aria-hidden', 'true')
		el.innerHTML = garlandSvg(window.innerWidth)
		el.style.top = hdr.offsetHeight + 'px'
		document.body.appendChild(el)
	}

	let garTimer
	window.addEventListener('resize', function () {
		clearTimeout(garTimer)
		garTimer = setTimeout(buildGarland, 200)
	})

	/* ------------------------------------------- cursor snowflake trail ---- */
	let cursorField = null

	function createCursorTrail() {
		if (!snowCursor || TYPE !== 'snow') return { start() {}, stop() {} }

		const pool = []
		let running = false
		let raf = 0
		let last = 0
		const shapes = ['dot', 'star', 'flake']
		const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
		let canvas, ctx, W, H, curColor

		function resize() {
			W = window.innerWidth
			H = window.innerHeight
			canvas.width = Math.round(W * dpr)
			canvas.height = Math.round(H * dpr)
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
		}

		function spawnAt(x, y) {
			const n = 2 + Math.floor(Math.random() * 2)
			for (let i = 0; i < n; i++) {
				const s = 2.5 + Math.random() * 4
				pool.push({
					x: x + (Math.random() - 0.5) * 16,
					y: y + (Math.random() - 0.5) * 16,
					vx: (Math.random() - 0.5) * 0.5,
					vy: 0.3 + Math.random() * 0.6,
					rot: Math.random() * 6.28,
					vr: (Math.random() - 0.5) * 0.03,
					size: s,
					born: performance.now(),
					life: 1500 + Math.random() * 1500,
					shape: snowStyle === 'mix' ? shapes[Math.floor(Math.random() * 3)] : ({ dots: 'dot', stars: 'star', snowflakes: 'flake' }[snowStyle] || 'dot')
				})
			}
		}

		function drawOne(p) {
			const age = (performance.now() - p.born) / p.life
			if (age > 1) return false
			const alpha = (1 - age) * 0.75

			if (p.shape === 'dot') {
				ctx.globalAlpha = alpha
				ctx.fillStyle = curColor
				ctx.beginPath()
				ctx.arc(p.x, p.y, p.size * 0.5, 0, 6.28)
				ctx.fill()
			} else if (p.shape === 'star') {
				const r = p.size * 0.6
				ctx.save()
				ctx.translate(p.x, p.y)
				ctx.rotate(p.rot)
				ctx.globalAlpha = alpha
				ctx.fillStyle = curColor
				ctx.beginPath()
				for (let j = 0; j < 5; j++) {
					const a = (j * 72 - 90) * Math.PI / 180
					const b = ((j * 72) + 36 - 90) * Math.PI / 180
					ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
					ctx.lineTo(Math.cos(b) * r * 0.4, Math.sin(b) * r * 0.4)
				}
				ctx.closePath()
				ctx.fill()
				ctx.restore()
			} else {
				const fl = p.size * 0.6
				ctx.save()
				ctx.translate(p.x, p.y)
				ctx.rotate(p.rot)
				ctx.globalAlpha = alpha
				ctx.strokeStyle = curColor
				ctx.lineWidth = fl * 0.13
				ctx.lineCap = 'round'
				for (let k = 0; k < 6; k++) {
					const a2 = k * 60 * Math.PI / 180
					const ca2 = Math.cos(a2)
					const sa2 = Math.sin(a2)
					ctx.beginPath()
					ctx.moveTo(0, 0)
					ctx.lineTo(ca2 * fl, sa2 * fl)
					ctx.stroke()
					const mx1 = ca2 * fl * 0.4
					const my1 = sa2 * fl * 0.4
					const br1 = fl * 0.28
					ctx.beginPath()
					ctx.moveTo(mx1, my1)
					ctx.lineTo(mx1 + Math.cos(a2 + 0.65) * br1, my1 + Math.sin(a2 + 0.65) * br1)
					ctx.stroke()
					ctx.beginPath()
					ctx.moveTo(mx1, my1)
					ctx.lineTo(mx1 + Math.cos(a2 - 0.65) * br1, my1 + Math.sin(a2 - 0.65) * br1)
					ctx.stroke()
					const mx2 = ca2 * fl * 0.72
					const my2 = sa2 * fl * 0.72
					const br2 = fl * 0.2
					ctx.beginPath()
					ctx.moveTo(mx2, my2)
					ctx.lineTo(mx2 + Math.cos(a2 + 0.55) * br2, my2 + Math.sin(a2 + 0.55) * br2)
					ctx.stroke()
					ctx.beginPath()
					ctx.moveTo(mx2, my2)
					ctx.lineTo(mx2 + Math.cos(a2 - 0.55) * br2, my2 + Math.sin(a2 - 0.55) * br2)
					ctx.stroke()
				}
				ctx.fillStyle = curColor
				ctx.beginPath()
				ctx.arc(0, 0, fl * 0.1, 0, 6.28)
				ctx.fill()
				ctx.restore()
			}

			p.x += p.vx
			p.y += p.vy
			p.rot += p.vr
			return true
		}

		function step() {
			ctx.clearRect(0, 0, W, H)
			for (let i = pool.length - 1; i >= 0; i--) {
				if (!drawOne(pool[i])) pool.splice(i, 1)
			}
			if (pool.length > 0 || running) raf = requestAnimationFrame(step)
			else raf = 0
		}

		function onMove(e) {
			if (reduce) return
			const now = performance.now()
			if (now - last < 60) return
			last = now
			spawnAt(e.clientX, e.clientY)
			if (!raf) raf = requestAnimationFrame(step)
		}

		return {
			start() {
				if (running) return
				if ('ontouchstart' in window && !window.matchMedia('(pointer:fine)').matches) return
				running = true
				canvas = document.createElement('canvas')
				canvas.id = 'kh-cursor-fx'
				canvas.setAttribute('aria-hidden', 'true')
				canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9998'
				document.body.appendChild(canvas)
				ctx = canvas.getContext('2d')
				resize()
				curColor = getComputedStyle(document.body).getPropertyValue('--kh-ptl').trim() || '#fff'
				window.addEventListener('resize', resize)
				document.addEventListener('mousemove', onMove)
			},
			stop() {
				if (!running) return
				running = false
				window.removeEventListener('resize', resize)
				document.removeEventListener('mousemove', onMove)
				cancelAnimationFrame(raf)
				raf = 0
				pool.length = 0
				if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas)
				canvas = null
				ctx = null
			}
		}
	}

	/* -------------------------------------------- motifs on nav + logo ----- */
	function addMotif(target, variant) {
		if (!target || target.querySelector('.kh-motif')) return
		const el = document.createElement('span')
		el.className = 'kh-motif kh-motif--' + variant
		el.innerHTML = uniq(MOTIF[slug] || '')
		target.appendChild(el)
	}

	function buildMotifs() {
		if (!MOTIF[slug]) return
		addMotif(document.querySelector('.scroll-top-btn'), 'btn')
		addMotif(document.querySelector('.back-btn'), 'btn')
		addMotif(document.querySelector('.logo_wrapper'), 'logo')
	}

	/* -------------------------------------------- floating greeting fab ---- */
	function buildFab(field, cursorTrail) {
		const text = (cfg.banner || '').trim()

		const fab = document.createElement('button')
		fab.id = 'kh-fab'
		fab.type = 'button'
		fab.setAttribute('aria-label', 'Святкове оформлення')
		fab.setAttribute('aria-expanded', 'false')
		const icon = document.createElement('span')
		icon.className = 'kh-fab-icon'
		icon.setAttribute('aria-hidden', 'true')
		icon.innerHTML = uniq(MOTIF[slug] || '')
		fab.appendChild(icon)

		const panel = document.createElement('div')
		panel.id = 'kh-panel'
		panel.setAttribute('role', 'dialog')
		panel.setAttribute('aria-label', 'Святкове оформлення')

		if (text) {
			const p = document.createElement('p')
			p.className = 'kh-panel-text'
			p.textContent = text
			panel.appendChild(p)
		}

		const toggle = document.createElement('button')
		toggle.className = 'kh-toggle'
		toggle.type = 'button'

		function sync() {
			const off = animOff()
			toggle.textContent = off ? 'Увімкнути анімацію' : 'Вимкнути анімацію'
			fab.classList.toggle('kh-off', off)
			document.body.classList.toggle('kh-anim-paused', off)
		}
		sync()

		toggle.addEventListener('click', function () {
			if (animOff()) {
				store(false, ANIM_OFF, '0')
				field.start()
				if (cursorTrail) cursorTrail.start()
			} else {
				store(false, ANIM_OFF, '1')
				field.stop()
				if (cursorTrail) cursorTrail.stop()
			}
			sync()
		})

		panel.appendChild(toggle)

		function setOpen(open) {
			panel.classList.toggle('open', open)
			fab.setAttribute('aria-expanded', open ? 'true' : 'false')
		}

		fab.addEventListener('click', function (e) {
			e.stopPropagation()
			setOpen(!panel.classList.contains('open'))
		})
		panel.addEventListener('click', function (e) { e.stopPropagation() })
		document.addEventListener('click', function () { setOpen(false) })
		document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false) })

		document.body.appendChild(fab)
		document.body.appendChild(panel)
	}

	/* -------------------------------------------- particle field ----------- */
	function createField() {
		let canvas = null
		let ctx = null
		let raf = 0
		let running = false
		const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
		let W = 0
		let H = 0
		let parts = []
		let color = '#000'

		function count() {
			const area = window.innerWidth * window.innerHeight
			const dens = TYPE === 'snow' ? 26000 : (TYPE === 'petal' ? 34000 : 60000)
			const n = Math.round(area / dens)
			return Math.max(6, Math.min(TYPE === 'bat' ? 26 : 90, n))
		}

		function resize() {
			W = window.innerWidth
			H = window.innerHeight
			canvas.width = Math.round(W * dpr)
			canvas.height = Math.round(H * dpr)
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
		}

		function rand(a, b) { return a + Math.random() * (b - a) }

		function spawn(initial) {
			const p = {
				x: rand(0, W),
				y: initial ? rand(0, H) : -12,
				rot: rand(0, 6.28),
				vr: rand(-0.02, 0.02),
				ph: rand(0, 6.28),
				pp: rand(0, 6.28),
				ps: rand(0.01, 0.024)
			}
			if (TYPE === 'snow') {
				p.size = rand(1.6, 3.8)
				p.vy = rand(0.3, 0.8)
				p.vx = rand(-0.3, 0.3)
				p.sway = rand(0.4, 1.1)
				p.a = rand(0.45, 0.9)
				p.flap = 0.03
				p._si = Math.floor(Math.random() * 3)
			} else if (TYPE === 'petal') {
				p.size = rand(3.4, 6.4)
				p.vy = rand(0.4, 0.95)
				p.vx = rand(-0.5, 0.5)
				p.sway = rand(0.6, 1.4)
				p.a = rand(0.5, 0.85)
				p.flap = 0.03
			} else {
				p.size = rand(6, 12)
				p.vy = rand(0.3, 0.7)
				p.vx = rand(0.25, 0.8) * (Math.random() < 0.5 ? -1 : 1)
				p.a = rand(0.45, 0.8)
				p.flap = rand(0.12, 0.22)
			}
			return p
		}

		function build() {
			color = getComputedStyle(document.body).getPropertyValue('--kh-ptl').trim() || '#000'
			const n = count()
			parts = []
			for (let i = 0; i < n; i++) parts.push(spawn(true))
		}

		/* --- snow draw functions --- */
		function drawSnowDot(p) {
			ctx.globalAlpha = p.a
			ctx.fillStyle = color
			ctx.beginPath()
			ctx.arc(p.x, p.y, (p.ds || p.size) * 0.5, 0, 6.28)
			ctx.fill()
		}

		function drawSnowStar(p) {
			const s = (p.ds || p.size) * 0.6
			ctx.save()
			ctx.translate(p.x, p.y)
			ctx.rotate(p.rot || 0)
			ctx.globalAlpha = p.a
			ctx.fillStyle = color
			ctx.beginPath()
			for (let i = 0; i < 5; i++) {
				const a = (i * 72 - 90) * Math.PI / 180
				const b = ((i * 72) + 36 - 90) * Math.PI / 180
				ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s)
				ctx.lineTo(Math.cos(b) * s * 0.4, Math.sin(b) * s * 0.4)
			}
			ctx.closePath()
			ctx.fill()
			ctx.restore()
		}

		function drawSnowFlake(p) {
			const s = (p.ds || p.size) * 0.6
			ctx.save()
			ctx.translate(p.x, p.y)
			ctx.rotate(p.rot || 0)
			ctx.globalAlpha = p.a
			ctx.strokeStyle = color
			ctx.lineWidth = s * 0.13
			ctx.lineCap = 'round'
			for (let i = 0; i < 6; i++) {
				const a = i * 60 * Math.PI / 180
				const ca = Math.cos(a)
				const sa = Math.sin(a)
				/* main arm */
				ctx.beginPath()
				ctx.moveTo(0, 0)
				ctx.lineTo(ca * s, sa * s)
				ctx.stroke()
				/* inner branches at 40% */
				const m1 = 0.4
				const br1 = s * 0.28
				const mx1 = ca * s * m1
				const my1 = sa * s * m1
				ctx.beginPath()
				ctx.moveTo(mx1, my1)
				ctx.lineTo(mx1 + Math.cos(a + 0.65) * br1, my1 + Math.sin(a + 0.65) * br1)
				ctx.stroke()
				ctx.beginPath()
				ctx.moveTo(mx1, my1)
				ctx.lineTo(mx1 + Math.cos(a - 0.65) * br1, my1 + Math.sin(a - 0.65) * br1)
				ctx.stroke()
				/* outer branches at 72% */
				const m2 = 0.72
				const br2 = s * 0.2
				const mx2 = ca * s * m2
				const my2 = sa * s * m2
				ctx.beginPath()
				ctx.moveTo(mx2, my2)
				ctx.lineTo(mx2 + Math.cos(a + 0.55) * br2, my2 + Math.sin(a + 0.55) * br2)
				ctx.stroke()
				ctx.beginPath()
				ctx.moveTo(mx2, my2)
				ctx.lineTo(mx2 + Math.cos(a - 0.55) * br2, my2 + Math.sin(a - 0.55) * br2)
				ctx.stroke()
			}
			/* centre dot */
			ctx.fillStyle = color
			ctx.beginPath()
			ctx.arc(0, 0, s * 0.1, 0, 6.28)
			ctx.fill()
			ctx.restore()
		}

		const snowDrawers = { dots: drawSnowDot, stars: drawSnowStar, snowflakes: drawSnowFlake }

		function drawSnow(p) {
			if (snowStyle === 'mix') {
				const idx = (p._si || 0) % 3
				;[drawSnowDot, drawSnowStar, drawSnowFlake][idx](p)
			} else {
				;(snowDrawers[snowStyle] || drawSnowDot)(p)
			}
		}

		function drawPetal(p) {
			const s = p.ds || p.size
			ctx.save()
			ctx.translate(p.x, p.y)
			ctx.rotate(p.rot)
			ctx.globalAlpha = p.a
			ctx.fillStyle = color
			ctx.beginPath()
			ctx.ellipse(0, 0, s * 0.9, s * 0.45, 0, 0, 6.28)
			ctx.fill()
			ctx.restore()
		}

		function drawBat(p) {
			const s = p.ds || p.size
			const f = Math.sin(p.ph) * 0.5 + 0.5
			ctx.save()
			ctx.translate(p.x, p.y)
			ctx.globalAlpha = p.a
			ctx.beginPath()
			ctx.moveTo(0, 0)
			ctx.quadraticCurveTo(-s * 0.6, -s * (0.2 + 0.5 * f), -s, 0)
			ctx.quadraticCurveTo(-s * 0.55, s * 0.12, -s * 0.28, s * 0.05)
			ctx.quadraticCurveTo(0, s * 0.28, s * 0.28, s * 0.05)
			ctx.quadraticCurveTo(s * 0.55, s * 0.12, s, 0)
			ctx.quadraticCurveTo(s * 0.6, -s * (0.2 + 0.5 * f), 0, 0)
			ctx.fillStyle = color
			ctx.fill()
			ctx.beginPath()
			ctx.arc(0, -s * 0.05, s * 0.16, 0, 6.28)
			ctx.fillStyle = color
			ctx.fill()
			ctx.restore()
		}

		const draw = TYPE === 'snow' ? drawSnow : (TYPE === 'petal' ? drawPetal : drawBat)

		function step() {
			ctx.clearRect(0, 0, W, H)
			for (let i = 0; i < parts.length; i++) {
				const p = parts[i]
				p.pp += p.ps
				p.ds = p.size * (1 + (Math.sin(p.pp) * 0.5 + 0.5))
				p.ph += p.flap
				p.y += p.vy
				p.x += p.vx + (TYPE === 'bat' ? 0 : Math.sin(p.ph) * p.sway * 0.3)
				if (TYPE === 'petal') p.rot += p.vr + 0.01
				draw(p)
				if (p.y > H + 16 || p.x < -24 || p.x > W + 24) parts[i] = spawn(false)
			}
			raf = requestAnimationFrame(step)
		}

		function staticSprinkle() {
			ctx.clearRect(0, 0, W, H)
			const n = Math.round(count() * 0.6)
			for (let i = 0; i < n; i++) draw(spawn(true))
		}

		let rt, onResize, onVis

		function startField() {
			if (running) return
			running = true
			canvas = document.createElement('canvas')
			canvas.id = 'kh-fx'
			canvas.setAttribute('aria-hidden', 'true')
			document.body.appendChild(canvas)
			ctx = canvas.getContext('2d')
			resize()
			build()
			if (reduce) {
				staticSprinkle()
			} else {
				raf = requestAnimationFrame(step)
			}

			onResize = function () {
				clearTimeout(rt)
				rt = setTimeout(function () {
					if (!running) return
					const sameW = window.innerWidth === W
					resize()
					if (sameW && !reduce) return
					build()
					if (reduce) staticSprinkle()
				}, 180)
			}
			onVis = function () {
				if (reduce || !running) return
				if (document.hidden) {
					cancelAnimationFrame(raf)
					raf = 0
				} else if (!raf) {
					raf = requestAnimationFrame(step)
				}
			}
			window.addEventListener('resize', onResize)
			document.addEventListener('visibilitychange', onVis)
		}

		function stopField() {
			if (!running) return
			running = false
			cancelAnimationFrame(raf)
			raf = 0
			window.removeEventListener('resize', onResize)
			document.removeEventListener('visibilitychange', onVis)
			if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas)
			canvas = null
			ctx = null
			parts = []
		}

		return { start: startField, stop: stopField }
	}

	/* --------------------------------------------------- boot ------------- */
	function start() {
		const field = createField()
		cursorField = createCursorTrail()
		if (!animOff()) {
			field.start()
			cursorField.start()
		}
		buildFab(field, cursorField)
		buildMotifs()
		buildOrnament()
		buildGarland()
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', start)
	} else {
		start()
	}
})()
