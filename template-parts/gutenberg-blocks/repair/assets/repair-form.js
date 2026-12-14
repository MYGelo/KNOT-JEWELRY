document.addEventListener('DOMContentLoaded', function () {
	if (typeof knotRepairForm === 'undefined') return;

	const form = document.getElementById('repair-order-form');
	if (!form) return;

	const config = knotRepairForm;
	const alertBox = document.getElementById('repair-form-alert');
	const submitBtn = document.getElementById('repair-form-submit');
	const phoneInput = document.getElementById('repair-phone');

	const LAST_SEND_KEY = 'knot_last_repair_send';
	let formStartTime = Date.now();
	let userInteracted = false;
	let isSubmitting = false;

	const PHONE_PREFIX = '+380 ';
	const NAME_REGEX = /^[\p{L}][\p{L}'-]{1,49}(?:\s+[\p{L}][\p{L}'-]{1,49})*$/u;
	const PHONE_REGEX = /^\+380\d{9}$/;
	const TELEGRAM_REGEX = /^[a-zA-Z0-9_]{5,32}$/;
	const INSTAGRAM_REGEX = /^[a-zA-Z0-9._]{1,30}$/;

	['mousemove', 'scroll', 'keydown', 'touchstart'].forEach(function (evt) {
		document.addEventListener(evt, function () { userInteracted = true; }, { once: true, passive: true });
	});

	// Reset the "too fast" timer whenever the popup is opened / advanced to step 2.
	document.addEventListener('click', function (event) {
		if (event.target.closest('[data-action="togglePopup"][data-target="#repair_popup"]')) formStartTime = Date.now();
		if (event.target.closest('#repair_popup [data-action="nextStep"]')) formStartTime = Date.now();
	});

	if (phoneInput) {
		phoneInput.addEventListener('focus', function () {
			if (!phoneInput.value) phoneInput.value = PHONE_PREFIX;
		});
		phoneInput.addEventListener('input', function () { formatPhoneDisplay(phoneInput.value); });
		phoneInput.addEventListener('blur', function () {
			if (phoneInput.value === PHONE_PREFIX) phoneInput.value = '';
		});
	}

	form.addEventListener('submit', function (event) {
		event.preventDefault();
		if (isSubmitting) return;

		clearErrors();

		const data = collectFormData();
		const errors = validateForm(data);
		if (Object.keys(errors).length) { showErrors(errors); return; }

		const spamError = validateAntiSpam(data);
		if (spamError) { showAlert(spamError); return; }

		isSubmitting = true;
		setSubmitting(true);

		sendToTelegram(data)
			.then(function () {
				localStorage.setItem(LAST_SEND_KEY, String(Date.now()));
				if (config.thankYouUrl) {
					window.location.href = config.thankYouUrl;
				} else {
					showAlert('Дякуємо! Заявку надіслано.');
					form.reset();
				}
			})
			.catch(function () {
				showAlert('Не вдалося надіслати заявку. Спробуйте ще раз або напишіть нам у соцмережах.');
			})
			.finally(function () {
				isSubmitting = false;
				setSubmitting(false);
			});
	});

	// Clear a field's error the moment the user focuses or edits it, so the
	// message never lingers over the input.
	function clearFieldError(el) {
		if (!el || !el.name) return;
		const errorEl = form.querySelector('[data-error-for="' + el.name + '"]');
		if (errorEl) errorEl.innerHTML = '';
		el.classList.remove('is-invalid');
	}
	form.addEventListener('input', function (e) { clearFieldError(e.target); });

	/* -------------------- DATA -------------------- */

	function valueOf(name) {
		const el = form.querySelector('[name="' + name + '"]');
		return el ? el.value.trim() : '';
	}

	function collectFormData() {
		return {
			'full-name': valueOf('full-name'),
			'your-phone': normalizePhone(valueOf('your-phone')),
			'your-telegram': valueOf('your-telegram'),
			'your-instagram': valueOf('your-instagram'),
			'your-message': valueOf('your-message'),
			'privacy-policy': form.querySelector('[name="privacy-policy"]') && form.querySelector('[name="privacy-policy"]').checked ? '1' : '',
			website: valueOf('website'),
			'math-check': valueOf('math-check'),
			'page-link': window.location.href,
		};
	}

	/* -------------------- VALIDATION -------------------- */

	function validateForm(data) {
		const errors = {};

		if (!data['full-name']) {
			errors['full-name'] = 'Вкажіть ім\'я та прізвище';
		} else if (data['full-name'].length > 100 || !NAME_REGEX.test(data['full-name'])) {
			errors['full-name'] = 'Некоректне ім\'я';
		}

		if (!data['your-phone']) {
			errors['your-phone'] = 'Вкажіть номер телефону';
		} else if (!PHONE_REGEX.test(data['your-phone'])) {
			errors['your-phone'] = 'Невірний формат номера';
		}

		if (data['your-telegram'] && !TELEGRAM_REGEX.test(cleanUsername(data['your-telegram']))) {
			errors['your-telegram'] = 'Некоректний Telegram username';
		}

		if (data['your-instagram'] && !INSTAGRAM_REGEX.test(cleanUsername(data['your-instagram']))) {
			errors['your-instagram'] = 'Некоректний Instagram username';
		}

		if (data['your-message'].length > 1000) {
			errors['your-message'] = 'Коментар занадто довгий';
		}

		if (!data['privacy-policy']) {
			errors['privacy-policy'] = 'Потрібна згода з <a href="' + (config.privacyUrl || '/privacy-policy/') + '" target="_blank" rel="noopener noreferrer">правилами</a>';
		}

		return errors;
	}

	function validateAntiSpam(data) {
		if (data.website) return 'Помилка відправки. Спробуйте ще раз.';
		if (data['math-check']) return 'Помилка відправки. Спробуйте ще раз.';
		if (Date.now() - formStartTime < (Number(config.minFormTime) || 2500)) return 'Зачекайте кілька секунд перед відправкою.';
		if (!userInteracted) return 'Помилка відправки. Спробуйте ще раз.';

		const lastSend = localStorage.getItem(LAST_SEND_KEY);
		if (lastSend && Date.now() - Number(lastSend) < (Number(config.resendDelay) || 10000)) {
			return 'Зачекайте трохи перед повторною відправкою.';
		}
		return '';
	}

	/* -------------------- PHONE / USERNAMES -------------------- */

	function getNationalDigits(value) {
		let digits = String(value || '').replace(/\D/g, '');
		if (digits.startsWith('380')) digits = digits.slice(3);
		else if (digits.startsWith('0')) digits = digits.slice(1);
		return digits.slice(0, 9);
	}

	function formatPhoneDisplay(value) {
		const d = getNationalDigits(value);
		let out = PHONE_PREFIX;
		if (d.length > 0) out += d.slice(0, 2);
		if (d.length > 2) out += ' ' + d.slice(2, 5);
		if (d.length > 5) out += ' ' + d.slice(5, 7);
		if (d.length > 7) out += ' ' + d.slice(7, 9);
		phoneInput.value = out;
		phoneInput.setSelectionRange(out.length, out.length);
	}

	function normalizePhone(value) {
		const national = getNationalDigits(value);
		return national.length === 9 ? '+380' + national : '';
	}

	function cleanUsername(value) {
		if (!value) return '';
		value = value.trim();
		if (value.startsWith('http')) {
			try { return new URL(value).pathname.replace(/\//g, ''); } catch (e) { return ''; }
		}
		return value.replace(/^@+/, '');
	}

	function formatTelegram(value) {
		const u = cleanUsername(value);
		return u ? '@' + u : '';
	}

	function formatInstagramLink(value) {
		const u = cleanUsername(value);
		return u ? 'https://www.instagram.com/' + u : '';
	}

	/* -------------------- SEND -------------------- */

	/**
	 * Server-side submission (leads module): the site stores the request in
	 * WordPress and relays it to Telegram itself. Used whenever the page config
	 * carries leadsEndpoint; otherwise the old direct-to-Telegram path runs.
	 */
	function postLead(fields) {
		const body = new URLSearchParams();
		body.append('action', config.leadsAction || 'knot_submit_lead');
		Object.keys(fields).forEach(function (key) {
			const value = fields[key];
			body.append(key, value !== null && typeof value === 'object' ? JSON.stringify(value) : (value == null ? '' : value));
		});

		return fetch(config.leadsEndpoint, { method: 'POST', body: body, credentials: 'same-origin', keepalive: true })
			.then(function (response) { return response.json(); })
			.then(function (result) {
				if (!result || !result.success) {
					throw new Error((result && result.data && result.data.message) || 'Lead error');
				}
				return result;
			});
	}

	// Resolves when `promise` settles or after `ms` ms, whichever is first; never rejects.
	function withTimeout(promise, ms) {
		return new Promise(function (resolve) {
			let settled = false;
			function done() { if (!settled) { settled = true; resolve(); } }
			setTimeout(done, ms);
			promise.then(done, done);
		});
	}

	function sendToTelegram(data) {
		const telegram = formatTelegram(data['your-telegram']);
		const instagramLink = formatInstagramLink(data['your-instagram']);

		const leadSource = (window.knotLeadSource ? window.knotLeadSource() : '') || 'Прямий захід';
		const leadLink = (window.knotCleanLink ? window.knotCleanLink(data['page-link']) : data['page-link']);

		const msgLines = ['🔧 ЗАЯВКА · Ремейд (REMADE)', ''];
		msgLines.push('👤 Ім\'я: ' + data['full-name']);
		msgLines.push('📞 Телефон: ' + data['your-phone']);
		if (telegram) msgLines.push('💬 Telegram: ' + telegram);
		if (instagramLink && instagramLink !== '-') msgLines.push('📷 Instagram: ' + instagramLink);
		if (data['your-message']) msgLines.push('📝 Коментар: ' + data['your-message']);
		msgLines.push('');
		msgLines.push('📣 Джерело: ' + leadSource);
		msgLines.push('🔗 Посилання: ' + leadLink);

		const message = msgLines.filter(function (line) { return line !== null && line !== undefined; }).join('\n');

				const leadPayload = {
				type: 'repair',
				name: data['full-name'],
				phone: data['your-phone'],
				telegram: telegram,
				instagram: instagramLink,
				comment: data['your-message'],
				page: data['page-link'],
				message: message,
			};
		function sendTg() {
			if (window.knotSendTelegram) {
				return window.knotSendTelegram(config.telegramBotToken, config.telegramChatId, message);
			}
			const url = 'https://api.telegram.org/bot' + config.telegramBotToken + '/sendMessage';
			return fetch(url, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ chat_id: config.telegramChatId, text: message }),
			})
				.then(function (r) { return r.json(); })
				.then(function (res) {
					if (!res.ok) throw new Error(res.description || 'Telegram error');
					return res;
				});
		}

		// Server relay (good hosting): store only, the server sends to Telegram.
		if (config.leadsEndpoint && config.leadsRelay) {
			return postLead(leadPayload);
		}

		// Dual mode (InfinityFree etc.): save a durable copy in WP AND let the browser
		// deliver to Telegram. Wait for the WP write to finish (bounded) before resolving,
		// so navigating to the thank-you page can't cancel it — keepalive is unreliable in
		// in-app browsers such as Instagram's.
		if (config.leadsEndpoint) {
			const wpSaved = postLead(leadPayload).catch(function () {});
			return sendTg().then(function (res) {
				return withTimeout(wpSaved, 7000).then(function () { return res; });
			});
		}

		return sendTg();
	}

	/* -------------------- UI -------------------- */

	function clearErrors() {
		form.querySelectorAll('.field-error').forEach(function (el) { el.innerHTML = ''; });
		form.querySelectorAll('.is-invalid').forEach(function (el) { el.classList.remove('is-invalid'); });
		if (alertBox) { alertBox.hidden = true; alertBox.textContent = ''; }
	}

	function showErrors(errors) {
		Object.keys(errors).forEach(function (name) {
			const errorEl = form.querySelector('[data-error-for="' + name + '"]');
			const input = form.querySelector('[name="' + name + '"]');
			// Messages are static, developer-controlled strings; privacy carries a link.
			if (errorEl) errorEl.innerHTML = errors[name];
			if (input) input.classList.add('is-invalid');
		});
		const firstInvalid = form.querySelector('.is-invalid');
		if (firstInvalid) firstInvalid.focus();
	}

	function showAlert(message) {
		if (!alertBox) return;
		alertBox.textContent = message;
		alertBox.hidden = false;
		alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
	}

	function setSubmitting(state) {
		if (!submitBtn) return;
		submitBtn.disabled = state;
		submitBtn.textContent = state ? 'Надсилаємо…' : 'Надіслати заявку';
	}
});

// knot-v2
