(() => {
	const languageStorageKey = 'appLanguage';
	const supportedLanguages = ['zh-CN', 'zh-TW', 'en'];
	let currentLanguage = 'zh-CN';
	function translate(key, values = {}) {
		const entry = window.translations?.[key];
		const text = entry?.[currentLanguage] || entry?.['zh-CN'] || key;
		return text.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? values[name.toLowerCase()] ?? match);
	}
	function applyTranslations(root = document) {
		const selector = '[data-i18n], [data-i18n-placeholder], [data-i18n-title], [data-i18n-aria-label], [data-i18n-alt]';
		const elements = [];
		if (root.nodeType === Node.ELEMENT_NODE && root.matches(selector)) elements.push(root);
		if (root.querySelectorAll) elements.push(...root.querySelectorAll(selector));
		elements.forEach(element => {
			const values = {};
			Object.keys(element.dataset).filter(name => name.startsWith('i18nValue')).forEach(name => {
				values[name.slice(9).toLowerCase()] = element.dataset[name];
			});
			const key = element.dataset.i18n;
			if (key) {
				const text = translate(key, values);
				if (element.textContent !== text) element.textContent = text;
			}
			if (element.dataset.i18nPlaceholder) element.placeholder = translate(element.dataset.i18nPlaceholder);
			if (element.dataset.i18nTitle) element.title = translate(element.dataset.i18nTitle, values);
			if (element.dataset.i18nAriaLabel) element.setAttribute('aria-label', translate(element.dataset.i18nAriaLabel, values));
			if (element.dataset.i18nAlt) element.alt = translate(element.dataset.i18nAlt, values);
		});
	}
	function changeLanguage(language) {
		currentLanguage = supportedLanguages.includes(language) ? language : 'zh-CN';
		document.documentElement.lang = currentLanguage;
		try { localStorage.setItem(languageStorageKey, currentLanguage); } catch (error) { console.warn('Unable to save the selected language.', error); }
		const path = decodeURIComponent(location.pathname).toLowerCase();
		let titleKey = 'title-library';
		if (path.endsWith('/setting.html')) titleKey = 'title-settings';
		else if (path.endsWith('/adding_game.html') || path.endsWith('/adding game.html')) titleKey = 'title-add-game';
		else if (path.endsWith('/discover.html')) titleKey = 'title-discover';
		else if (path.endsWith('/sync.html')) titleKey = 'title-cloud-sync';
		else if (new URLSearchParams(location.search).has('id') && !window.getGamesData?.().some(game => String(game.id) === new URLSearchParams(location.search).get('id'))) titleKey = 'title-game-not-found';
		if (!new URLSearchParams(location.search).has('id') || titleKey === 'title-game-not-found') document.title = `Sidequest | ${translate(titleKey)}`;
		const languageSelect = document.getElementById('lang-select');
		if (languageSelect) languageSelect.value = currentLanguage;
		applyTranslations();
	}
	window.translate = translate;
	window.changeLanguage = changeLanguage;
	document.addEventListener('change', event => {
		if (event.target.id === 'lang-select') changeLanguage(event.target.value);
	});
	document.addEventListener('DOMContentLoaded', () => {
		let savedLanguage = 'zh-CN';
		try { savedLanguage = localStorage.getItem(languageStorageKey) || savedLanguage; } catch (error) { console.warn('Unable to read the selected language.', error); }
		changeLanguage(savedLanguage);
		const observer = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => applyTranslations(node))));
		observer.observe(document.body, { childList: true, subtree: true });
	});
	const settingsStorageKey = 'sidequest-settings';
	const storageKey = 'sidequest-games';
	const backgroundStorageKey = 'customBgImage';
	const backgroundColorStorageKey = 'customBgColor';
	const uiConfigStorageKey = 'sidequest-ui-config';
	const currentPath = decodeURIComponent(location.pathname).toLowerCase();
	const games = getGamesData();
	window.getGamesData = getGamesData;
	window.renderGameCards = renderGameCards;
	window.getExportData = getExportData;
	window.importData = importData;
	window.applyBackground = applyBackgroundTheme;
	window.applyBackgroundTheme = applyBackgroundTheme;
	window.applyUIConfig = applyUIConfig;
	window.applyThemeColor = applyThemeColor;
	applyBackgroundTheme();
	applyThemeColor();

	if (currentPath.endsWith('/sync.html') || currentPath === 'sync.html') return;

	if (currentPath.endsWith('/setting.html') || currentPath === 'setting.html') {
		initSettingsPage();
		return;
	}
	if (/\/adding[_ ]game\.html$/.test(currentPath) || /^adding[_ ]game\.html$/.test(currentPath)) {
		initAddingGamePage();
		return;
	}
	if (currentPath.endsWith('/discover.html') || currentPath === 'discover.html') {
		initDiscoverPage();
		return;
	}
	const selectedGameId = new URLSearchParams(location.search).get('id');
	if (selectedGameId !== null) {
		initGameDetailsPage(games.find(game => String(game.id) === selectedGameId));
		return;
	}

	const preferences = loadSettings();

	document.head.insertAdjacentHTML('beforeend', `
		<link rel="preconnect" href="https://fonts.googleapis.com">
		<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
		<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
	`);

	const style = document.createElement('style');
	style.textContent = `
		:root {
			color-scheme: dark;
			--ink: #f2f1e9;
			--muted: #9da69a;
			--line: rgba(232, 241, 222, .12);
			--panel: #1a211b;
			--acid: #d7f36a;
			--mint: #a4d5ba;
			--coral: #ff886e;
			font-family: 'Space Grotesk', sans-serif;
			background: #101510;
			color: var(--ink);
		}
		* { box-sizing: border-box; }
		body {
			margin: 0;
			min-width: 320px;
			min-height: 100vh;
			background:
				radial-gradient(ellipse at 87% 2%, rgba(86, 126, 78, .18), transparent 34rem),
				radial-gradient(ellipse at 10% 70%, rgba(73, 100, 70, .12), transparent 32rem),
				#101510;
		}
		button, input { font: inherit; }
		button { color: inherit; }
		.shell { max-width: 1440px; margin: auto; padding: 0 46px; }
		.topbar {
			height: 78px; display: flex; align-items: center; justify-content: space-between;
			border-bottom: 1px solid var(--line);
		}
		.brand { display: flex; align-items: center; gap: 11px; font-size: 15px; font-weight: 700; letter-spacing: .02em; }
		.brand-link { color: inherit; text-decoration: none; }
		.brand-link:focus-visible { outline: 2px solid var(--acid); outline-offset: 4px; border-radius: 3px; }
		.brand-mark { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 9px; color: #172012; background: var(--acid); font-size: 17px; }
		.top-note { color: var(--muted); font: 11px 'DM Mono', monospace; letter-spacing: .12em; text-transform: uppercase; }
		.settings-link { display: inline-flex; align-items: center; gap: 8px; min-height: 36px; padding: 0 11px; color: var(--ink); background: rgba(255,255,255,.035); border: 1px solid var(--line); border-radius: 4px; text-decoration: none; font-size: 11px; transition: border-color .15s ease, color .15s ease; }
		.settings-link:hover { color: var(--acid); border-color: var(--primary-color, var(--acid)); }
		.top-actions { display: flex; align-items: center; gap: 9px; }
		main { padding: 56px 0 80px; }
		.intro { display: flex; align-items: end; justify-content: space-between; gap: 24px; margin-bottom: 36px; }
		.eyebrow { color: var(--acid); font: 11px 'DM Mono', monospace; letter-spacing: .14em; text-transform: uppercase; }
		h1 { margin: 11px 0 8px; font-size: clamp(36px, 5vw, 58px); line-height: .98; letter-spacing: -.045em; }
		.subtitle { margin: 0; color: var(--muted); font-size: 14px; }
		.library-count { color: var(--muted); font: 12px 'DM Mono', monospace; white-space: nowrap; padding-bottom: 4px; }
		.workspace { display: grid; grid-template-columns: minmax(0, 1fr) 310px; gap: 42px; align-items: start; }
		.library-head { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 0 0 15px; border-bottom: 1px solid var(--line); }
		.section-title { margin: 0; font-size: 16px; font-weight: 600; }
		.search-wrap { position: relative; width: min(250px, 48%); }
		.search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); font-size: 16px; pointer-events: none; }
		.search { width: 100%; height: 38px; padding: 0 12px 0 36px; color: var(--ink); background: rgba(255,255,255,.035); border: 1px solid var(--line); border-radius: 6px; outline: none; font-size: 12px; }
		.search:focus, .field:focus { border-color: rgba(215,243,106,.7); }
		.game-grid { display: grid; grid-template-columns: repeat(var(--game-columns, 3), minmax(0, 1fr)); gap: 17px; padding-top: 20px; }
		.game-grid.compact { gap: 11px; }
		.game-grid.compact .cover { aspect-ratio: 1.9; }
		.game-card { min-width: 0; overflow: hidden; background: rgba(27, 35, 29, .9); border: 1px solid var(--line); border-radius: 7px; transition: transform .18s ease, border-color .18s ease; animation: rise .35s ease both; }
		.game-card:hover { transform: translateY(-3px); border-color: rgba(215,243,106,.42); }
		.game-card-link { display: block; color: inherit; text-decoration: none; }
		.cover { position: relative; display: grid; place-items: center; aspect-ratio: 1.48; overflow: hidden; background: linear-gradient(135deg, #365746, #17241d 72%); }
		.cover::before, .cover::after { content: ''; position: absolute; border: 1px solid rgba(255,255,255,.14); transform: rotate(28deg); }
		.cover::before { width: 145%; height: 55%; top: -18%; left: -20%; }
		.cover::after { width: 90%; height: 150%; right: -48%; top: -24%; transform: rotate(-24deg); }
		.cover.has-image { background-position: center; background-size: cover; }
		.cover.has-image::before, .cover.has-image::after { display: none; }
		.cover-image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
		.cover-symbol { color: rgba(238,247,224,.9); font-size: 42px; line-height: 1; text-shadow: 0 3px 20px rgba(0,0,0,.25); }
		.game-card:nth-child(3n + 2) .cover { background: linear-gradient(135deg, #835342, #332522 75%); }
		.game-card:nth-child(3n) .cover { background: linear-gradient(135deg, #4b5c82, #202537 75%); }
		.cover-label { position: absolute; left: 12px; top: 12px; z-index: 1; padding: 5px 7px; color: #e8eee1; background: rgba(13,18,14,.62); border-radius: 3px; font: 9px 'DM Mono', monospace; text-transform: uppercase; letter-spacing: .1em; }
		.card-body { padding: 13px 13px 12px; }
		.game-name { overflow: hidden; margin: 0; font-size: 14px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
		.game-category { display: inline-block; margin-top: 6px; color: var(--muted); font: 10px 'DM Mono', monospace; }
		.game-rank { position: absolute; z-index: 1; right: 11px; bottom: 8px; color: #fff; font: 700 28px 'DM Mono', monospace; text-shadow: 0 2px 8px rgba(0,0,0,.7); }
		.game-url { display: block; overflow: hidden; margin-top: 4px; color: var(--muted); font: 10px 'DM Mono', monospace; text-overflow: ellipsis; white-space: nowrap; }
		.card-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 14px; }
		.launch { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 32px; padding: 0 11px; color: #182013; background: var(--acid); border: 0; border-radius: 4px; text-decoration: none; font-size: 11px; font-weight: 700; transition: background .15s ease; }
		.launch:hover { filter: brightness(1.08); }
		.remove { width: 30px; height: 30px; display: grid; place-items: center; color: #aeb6aa; background: transparent; border: 1px solid transparent; border-radius: 4px; cursor: pointer; font-size: 16px; }
		.remove:hover { color: var(--coral); border-color: rgba(255,136,110,.3); }
		.empty { grid-column: 1 / -1; padding: 52px 20px; text-align: center; border: 1px dashed rgba(232,241,222,.2); border-radius: 7px; }
		.empty-mark { color: var(--acid); font-size: 28px; }
		.empty h3 { margin: 11px 0 5px; font-size: 17px; }
		.empty p { margin: 0; color: var(--muted); font-size: 12px; }
		.add-panel { padding: 20px; background: linear-gradient(150deg, rgba(30,40,31,.96), rgba(24,30,25,.96)); border: 1px solid var(--line); border-top: 2px solid var(--acid); border-radius: 6px; }
		.add-title { margin: 0 0 5px; font-size: 16px; }
		.add-copy { margin: 0 0 19px; color: var(--muted); font-size: 11px; line-height: 1.5; }
		.add-page-link { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; width: 100%; color: #192013; background: var(--acid); border-radius: 4px; text-decoration: none; font-size: 12px; font-weight: 700; transition: background .15s ease, transform .15s ease; }
		.add-page-link:hover { filter: brightness(1.08); transform: translateY(-1px); }
		.field-label { display: block; margin: 14px 0 7px; color: #c5cdc0; font: 10px 'DM Mono', monospace; letter-spacing: .04em; }
		.field { width: 100%; height: 39px; padding: 0 11px; color: var(--ink); background: rgba(5,9,6,.28); border: 1px solid var(--line); border-radius: 4px; outline: none; font-size: 12px; }
		.field::placeholder, .search::placeholder { color: #778075; }
		.add-button { width: 100%; height: 40px; margin-top: 19px; color: #192013; background: var(--acid); border: 0; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: 700; transition: background .15s ease, transform .15s ease; }
		.add-button:hover { filter: brightness(1.08); transform: translateY(-1px); }
		.form-error { min-height: 15px; margin: 9px 0 0; color: var(--coral); font-size: 11px; }
		.side-note { display: flex; gap: 10px; align-items: flex-start; margin-top: 16px; color: var(--muted); font-size: 10px; line-height: 1.5; }
		.side-note span { color: var(--mint); font-size: 13px; }
		@keyframes rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
		@media (max-width: 1000px) { .shell { padding: 0 28px; } .workspace { grid-template-columns: minmax(0, 1fr) 280px; gap: 25px; } .game-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
		@media (max-width: 700px) { .shell { padding: 0 18px; } main { padding-top: 38px; } .topbar { height: auto; min-height: 78px; padding: 12px 0; gap: 12px; flex-wrap: wrap; } .top-actions { flex-wrap: wrap; justify-content: flex-end; } .workspace { grid-template-columns: 1fr; gap: 28px; } .intro { align-items: start; flex-direction: column; gap: 15px; margin-bottom: 26px; } .library-count { padding: 0; } .add-panel { grid-row: 1; } .game-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; padding-top: 14px; } .top-note { font-size: 9px; } }
		@media (max-width: 430px) { .shell { padding: 0 14px; } .game-grid { grid-template-columns: 1fr; } .cover { aspect-ratio: 1.8; } .library-head { align-items: flex-start; flex-direction: column; gap: 12px; } .search-wrap { width: 100%; } }
	`;
	document.head.append(style);

	document.body.innerHTML = `
		<div class="shell">
			<header class="topbar">
				<a class="brand brand-link" href="index.html" aria-label="SIDEQUEST home" data-i18n-aria-label="brand-home-label"><span class="brand-mark" aria-hidden="true">S</span> SIDEQUEST</a>
				<div class="top-actions">
					<a class="settings-link" href="discover.html" data-i18n="nav-discover">Discover</a>
					<a class="settings-link" id="nav-add-btn" href="adding_game.html"><span class="add-icon" aria-hidden="true">＋</span> <span data-i18n="nav-add-game">Add a game</span></a>
					<a class="settings-link" href="sync.html" data-i18n="nav-cloud-sync">Cloud sync</a>
					<a class="settings-link" id="nav-set-btn" href="setting.html"><span aria-hidden="true">⚙</span> <span data-i18n="nav-settings">Settings</span></a>
				</div>
			</header>
			<main>
				<section class="intro" aria-labelledby="page-title">
					<div>
						<div class="eyebrow" data-i18n="page-library-eyebrow">Personal game library</div>
						<h1 id="page-title" data-i18n="page-library-title">Pick your next quest.</h1>
						<p class="subtitle" data-i18n="page-library-subtitle">A home for the games you keep coming back to.</p>
					</div>
					<div class="library-count" id="game-count" aria-live="polite"></div>
				</section>
				<div class="workspace">
					<section aria-labelledby="library-title">
						<div class="library-head">
							<h2 class="section-title" id="library-title" data-i18n="library-title">Your library</h2>
							<label class="search-wrap">
								<span class="search-icon" aria-hidden="true">⌕</span>
								<input class="search" id="search" type="search" placeholder="Find a game..." aria-label="Search games" data-i18n-placeholder="search-placeholder" data-i18n-aria-label="search-label">
							</label>
						</div>
						<div class="game-grid" id="game-grid"></div>
					</section>
					<aside class="add-panel" aria-labelledby="add-title">
						<h2 class="add-title" id="add-title" data-i18n="add-title">Add a game</h2>
						<p class="add-copy" data-i18n="add-copy">Save another favorite to your personal library.</p>
										<a class="add-page-link" id="home-add-btn" href="adding_game.html"><span class="add-icon" aria-hidden="true">＋</span> &nbsp; <span data-i18n="add-library-button">Add a game</span></a>
						<div class="side-note"><span aria-hidden="true">◈</span><div data-i18n="library-local-note">Your library is saved in this browser, so it's ready next time you visit.</div></div>
					</aside>
				</div>
			</main>
		</div>
	`;

	applyUIConfig();
	const grid = document.getElementById('game-grid');
	const search = document.getElementById('search');
	grid.style.setProperty('--game-columns', String(preferences.columns));
	grid.classList.toggle('compact', preferences.compact);
	applyThemeColor();

	function loadSettings() {
		const defaults = { columns: 3, compact: false };
		try {
			const saved = JSON.parse(localStorage.getItem(settingsStorageKey) || '{}');
			return {
				columns: [2, 3, 4].includes(Number(saved.columns)) ? Number(saved.columns) : defaults.columns,
				compact: saved.compact === true
			};
		} catch {
			return defaults;
		}
	}

	function makeGameId() {
		if (window.crypto?.randomUUID) return window.crypto.randomUUID();
		return `game-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
	}

	function getGamesData() {
		try {
			const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
			if (!Array.isArray(saved)) return [];
			const usedIds = new Set();
			const now = new Date().toISOString();
			let changed = false;
			const normalized = saved.filter(game => game && typeof game === 'object' && !Array.isArray(game) && typeof game.name === 'string')
				.map(game => {
					const normalizedGame = { ...game };
					let id = game.id === undefined || game.id === null ? '' : String(game.id).trim();
					if (!id || usedIds.has(id)) {
						id = makeGameId();
						while (usedIds.has(id)) id = makeGameId();
						changed = true;
					}
					if (game.id !== id) changed = true;
					normalizedGame.id = id;
					usedIds.add(id);

					const playCount = Number(game.playCount);
					if (!Number.isFinite(playCount) || playCount < 0) {
						normalizedGame.playCount = 0;
						changed = true;
					} else {
						normalizedGame.playCount = Math.floor(playCount);
						if (normalizedGame.playCount !== game.playCount) changed = true;
					}

					const timestamp = game.addedAt ? new Date(game.addedAt) : null;
					if (!timestamp || Number.isNaN(timestamp.getTime())) {
						normalizedGame.addedAt = now;
						changed = true;
					} else {
						normalizedGame.addedAt = timestamp.toISOString();
						if (normalizedGame.addedAt !== game.addedAt) changed = true;
					}
					if (typeof game.category !== 'string' || !game.category.trim()) {
						normalizedGame.category = '其他';
						changed = true;
					} else {
						normalizedGame.category = game.category.trim();
						if (normalizedGame.category !== game.category) changed = true;
					}
					return normalizedGame;
				});
			if (saved.length !== normalized.length) changed = true;
			if (changed) {
				try {
					localStorage.setItem(storageKey, JSON.stringify(normalized));
				} catch {}
			}
			return normalized;
		} catch {
			return [];
		}
	}

	function persistGames() {
		localStorage.setItem(storageKey, JSON.stringify(games));
	}

	function getExportData() {
		let settings = {};
		try {
			const savedSettings = JSON.parse(localStorage.getItem(settingsStorageKey) || '{}');
			if (savedSettings && typeof savedSettings === 'object' && !Array.isArray(savedSettings)) {
				settings = savedSettings;
			}
		} catch {
			settings = {};
		}
		return {
			format: 'sidequest-backup',
			version: 1,
			exportedAt: new Date().toISOString(),
			games: getGamesData(),
			settings
		};
	}

	function importData(jsonData) {
		if (!jsonData || typeof jsonData !== 'object' || Array.isArray(jsonData) || !Array.isArray(jsonData.games)) {
			throw new Error('备份格式无效：缺少游戏列表。');
		}
		if (!jsonData.games.every(game => game && typeof game === 'object' && !Array.isArray(game) && typeof game.name === 'string')) {
			throw new Error('备份格式无效：游戏数据不完整。');
		}
		const settings = jsonData.settings && typeof jsonData.settings === 'object' && !Array.isArray(jsonData.settings)
			? jsonData.settings
			: null;
		if (!settings) throw new Error('备份格式无效：设置数据不正确。');

		const gamesJson = JSON.stringify(jsonData.games);
		const settingsJson = JSON.stringify(settings);
		const oldGames = localStorage.getItem(storageKey);
		const oldSettings = localStorage.getItem(settingsStorageKey);
		try {
			localStorage.setItem(storageKey, gamesJson);
			localStorage.setItem(settingsStorageKey, settingsJson);
		} catch {
			try {
				if (oldGames === null) localStorage.removeItem(storageKey);
				else localStorage.setItem(storageKey, oldGames);
				if (oldSettings === null) localStorage.removeItem(settingsStorageKey);
				else localStorage.setItem(settingsStorageKey, oldSettings);
			} catch {}
			throw new Error('无法写入本地存储，请检查浏览器空间或隐私设置。');
		}
		location.reload();
	}

	function safeUrl(value) {
		try {
			const url = new URL(value);
			return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
		} catch {
			return null;
		}
	}

	function render() {
		const query = search.value.trim().toLowerCase();
		const visibleGames = games
			.map((game, index) => ({ ...game, index }))
			.filter(game => game.name.toLowerCase().includes(query));
		const countLabel = document.getElementById('game-count');
		countLabel.dataset.i18n = 'game-count';
		countLabel.dataset.i18nValueCount = String(games.length);
		countLabel.dataset.i18nValueGameWord = games.length === 1 ? 'GAME' : 'GAMES';
		countLabel.textContent = translate('game-count', { count: games.length, gameWord: games.length === 1 ? 'GAME' : 'GAMES' });

		if (!visibleGames.length) {
			const noMatches = games.length > 0 && query;
			grid.innerHTML = `<div class="empty"><div class="empty-mark">${noMatches ? '⌕' : '↗'}</div><h3 data-i18n="${noMatches ? 'empty-search-title' : 'empty-no-games-title'}"></h3><p data-i18n="${noMatches ? 'empty-search-copy' : 'empty-no-games-copy'}"></p></div>`;
			return;
		}

		renderGameCards(visibleGames, 'game-grid', { showRemove: true });
	}

	function escapeHtml(value) {
		return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
	}

	function escapeAttribute(value) {
		return escapeHtml(value).replace(/`/g, '&#96;');
	}

	function categoryTranslationKey(category) {
		return ({ '全部': 'all-categories', '休闲': 'category-casual', '动作': 'category-action', '策略': 'category-strategy', '益智': 'category-puzzle', '其他': 'category-other' })[category] || '';
	}

	function renderGameCards(gamesArray, containerId, options = {}) {
		const container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
		if (!container) return;
		if (!Array.isArray(gamesArray) || gamesArray.length === 0) {
			container.innerHTML = '<div class="empty"><div class="empty-mark">↗</div><h3 data-i18n="empty-category-title"></h3><p data-i18n="empty-category-copy"></p></div>';
			return;
		}

		container.innerHTML = gamesArray.map((game, index) => {
			const image = safeUrl(game.icon || game.image || game.cover || '');
			const iconText = game.icon && !image ? escapeHtml(String(game.icon).slice(0, 8)) : '🎮';
			const rank = options.showRank ? `<span class="game-rank" aria-label="Rank ${index + 1}" data-i18n-aria-label="rank-label" data-i18n-value-rank="${index + 1}">#${index + 1}</span>` : '';
			const removeButton = options.showRemove
				? `<button class="remove" type="button" data-remove="${escapeAttribute(game.id)}" aria-label="Remove ${escapeAttribute(game.name)}" data-i18n-aria-label="remove-game" data-i18n-value-name="${escapeAttribute(game.name)}" title="Remove game" data-i18n-title="remove-game-title">×</button>`
				: '';
			const category = game.category || '其他';
			const categoryKey = categoryTranslationKey(category);
			return `<article class="game-card">
				<a class="game-card-link" href="index.html?id=${encodeURIComponent(game.id)}">
					<div class="cover${image ? ' has-image' : ''}">${image ? `<img class="cover-image" src="${escapeAttribute(image)}" alt="">` : `<span class="cover-symbol" aria-hidden="true">${iconText}</span>`}${rank}</div>
					<div class="card-body">
						<h3 class="game-name" title="${escapeAttribute(game.name)}">${escapeHtml(game.name)}</h3>
						<span class="game-category"${categoryKey ? ` data-i18n="${categoryKey}"` : ''}>${escapeHtml(category)}</span>
					</div>
				</a>
				${removeButton}
			</article>`;
		}).join('');
	}

	search.addEventListener('input', render);
	grid.addEventListener('click', event => {
		const removeButton = event.target.closest('[data-remove]');
		if (!removeButton) return;
		const gameIndex = games.findIndex(game => String(game.id) === removeButton.dataset.remove);
		if (gameIndex < 0) return;
		games.splice(gameIndex, 1);
		persistGames();
		render();
	});

	render();

	function initSettingsPage() {
		const defaults = { columns: 3, compact: false };
		let settings = defaults;
		try {
			const saved = JSON.parse(localStorage.getItem(settingsStorageKey) || '{}');
			settings = {
				columns: [2, 3, 4].includes(Number(saved.columns)) ? Number(saved.columns) : defaults.columns,
				compact: saved.compact === true
			};
		} catch {
			settings = defaults;
		}

		document.title = 'Sidequest | Settings';
		document.head.insertAdjacentHTML('beforeend', `
			<link rel="preconnect" href="https://fonts.googleapis.com">
			<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
			<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
		`);
		const style = document.createElement('style');
		style.textContent = `
			:root { color-scheme: dark; --ink: #f2f1e9; --muted: #9da69a; --line: rgba(232,241,222,.12); --accent: #d7f36a; font-family: 'Space Grotesk', sans-serif; color: var(--ink); background: #101510; }
			* { box-sizing: border-box; }
			body { margin: 0; min-width: 320px; min-height: 100vh; background: radial-gradient(ellipse at 86% 0%, rgba(86,126,78,.18), transparent 34rem), #101510; }
			.shell { max-width: 1100px; margin: auto; padding: 0 42px; }
			.topbar { height: 78px; display: flex; align-items: center; border-bottom: 1px solid var(--line); }
			.brand { display: inline-flex; align-items: center; gap: 11px; color: var(--ink); text-decoration: none; font-size: 15px; font-weight: 700; }
			.brand-mark { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 9px; color: #172012; background: var(--accent); }
			.brand:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; border-radius: 3px; }
			main { max-width: 760px; padding: 58px 0 80px; }
			.eyebrow { color: var(--accent); font: 11px 'DM Mono', monospace; letter-spacing: .14em; text-transform: uppercase; }
			h1 { margin: 12px 0 8px; font-size: clamp(36px, 5vw, 52px); line-height: 1; }
			.subtitle { margin: 0; color: var(--muted); font-size: 14px; }
			.settings-list { margin-top: 38px; border-top: 1px solid var(--line); }
			.appearance-title { margin: 38px 0 0; font-size: 16px; font-weight: 600; }
			.appearance-title + .settings-list { margin-top: 15px; }
			.ui-controls-title { margin: 28px 0 0; font-size: 14px; font-weight: 600; }
			.ui-controls-title + .settings-list { margin-top: 10px; }
			.about-contact { margin-top: 42px; padding-top: 18px; color: var(--muted); border-top: 1px solid var(--line); font-size: 11px; }
			.setting-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(220px, 340px); gap: 30px; align-items: center; padding: 24px 0; border-bottom: 1px solid var(--line); }
			.setting-name { margin: 0; font-size: 14px; font-weight: 600; }
			.setting-description { margin: 5px 0 0; color: var(--muted); font-size: 11px; line-height: 1.5; }
			.options { display: flex; justify-content: flex-end; gap: 9px; }
			.option:focus-visible, .toggle:focus-visible, .ui-toggle:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
			.option { min-width: 55px; height: 36px; padding: 0 13px; color: var(--muted); background: rgba(255,255,255,.035); border: 1px solid var(--line); border-radius: 4px; cursor: pointer; font: 11px 'DM Mono', monospace; }
			.option[aria-pressed="true"] { color: #141a12; background: var(--accent); border-color: var(--accent); }
			.background-controls { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
			#bg-upload, #home-icon-upload, #add-icon-upload { display: none; }
			#bg-color-picker { width: 52px; height: 36px; padding: 3px; background: rgba(255,255,255,.035); border: 1px solid var(--line); border-radius: 4px; cursor: pointer; }
			#theme-color-picker { width: 52px; height: 36px; padding: 3px; background: rgba(255,255,255,.035); border: 1px solid var(--line); border-radius: 4px; cursor: pointer; }
			.upload-change-button { min-width: 96px; color: var(--ink); }
			.option:hover { color: var(--accent); border-color: var(--primary-color, var(--accent)); }
			.add-icon { display: inline-flex; align-items: center; justify-content: center; }
			.ui-toggle { width: 42px; height: 24px; position: relative; appearance: none; background: #343c34; border: 1px solid var(--line); border-radius: 99px; cursor: pointer; transition: background .15s ease; }
			.ui-toggle::after { content: ''; position: absolute; width: 16px; height: 16px; left: 3px; top: 3px; background: #e7e9df; border-radius: 50%; transition: transform .15s ease; }
			.ui-toggle:checked { background: var(--accent); }
			.ui-toggle:checked::after { transform: translateX(18px); background: #172012; }
			.crop-modal { position: fixed; inset: 0; z-index: 10000; display: grid; place-items: center; padding: 20px; background: rgba(0,0,0,.76); }
			.crop-modal[hidden] { display: none; }
			.crop-dialog { width: min(760px, 100%); padding: 22px; background: #1a211b; border: 1px solid var(--line); border-top: 2px solid var(--accent); border-radius: 6px; box-shadow: 0 20px 70px rgba(0,0,0,.5); }
			.crop-dialog h2 { margin: 0 0 16px; font-size: 17px; }
			.crop-container { width: 100%; height: 400px; overflow: hidden; background: #0c100d; }
			.crop-container img { display: block; max-width: 100%; }
			.crop-tools, .crop-actions { display: flex; flex-wrap: wrap; gap: 9px; margin-top: 14px; }
			.crop-actions { justify-content: flex-end; }
			.crop-modal .option { color: var(--ink); }
			.crop-modal .option.primary { color: #141a12; background: var(--accent); border-color: var(--accent); }
			@media (max-width: 620px) { .crop-dialog { padding: 16px; } .crop-container { height: min(400px, 52vh); } .crop-actions .option { flex: 1; } }
			.toggle { width: 42px; height: 24px; position: relative; appearance: none; background: #343c34; border: 1px solid var(--line); border-radius: 99px; cursor: pointer; transition: background .15s ease; }
			.toggle::after { content: ''; position: absolute; width: 16px; height: 16px; left: 3px; top: 3px; background: #e7e9df; border-radius: 50%; transition: transform .15s ease; }
			.toggle:checked { background: var(--accent); }
			.toggle:checked::after { transform: translateX(18px); background: #172012; }
			.save-note { display: flex; align-items: center; gap: 8px; margin-top: 22px; color: var(--muted); font: 11px 'DM Mono', monospace; }
			.save-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); }
			@media (max-width: 620px) { .shell { padding: 0 18px; } main { padding-top: 42px; } .setting-row { grid-template-columns: 1fr; gap: 17px; } .options { justify-content: flex-start; } .background-controls { align-items: flex-start; } }
		`;
		document.head.append(style);
		document.body.innerHTML = `
			<div class="shell">
				<header class="topbar"><a class="brand" href="index.html" aria-label="SIDEQUEST home"><span class="brand-mark" aria-hidden="true">S</span> SIDEQUEST</a></header>
				<main>
					<div class="eyebrow" data-i18n="page-settings-eyebrow">Personalize your launcher</div>
					<h1 data-i18n="page-settings-title">Settings</h1>
					<p class="subtitle" data-i18n="page-settings-subtitle">Make your library feel like yours.</p>
					<section aria-labelledby="general-settings-title">
						<h2 class="appearance-title" id="general-settings-title" data-i18n="general-settings">General settings</h2>
						<div class="settings-list">
							<section class="setting-row" aria-labelledby="language-title">
								<div><h3 class="setting-name" id="language-title" data-i18n="language-label">Language</h3><p class="setting-description" data-i18n="language-description">Choose the display language for SideQuest.</p></div>
								<select class="option" id="lang-select" aria-label="Language">
									<option value="zh-CN">简体中文</option>
									<option value="zh-TW">繁體中文</option>
									<option value="en">English</option>
								</select>
							</section>
						</div>
					</section>
					<section aria-labelledby="appearance-title">
					<h2 class="appearance-title" id="appearance-title" data-i18n="appearance-settings">个性化 / 外观设置</h2>
					<div class="settings-list">
						<section class="setting-row" aria-labelledby="columns-title">
							<div><h2 class="setting-name" id="columns-title" data-i18n="games-per-row">Games per row</h2><p class="setting-description" data-i18n="games-per-row-description">Set the number of game cards shown on wider screens.</p></div>
							<div class="options" id="columns-options" aria-label="Games per row" data-i18n-aria-label="games-per-row">
								<button class="option" type="button" data-columns="2" aria-pressed="false">2</button>
								<button class="option" type="button" data-columns="3" aria-pressed="false">3</button>
								<button class="option" type="button" data-columns="4" aria-pressed="false">4</button>
							</div>
						</section>
						<section class="setting-row" aria-labelledby="compact-title">
							<div><h2 class="setting-name" id="compact-title" data-i18n="compact-cards">Compact game cards</h2><p class="setting-description" data-i18n="compact-cards-description">Use shorter cover areas to fit more of your library on screen.</p></div>
							<input class="toggle" id="compact-toggle" type="checkbox" aria-label="Compact game cards" data-i18n-aria-label="compact-cards">
						</section>
						<section class="setting-row" aria-labelledby="background-title">
							<div><h2 class="setting-name" id="background-title" data-i18n="custom-background">自定义背景图片</h2><p class="setting-description" data-i18n="custom-background-description">建议上传小于 2MB 的图片，以免影响加载速度。</p></div>
							<div class="background-controls">
								<input type="file" id="bg-upload" accept="image/*" aria-label="上传背景图片" data-i18n-aria-label="upload-background">
								<button class="option upload-change-button" id="bg-upload-change" type="button" data-i18n="change">更改</button>
								<button class="option" id="reset-background" type="button" data-i18n="reset-background">恢复默认背景</button>
							</div>
						</section>
						<section class="setting-row" aria-labelledby="background-color-title">
							<div><h2 class="setting-name" id="background-color-title" data-i18n="background-color">背景颜色</h2><p class="setting-description" data-i18n="background-color-description">没有背景图片时直接使用该颜色；有图片时会叠加柔和色调。</p></div>
							<div class="background-controls">
								<input type="color" id="bg-color-picker" value="#121212" aria-label="选择背景颜色" data-i18n-aria-label="choose-background-color">
								<button class="option" id="reset-background-color" type="button" data-i18n="reset-background-color">恢复默认背景色</button>
							</div>
						</section>
						<h3 class="ui-controls-title" data-i18n="interface-controls">界面元素控制</h3>
						<div class="settings-list">
							<section class="setting-row" aria-labelledby="immersive-mode-title">
								<div><h3 class="setting-name" id="immersive-mode-title" data-i18n="immersive-mode">沉浸模式（隐藏所有导航按钮）</h3><p class="setting-description" data-i18n="immersive-description">设置自定义背景后开启；移到屏幕顶部或聚焦导航栏即可再次显示按钮。</p></div>
								<input class="ui-toggle" id="immersive-mode-toggle" type="checkbox" aria-label="沉浸模式（隐藏所有导航按钮）" data-i18n-aria-label="immersive-mode">
							</section>
							<section class="setting-row" aria-labelledby="theme-color-title">
								<div><h3 class="setting-name" id="theme-color-title" data-i18n="button-theme-color">按钮主题颜色</h3><p class="setting-description" data-i18n="button-theme-description">更改按钮、链接和已启用开关的强调颜色。</p></div>
								<div class="background-controls">
									<input type="color" id="theme-color-picker" value="#d7f36a" aria-label="按钮主题颜色" data-i18n-aria-label="button-theme-color">
									<button class="option" id="reset-theme-color" type="button" data-i18n="reset-color">恢复默认颜色</button>
								</div>
							</section>
							<section class="setting-row" aria-labelledby="home-icon-title">
								<div><h3 class="setting-name" id="home-icon-title" data-i18n="custom-home-icon">自定义主页图标</h3></div>
								<div class="background-controls">
									<input type="file" id="home-icon-upload" accept="image/*" aria-label="上传自定义主页图标" data-i18n-aria-label="upload-home-icon">
									<button class="option upload-change-button" id="home-icon-upload-change" type="button" data-i18n="change">更改</button>
									<button class="option" id="reset-home-icon" type="button" data-i18n="reset-icon">恢复默认图标</button>
								</div>
							</section>
							<section class="setting-row" aria-labelledby="add-icon-title">
								<div><h3 class="setting-name" id="add-icon-title" data-i18n="custom-add-icon">自定义「添加游戏」按钮图标</h3></div>
								<div class="background-controls">
									<input type="file" id="add-icon-upload" accept="image/*" aria-label="上传添加游戏按钮图标" data-i18n-aria-label="upload-add-icon">
									<button class="option upload-change-button" id="add-icon-upload-change" type="button" data-i18n="change">更改</button>
									<button class="option" id="reset-add-icon" type="button" data-i18n="reset-icon">恢复默认图标</button>
								</div>
							</section>
						</div>
						<section class="setting-row" aria-labelledby="cloud-sync-title">
							<div><h2 class="setting-name" id="cloud-sync-title" data-i18n="cloud-sync">云同步（Google Drive）</h2><p class="setting-description" data-i18n="cloud-sync-description">使用 Google Drive 管理云端备份。</p></div>
							<div class="options"><button class="option" id="cloud-sync-button" type="button" data-i18n="cloud-sync-manage">前往云同步管理</button></div>
						</section>
					</div>
					</section>
					<div class="save-note" role="status"><span class="save-dot"></span> <span data-i18n="save-automatically">Changes save automatically</span></div>
				</main>
				<footer class="about-contact" data-i18n="about-contact">关于与联络：如有问题请联系：92916072</footer>
			</div>
			<div class="crop-modal" id="crop-modal" role="presentation" hidden>
				<section class="crop-dialog" role="dialog" aria-modal="true" aria-labelledby="crop-title">
					<h2 id="crop-title" data-i18n="crop-title">编辑背景图片</h2>
					<div class="crop-container"><img id="crop-image" alt="背景图片裁切预览" data-i18n-alt="crop-preview-alt"></div>
					<div class="crop-tools" aria-label="图片编辑工具" data-i18n-aria-label="image-tools">
						<button class="option" id="crop-zoom-out" type="button" data-i18n="zoom-out">缩小</button>
						<button class="option" id="crop-zoom-in" type="button" data-i18n="zoom-in">放大</button>
						<button class="option" id="crop-rotate-left" type="button" data-i18n="rotate-left">向左旋转 90 度</button>
						<button class="option" id="crop-rotate-right" type="button" data-i18n="rotate-right">向右旋转 90 度</button>
					</div>
					<div class="crop-actions">
						<button class="option" id="crop-cancel" type="button" data-i18n="cancel">取消</button>
						<button class="option primary" id="crop-apply" type="button" data-i18n="crop-apply">确定并应用</button>
					</div>
				</section>
			</div>
		`;

		applyUIConfig();
		const columnOptions = document.getElementById('columns-options');
		const compactToggle = document.getElementById('compact-toggle');
		const backgroundUpload = document.getElementById('bg-upload');
		const resetBackgroundButton = document.getElementById('reset-background');
		const backgroundColorPicker = document.getElementById('bg-color-picker');
		const resetBackgroundColorButton = document.getElementById('reset-background-color');
		const themeColorPicker = document.getElementById('theme-color-picker');
		const resetThemeColorButton = document.getElementById('reset-theme-color');
		const immersiveModeToggle = document.getElementById('immersive-mode-toggle');
		const homeIconUpload = document.getElementById('home-icon-upload');
		const resetHomeIconButton = document.getElementById('reset-home-icon');
		const addIconUpload = document.getElementById('add-icon-upload');
		const resetAddIconButton = document.getElementById('reset-add-icon');
		const uiConfig = loadUIConfig();
		immersiveModeToggle.checked = uiConfig.immersiveMode;
		backgroundColorPicker.value = loadBackgroundColor() || '#121212';
		themeColorPicker.value = loadThemeColor() || '#d7f36a';
		const cropModal = document.getElementById('crop-modal');
		const cropImage = document.getElementById('crop-image');
		let cropper = null;
		function updateSelection() {
			columnOptions.querySelectorAll('[data-columns]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.columns) === settings.columns)));
			compactToggle.checked = settings.compact;
			applyThemeColor();
		}
		function saveSettings() {
			localStorage.setItem(settingsStorageKey, JSON.stringify(settings));
			updateSelection();
		}
		document.getElementById('bg-upload-change').addEventListener('click', () => backgroundUpload.click());
		document.getElementById('home-icon-upload-change').addEventListener('click', () => homeIconUpload.click());
		document.getElementById('add-icon-upload-change').addEventListener('click', () => addIconUpload.click());
		columnOptions.addEventListener('click', event => {
			const button = event.target.closest('[data-columns]');
			if (!button) return;
			settings.columns = Number(button.dataset.columns);
			saveSettings();
		});
		compactToggle.addEventListener('change', () => {
			settings.compact = compactToggle.checked;
			saveSettings();
		});
		document.getElementById('cloud-sync-button').addEventListener('click', () => {
			window.location.href = 'sync.html';
		});
		backgroundUpload.addEventListener('change', () => {
			const [file] = backgroundUpload.files;
			if (!file) return;
			if (!file.type.startsWith('image/')) {
				alert(translate('alert-image-invalid'));
				backgroundUpload.value = '';
				return;
			}

			const reader = new FileReader();
			reader.addEventListener('load', () => {
				if (typeof reader.result !== 'string') {
					alert(translate('alert-image-read'));
					return;
				}
				openCropper(reader.result);
			});
			reader.addEventListener('error', () => {
				console.error('Unable to read the selected background image.', reader.error);
				alert(translate('alert-image-read-failed'));
			});
			reader.readAsDataURL(file);
		});
		function closeCropper() {
			if (cropper) {
				cropper.destroy();
				cropper = null;
			}
			cropModal.hidden = true;
			cropImage.removeAttribute('src');
			backgroundUpload.value = '';
		}
		function openCropper(imageDataUrl) {
			if (typeof window.Cropper !== 'function') {
				console.error('Cropper.js failed to load.');
				alert(translate('alert-cropper-load'));
				return;
			}
			if (cropper) cropper.destroy();
			cropModal.hidden = false;
			cropImage.onload = () => {
				cropper = new window.Cropper(cropImage, {
					aspectRatio: 16 / 9,
					viewMode: 1,
					autoCropArea: 1,
					movable: true,
					zoomable: true,
					rotatable: true,
					scalable: true,
					background: false
				});
			};
			cropImage.onerror = () => {
				console.error('Unable to load the selected image into the crop editor.');
				closeCropper();
				alert(translate('alert-image-open'));
			};
			cropImage.src = imageDataUrl;
		}
		document.getElementById('crop-zoom-in').addEventListener('click', () => cropper?.zoom(0.1));
		document.getElementById('crop-zoom-out').addEventListener('click', () => cropper?.zoom(-0.1));
		document.getElementById('crop-rotate-left').addEventListener('click', () => cropper?.rotate(-90));
		document.getElementById('crop-rotate-right').addEventListener('click', () => cropper?.rotate(90));
		document.getElementById('crop-cancel').addEventListener('click', closeCropper);
		cropModal.addEventListener('click', event => {
			if (event.target === cropModal) closeCropper();
		});
		document.getElementById('crop-apply').addEventListener('click', () => {
			if (!cropper) return;
			try {
				const canvas = cropper.getCroppedCanvas({ imageSmoothingQuality: 'high' });
				if (!canvas) throw new Error('Cropper could not create the cropped image.');
				const croppedImage = canvas.toDataURL('image/jpeg', 0.8);
				localStorage.setItem(backgroundStorageKey, croppedImage);
				closeCropper();
				applyBackgroundTheme();
			} catch (error) {
				console.error('Unable to apply the cropped background image.', error);
				alert(translate('alert-image-save'));
			}
		});
		themeColorPicker.addEventListener('input', () => {
			try {
				localStorage.setItem('themeColor', themeColorPicker.value);
				applyThemeColor();
			} catch (error) {
				console.error('Unable to save the theme color.', error);
				alert(translate('alert-theme-save'));
			}
		});
		resetThemeColorButton.addEventListener('click', () => {
			try {
				localStorage.removeItem('themeColor');
				themeColorPicker.value = '#d7f36a';
				applyThemeColor();
			} catch (error) {
				console.error('Unable to reset the theme color.', error);
				alert(translate('alert-color-reset'));
			}
		});
		resetBackgroundButton.addEventListener('click', () => {
			try {
				localStorage.removeItem(backgroundStorageKey);
				applyBackgroundTheme();
			} catch (error) {
				console.error('Unable to remove the custom background image.', error);
				alert(translate('alert-background-reset'));
			}
		});
		backgroundColorPicker.addEventListener('input', () => {
			try {
				localStorage.setItem(backgroundColorStorageKey, backgroundColorPicker.value);
				applyBackgroundTheme();
			} catch (error) {
				console.error('Unable to save the custom background color.', error);
				alert(translate('alert-background-color-save'));
			}
		});
		resetBackgroundColorButton.addEventListener('click', () => {
			try {
				localStorage.removeItem(backgroundColorStorageKey);
				backgroundColorPicker.value = '#121212';
				applyBackgroundTheme();
			} catch (error) {
				console.error('Unable to reset the custom background color.', error);
				alert(translate('alert-background-color-reset'));
			}
		});
		immersiveModeToggle.addEventListener('change', () => {
			saveUIConfig({ immersiveMode: immersiveModeToggle.checked });
		});
		homeIconUpload.addEventListener('change', () => {
			const [file] = homeIconUpload.files;
			if (!file) return;
			if (!file.type.startsWith('image/')) {
				alert(translate('alert-image-invalid'));
				homeIconUpload.value = '';
				return;
			}
			const reader = new FileReader();
			reader.addEventListener('load', () => {
				if (typeof reader.result !== 'string') {
					alert(translate('alert-icon-read'));
					return;
				}
				const image = new Image();
				image.onload = () => {
					const scale = Math.min(1, 100 / Math.max(image.naturalWidth, image.naturalHeight));
					const canvas = document.createElement('canvas');
					canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
					canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
					const context = canvas.getContext('2d');
					if (!context) {
						alert(translate('alert-icon-process'));
						return;
					}
					context.drawImage(image, 0, 0, canvas.width, canvas.height);
					try {
						saveUIConfig({ customHomeIcon: canvas.toDataURL('image/png') });
						applyUIConfig();
						homeIconUpload.value = '';
					} catch (error) {
						console.error('Unable to save the custom home icon.', error);
						alert(translate('alert-icon-save'));
					}
				};
				image.onerror = () => {
					console.error('Unable to load the selected home icon image.');
					alert(translate('alert-icon-open'));
				};
				image.src = reader.result;
			});
			reader.addEventListener('error', () => {
				console.error('Unable to read the selected home icon image.', reader.error);
				alert(translate('alert-icon-read-failed'));
			});
			reader.readAsDataURL(file);
		});
		resetHomeIconButton.addEventListener('click', () => {
			saveUIConfig({ customHomeIcon: '' });
			applyUIConfig();
		});
		addIconUpload.addEventListener('change', () => {
			const [file] = addIconUpload.files;
			if (!file) return;
			if (!file.type.startsWith('image/')) {
				alert(translate('alert-image-invalid'));
				addIconUpload.value = '';
				return;
			}
			const reader = new FileReader();
			reader.addEventListener('load', () => {
				if (typeof reader.result !== 'string') {
					alert(translate('alert-icon-read'));
					return;
				}
				const image = new Image();
				image.onload = () => {
					const scale = Math.min(1, 100 / Math.max(image.naturalWidth, image.naturalHeight));
					const canvas = document.createElement('canvas');
					canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
					canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
					const context = canvas.getContext('2d');
					if (!context) {
						alert(translate('alert-icon-process'));
						return;
					}
					context.drawImage(image, 0, 0, canvas.width, canvas.height);
					try {
						localStorage.setItem('customAddIcon', canvas.toDataURL('image/png'));
						applyUIConfig();
						addIconUpload.value = '';
					} catch (error) {
						console.error('Unable to save the custom add-game icon.', error);
						alert(translate('alert-icon-save'));
					}
				};
				image.onerror = () => {
					console.error('Unable to load the selected add-game icon image.');
					alert(translate('alert-icon-open'));
				};
				image.src = reader.result;
			});
			reader.addEventListener('error', () => {
				console.error('Unable to read the selected add-game icon image.', reader.error);
				alert(translate('alert-icon-read-failed'));
			});
			reader.readAsDataURL(file);
		});
		resetAddIconButton.addEventListener('click', () => {
			try {
				localStorage.removeItem('customAddIcon');
				applyUIConfig();
			} catch (error) {
				console.error('Unable to remove the custom add-game icon.', error);
				alert(translate('alert-icon-reset'));
			}
		});
		updateSelection();
	}

	function loadUIConfig() {
		const defaults = { immersiveMode: false, customHomeIcon: '' };
		try {
			const saved = JSON.parse(localStorage.getItem(uiConfigStorageKey) || '{}');
			if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return defaults;
			return {
				immersiveMode: saved.immersiveMode === true,
				customHomeIcon: typeof saved.customHomeIcon === 'string' && /^data:image\/(?:png|jpeg|webp);base64,/i.test(saved.customHomeIcon)
					? saved.customHomeIcon
					: ''
			};
		} catch (error) {
			console.error('Unable to read the interface configuration.', error);
			return defaults;
		}
	}

	function saveUIConfig(changes) {
		const config = { ...loadUIConfig(), ...changes };
		try {
			localStorage.setItem(uiConfigStorageKey, JSON.stringify(config));
		} catch (error) {
			console.error('Unable to save the interface configuration.', error);
			alert(translate('alert-settings-save'));
			return false;
		}
		applyUIConfig();
		return true;
	}

	function applyUIConfig() {
		const config = loadUIConfig();
		let hasCustomBackground = false;
		try {
			hasCustomBackground = Boolean(localStorage.getItem(backgroundStorageKey));
		} catch (error) {
			console.error('Unable to check whether a custom background is active.', error);
		}
		document.body.classList.toggle('immersive-mode', config.immersiveMode && hasCustomBackground);
		const customAddIcon = (() => {
			try {
				const savedIcon = localStorage.getItem('customAddIcon') || '';
				return /^data:image\/(?:png|jpeg|webp);base64,/i.test(savedIcon) ? savedIcon : '';
			} catch (error) {
				console.error('Unable to read the custom add-game icon.', error);
				return '';
			}
		})();
		document.querySelectorAll('#nav-add-btn .add-icon, #home-add-btn .add-icon').forEach(icon => {
			icon.replaceChildren();
			if (customAddIcon) {
				const image = document.createElement('img');
				image.src = customAddIcon;
				image.alt = '';
				image.width = 24;
				image.height = 24;
				image.style.objectFit = 'contain';
				icon.append(image);
			} else {
				icon.textContent = '＋';
			}
		});
		document.querySelectorAll('.brand-mark').forEach(mark => {
			if (!mark.dataset.defaultContent) mark.dataset.defaultContent = mark.textContent;
			mark.replaceChildren();
			if (config.customHomeIcon) {
				const image = document.createElement('img');
				image.src = config.customHomeIcon;
				image.alt = '';
				image.width = 24;
				image.height = 24;
				image.style.objectFit = 'contain';
				mark.append(image);
			} else {
				mark.textContent = mark.dataset.defaultContent;
			}
		});
		let immersiveStyle = document.getElementById('immersive-mode-style');
		if (!immersiveStyle) {
			immersiveStyle = document.createElement('style');
			immersiveStyle.id = 'immersive-mode-style';
			document.head.append(immersiveStyle);
		}
		immersiveStyle.textContent = `
			.immersive-mode .topbar a,
			.immersive-mode .topbar button {
				opacity: 0;
				pointer-events: none;
				transition: opacity .2s ease;
			}
			.immersive-mode .topbar:hover a,
			.immersive-mode .topbar:hover button,
			.immersive-mode .topbar:focus-within a,
			.immersive-mode .topbar:focus-within button {
				opacity: 1;
				pointer-events: auto;
			}
		`;
	}

	function loadThemeColor() {
		try {
			const color = localStorage.getItem('themeColor') || '';
			return /^#[0-9a-f]{6}$/i.test(color) ? color : '';
		} catch (error) {
			console.error('Unable to read the theme color.', error);
			return '';
		}
	}

	function applyThemeColor() {
		const root = document.documentElement;
		const color = loadThemeColor();
		const themeStyle = document.getElementById('theme-color-style');
		if (!color) {
			root.style.removeProperty('--primary-color');
			root.style.removeProperty('--primary-contrast');
			root.style.removeProperty('--accent');
			root.style.removeProperty('--acid');
			if (themeStyle) themeStyle.remove();
			return;
		}

		const channels = [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16) / 255)
			.map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
		const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
		root.style.setProperty('--primary-color', color);
		root.style.setProperty('--primary-contrast', luminance > 0.179 ? '#172012' : '#ffffff');
		root.style.setProperty('--accent', 'var(--primary-color)');
		root.style.setProperty('--acid', 'var(--primary-color)');

		let style = themeStyle;
		if (!style) {
			style = document.createElement('style');
			style.id = 'theme-color-style';
			document.head.append(style);
		}
		style.textContent = `
			.brand-mark,
			.launch,
			.add-page-link,
			.add-button,
			.launch-button,
			.option[aria-pressed="true"],
			.crop-modal .option.primary,
			.category-tab[aria-pressed="true"],
			.action-button:not(.secondary),
			.login-button {
				color: var(--primary-contrast) !important;
			}
			.settings-link:hover,
			.nav-links a:hover,
			.nav-links a[aria-current="page"],
			.eyebrow,
			.empty-mark,
			.back-link {
				color: var(--primary-color) !important;
			}
			.option[aria-pressed="true"],
			.crop-modal .option.primary,
			.category-tab[aria-pressed="true"] {
				background-color: var(--primary-color);
				border-color: var(--primary-color);
			}
			.ui-toggle:checked,
			.toggle:checked {
				background-color: var(--primary-color);
			}
		`;
	}

	function loadBackgroundColor() {
		try {
			const color = localStorage.getItem(backgroundColorStorageKey) || '';
			return /^#[0-9a-f]{6}$/i.test(color) ? color : '';
		} catch (error) {
			console.error('Unable to read the custom background color.', error);
			return '';
		}
	}

	function applyBackgroundTheme() {
		let image;
		try {
			image = localStorage.getItem(backgroundStorageKey);
		} catch (error) {
			console.error('Unable to read the custom background image.', error);
		}
		const color = loadBackgroundColor();
		const bodyStyle = document.body.style;
		if (color) {
			bodyStyle.backgroundColor = color;
		} else {
			bodyStyle.removeProperty('background-color');
		}

		if (image && color) {
			const red = parseInt(color.slice(1, 3), 16);
			const green = parseInt(color.slice(3, 5), 16);
			const blue = parseInt(color.slice(5, 7), 16);
			bodyStyle.backgroundImage = `linear-gradient(rgba(${red}, ${green}, ${blue}, .22), rgba(${red}, ${green}, ${blue}, .22)), url("${image}")`;
			bodyStyle.backgroundSize = 'cover, cover';
			bodyStyle.backgroundPosition = 'center, center';
		} else if (image) {
			bodyStyle.backgroundImage = `url("${image}")`;
			bodyStyle.backgroundSize = 'cover';
			bodyStyle.backgroundPosition = 'center';
		} else {
			bodyStyle.removeProperty('background-image');
			bodyStyle.removeProperty('background-size');
			bodyStyle.removeProperty('background-position');
		}
		applyUIConfig();
	}

	function initAddingGamePage() {
		const preferences = loadSettings();
		document.title = 'Sidequest | Add a Game';
		document.head.insertAdjacentHTML('beforeend', `
			<link rel="preconnect" href="https://fonts.googleapis.com">
			<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
			<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
		`);
		const style = document.createElement('style');
		style.textContent = `
			:root { color-scheme: dark; --ink: #f2f1e9; --muted: #9da69a; --line: rgba(232,241,222,.12); --accent: #d7f36a; font-family: 'Space Grotesk', sans-serif; color: var(--ink); background: #101510; }
			* { box-sizing: border-box; }
			body { margin: 0; min-width: 320px; min-height: 100vh; background: radial-gradient(ellipse at 86% 0%, rgba(86,126,78,.18), transparent 34rem), #101510; }
			.shell { max-width: 1100px; margin: auto; padding: 0 42px; }
			.topbar { height: 78px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--line); }
			.brand { display: inline-flex; align-items: center; gap: 11px; color: var(--ink); text-decoration: none; font-size: 15px; font-weight: 700; }
			.brand-mark { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 9px; color: #172012; background: var(--accent); }
			.brand:focus-visible, .settings-link:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; border-radius: 3px; }
			.settings-link { color: var(--muted); text-decoration: none; font-size: 12px; }
			.settings-link:hover { color: var(--accent); }
			main { max-width: 680px; padding: 58px 0 80px; }
			.eyebrow { color: var(--accent); font: 11px 'DM Mono', monospace; letter-spacing: .14em; text-transform: uppercase; }
			h1 { margin: 12px 0 8px; font-size: clamp(36px, 5vw, 52px); line-height: 1; }
			.subtitle { margin: 0; color: var(--muted); font-size: 14px; }
			.form-panel { margin-top: 34px; padding: 24px; background: linear-gradient(150deg, rgba(30,40,31,.96), rgba(24,30,25,.96)); border: 1px solid var(--line); border-top: 2px solid var(--accent); border-radius: 6px; }
			.field-label { display: block; margin: 16px 0 7px; color: #c5cdc0; font: 10px 'DM Mono', monospace; letter-spacing: .04em; }
			.field { width: 100%; height: 42px; padding: 0 11px; color: var(--ink); background: rgba(5,9,6,.28); border: 1px solid var(--line); border-radius: 4px; outline: none; font-size: 12px; }
			.field:focus { border-color: var(--accent); }
			.field::placeholder { color: #778075; }
			.form-error { min-height: 17px; margin: 10px 0 0; color: #ff886e; font-size: 11px; }
			.add-button { width: 100%; height: 42px; margin-top: 13px; color: #192013; background: var(--accent); border: 0; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: 700; transition: filter .15s ease, transform .15s ease; }
			.add-button:hover { filter: brightness(1.08); transform: translateY(-1px); }
			.success-note { min-height: 18px; margin: 14px 0 0; color: #a4d5ba; font-size: 12px; }
			.library-note { margin: 16px 0 0; color: var(--muted); font: 10px 'DM Mono', monospace; }
			@media (max-width: 620px) { .shell { padding: 0 18px; } main { padding-top: 42px; } .form-panel { padding: 19px; } }
		`;
		document.head.append(style);
		document.body.innerHTML = `
			<div class="shell">
				<header class="topbar">
					<a class="brand" href="index.html" aria-label="SIDEQUEST home"><span class="brand-mark" aria-hidden="true">S</span> SIDEQUEST</a>
					<a class="settings-link" id="add-set-btn" href="setting.html" data-i18n="nav-settings">Settings</a>
				</header>
				<main>
					<div class="eyebrow" data-i18n="page-library-eyebrow">Personal game library</div>
					<h1 data-i18n="page-add-title">Add a game</h1>
					<p class="subtitle" data-i18n="page-add-subtitle">Add a title and link. You can include cover art too.</p>
					<section class="form-panel" aria-label="New game details" data-i18n-aria-label="new-game-details">
						<form id="add-form" novalidate>
							<label class="field-label" for="game-name" data-i18n="game-name">GAME NAME</label>
							<input class="field" id="game-name" name="name" maxlength="60" placeholder="e.g. Stardew Valley" data-i18n-placeholder="game-name-placeholder" required>
							<label class="field-label" for="game-link" data-i18n="game-link">GAME LINK</label>
								<input class="field" id="game-link" name="url" type="url" placeholder="https://..." required>
							<label class="field-label" for="game-image" data-i18n="cover-image-optional">COVER IMAGE URL (OPTIONAL)</label>
								<input class="field" id="game-image" name="image" type="url" placeholder="https://...">
							<label class="field-label" for="game-category" data-i18n="category">CATEGORY</label>
							<select class="field" id="game-category" name="category">
								<option value="休闲" data-i18n="category-casual">休闲</option>
								<option value="动作" data-i18n="category-action">动作</option>
								<option value="策略" data-i18n="category-strategy">策略</option>
								<option value="益智" data-i18n="category-puzzle">益智</option>
								<option value="其他" data-i18n="category-other">其他</option>
							</select>
							<p class="form-error" id="form-error" role="alert"></p>
							<button class="add-button" type="submit">＋ &nbsp; <span data-i18n="add-to-library">Add to library</span></button>
						</form>
						<p class="success-note" id="success-note" role="status"></p>
					</section>
					<p class="library-note" id="library-note"></p>
				</main>
			</div>
		`;

		applyUIConfig();
		const form = document.getElementById('add-form');
		const error = document.getElementById('form-error');
		const success = document.getElementById('success-note');
		const libraryNote = document.getElementById('library-note');
		function updateLibraryNote() {
			libraryNote.dataset.i18n = 'library-game-count';
			libraryNote.dataset.i18nValueCount = String(games.length);
			libraryNote.dataset.i18nValueGameWord = games.length === 1 ? 'game' : 'games';
			libraryNote.textContent = translate('library-game-count', { count: games.length, gameWord: games.length === 1 ? 'game' : 'games' });
		}
		updateLibraryNote();
		form.addEventListener('submit', event => {
			event.preventDefault();
			const name = form.elements.name.value.trim();
			const url = safeUrl(form.elements.url.value.trim());
			const imageInput = form.elements.image.value.trim();
			const image = imageInput ? safeUrl(imageInput) : '';
			const category = form.elements.category.value || '其他';
			if (!name) {
				error.dataset.i18n = 'validation-name';
				error.textContent = translate('validation-name');
				form.elements.name.focus();
				return;
			}
			if (!url) {
				error.dataset.i18n = 'validation-link';
				error.textContent = translate('validation-link');
				form.elements.url.focus();
				return;
			}
			if (imageInput && !image) {
				error.dataset.i18n = 'validation-cover';
				error.textContent = translate('validation-cover');
				form.elements.image.focus();
				return;
			}
			games.unshift({
				id: makeGameId(),
				name,
				url,
				image,
				icon: image,
				category,
				addedAt: new Date().toISOString(),
				playCount: 0
			});
			persistGames();
			form.reset();
			delete error.dataset.i18n;
			error.textContent = '';
			success.dataset.i18n = 'game-added';
			success.dataset.i18nValueName = name;
			success.textContent = translate('game-added', { name });
			updateLibraryNote();
			form.elements.name.focus();
		});
	}

	function initDiscoverPage() {
		const preferences = loadSettings();
		document.title = 'Sidequest | Discover';
		document.head.insertAdjacentHTML('beforeend', `
			<link rel="preconnect" href="https://fonts.googleapis.com">
			<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
			<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
		`);
		const style = document.createElement('style');
		style.textContent = `
			:root { color-scheme: dark; --ink: #f2f1e9; --muted: #9da69a; --line: rgba(232,241,222,.12); --accent: #d7f36a; font-family: 'Space Grotesk', sans-serif; color: var(--ink); background: #101510; }
			* { box-sizing: border-box; }
			body { margin: 0; min-width: 320px; min-height: 100vh; background: radial-gradient(ellipse at 87% 2%, rgba(86,126,78,.18), transparent 34rem), #101510; }
			.shell { max-width: 1440px; margin: auto; padding: 0 42px; }
			.topbar { min-height: 78px; display: flex; align-items: center; justify-content: space-between; gap: 20px; border-bottom: 1px solid var(--line); }
			.brand { display: inline-flex; align-items: center; gap: 11px; color: var(--ink); text-decoration: none; font-size: 15px; font-weight: 700; }
			.brand-mark { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 9px; color: #172012; background: var(--accent); }
			.nav-links { display: flex; flex-wrap: wrap; gap: 8px; }
			.nav-links a { min-height: 36px; display: inline-flex; align-items: center; padding: 0 11px; color: var(--muted); border: 1px solid transparent; border-radius: 4px; text-decoration: none; font-size: 11px; }
			.nav-links a:hover, .nav-links a[aria-current="page"] { color: var(--accent); border-color: var(--line); }
			main { padding: 48px 0 80px; }
			.intro { margin-bottom: 35px; }
			.eyebrow { color: var(--accent); font: 11px 'DM Mono', monospace; letter-spacing: .14em; text-transform: uppercase; }
			h1 { margin: 11px 0 8px; font-size: clamp(36px, 5vw, 56px); line-height: 1; }
			.subtitle { margin: 0; color: var(--muted); font-size: 14px; }
			.discover-section { margin-top: 37px; }
			.section-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
			.section-heading h2 { margin: 0; font-size: 18px; }
			.section-heading p { margin: 0; color: var(--muted); font: 10px 'DM Mono', monospace; }
			.discover-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(205px, 1fr)); gap: 15px; }
			.discover-strip { display: flex; overflow-x: auto; gap: 14px; padding: 2px 2px 12px; scrollbar-color: #53604e transparent; }
			.discover-strip .game-card { flex: 0 0 230px; }
			.game-card { min-width: 0; overflow: hidden; background: rgba(27,35,29,.9); border: 1px solid var(--line); border-radius: 6px; transition: transform .18s ease, border-color .18s ease; }
			.game-card:hover { transform: translateY(-3px); border-color: color-mix(in srgb, var(--accent), transparent 40%); }
			.game-card-link { display: block; color: inherit; text-decoration: none; }
			.cover { position: relative; display: grid; place-items: center; aspect-ratio: 1.55; overflow: hidden; background: linear-gradient(135deg, #365746, #17241d 72%); }
			.cover::before, .cover::after { content: ''; position: absolute; border: 1px solid rgba(255,255,255,.14); transform: rotate(28deg); }
			.cover::before { width: 145%; height: 55%; top: -18%; left: -20%; }
			.cover::after { width: 90%; height: 150%; right: -48%; top: -24%; transform: rotate(-24deg); }
			.cover.has-image::before, .cover.has-image::after { display: none; }
			.cover-image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
			.cover-symbol { color: rgba(238,247,224,.9); font-size: 42px; line-height: 1; text-shadow: 0 3px 20px rgba(0,0,0,.25); }
			.game-rank { position: absolute; z-index: 1; right: 11px; bottom: 8px; color: #fff; font: 700 27px 'DM Mono', monospace; text-shadow: 0 2px 8px rgba(0,0,0,.8); }
			.card-body { padding: 13px; }
			.game-name { overflow: hidden; margin: 0; font-size: 14px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
			.game-category { display: inline-block; margin-top: 6px; color: var(--muted); font: 10px 'DM Mono', monospace; }
			.category-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; }
			.category-tab { min-height: 34px; padding: 0 14px; color: var(--muted); background: rgba(255,255,255,.035); border: 1px solid var(--line); border-radius: 999px; cursor: pointer; font-size: 11px; }
			.category-tab[aria-pressed="true"] { color: #182013; background: var(--accent); border-color: var(--accent); }
			.empty { grid-column: 1 / -1; padding: 38px 20px; color: var(--muted); text-align: center; border: 1px dashed var(--line); border-radius: 6px; }
			.empty-mark { color: var(--accent); font-size: 25px; }
			.empty h3 { margin: 9px 0 4px; color: var(--ink); font-size: 16px; }
			.empty p { margin: 0; font-size: 12px; }
			@media (max-width: 650px) { .shell { padding: 0 18px; } .topbar { padding: 12px 0; align-items: flex-start; flex-direction: column; } main { padding-top: 35px; } .discover-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .discover-strip .game-card { flex-basis: 205px; } }
			@media (max-width: 400px) { .discover-grid { grid-template-columns: 1fr; } }
		`;
		document.head.append(style);
		document.body.innerHTML = `
			<div class="shell">
				<header class="topbar">
					<a class="brand" href="index.html"><span class="brand-mark" aria-hidden="true">S</span> SIDEQUEST</a>
					<nav class="nav-links" aria-label="Main navigation" data-i18n-aria-label="nav-main">
						<a href="index.html" data-i18n="nav-library">Library</a>
						<a href="discover.html" aria-current="page" data-i18n="nav-discover">Discover</a>
						<a id="nav-add-btn" href="adding_game.html"><span class="add-icon" aria-hidden="true">＋</span> <span data-i18n="nav-add-game">Add game</span></a>
						<a href="sync.html" data-i18n="nav-cloud-sync">Cloud sync</a>
						<a id="discover-set-btn" href="setting.html" data-i18n="nav-settings">Settings</a>
					</nav>
				</header>
				<main>
					<section class="intro"><div class="eyebrow" data-i18n="page-discover-eyebrow">Explore the collection</div><h1 data-i18n="page-discover-title">Discover games.</h1><p class="subtitle" data-i18n="page-discover-subtitle">Find something new to play from your library.</p></section>
					<section class="discover-section" aria-labelledby="popular-title">
						<div class="section-heading"><h2 id="popular-title" data-i18n="popular-games">热门榜单</h2><p data-i18n="most-played">按游玩次数排列</p></div>
						<div class="discover-strip" id="popular-games"></div>
					</section>
					<section class="discover-section" aria-labelledby="recent-title">
						<div class="section-heading"><h2 id="recent-title" data-i18n="recent-games">最新上架</h2><p data-i18n="recently-added">最近添加的游戏</p></div>
						<div class="discover-strip" id="recent-games"></div>
					</section>
					<section class="discover-section" aria-labelledby="category-title">
						<div class="section-heading"><h2 id="category-title" data-i18n="category-collections">分类专题</h2><p data-i18n="browse-by-type">按类型浏览</p></div>
						<div class="category-tabs" id="category-tabs" role="group" aria-label="游戏分类" data-i18n-aria-label="game-categories"></div>
						<div class="discover-grid" id="category-games"></div>
					</section>
				</main>
			</div>
		`;

		applyUIConfig();
		const popular = [...games].sort((a, b) => b.playCount - a.playCount).slice(0, 10);
		const recent = [...games].sort((a, b) => Date.parse(b.addedAt) - Date.parse(a.addedAt)).slice(0, 10);
		renderGameCards(popular, 'popular-games', { showRank: true });
		renderGameCards(recent, 'recent-games');

		const categories = ['全部', '休闲', '动作', '策略', '其他', ...new Set(games.map(game => game.category))];
		const uniqueCategories = [...new Set(categories)];
		const tabs = document.getElementById('category-tabs');
		let selectedCategory = '全部';
		function renderCategory() {
			tabs.innerHTML = uniqueCategories.map(category =>
				`<button class="category-tab" type="button" data-category="${escapeAttribute(category)}" aria-pressed="${category === selectedCategory}"${categoryTranslationKey(category) ? ` data-i18n="${categoryTranslationKey(category)}"` : ''}>${escapeHtml(category)}</button>`
			).join('');
			const filtered = selectedCategory === '全部' ? games : games.filter(game => game.category === selectedCategory);
			renderGameCards(filtered, 'category-games');
		}
		tabs.addEventListener('click', event => {
			const tab = event.target.closest('[data-category]');
			if (!tab) return;
			selectedCategory = tab.dataset.category;
			renderCategory();
		});
		renderCategory();
	}

	function initGameDetailsPage(game) {
		const preferences = loadSettings();
		document.title = game ? `Sidequest | ${game.name}` : 'Sidequest | Game Not Found';
		if (game) {
			game.playCount += 1;
			persistGames();
		}
		const style = document.createElement('style');
		style.textContent = `
			:root { color-scheme: dark; --ink: #f2f1e9; --muted: #9da69a; --line: rgba(232,241,222,.12); --accent: #d7f36a; font-family: 'Space Grotesk', sans-serif; color: var(--ink); background: #101510; }
			* { box-sizing: border-box; }
			body { margin: 0; min-width: 320px; min-height: 100vh; background: radial-gradient(ellipse at 87% 2%, rgba(86,126,78,.18), transparent 34rem), #101510; }
			.shell { max-width: 1100px; margin: auto; padding: 0 42px; }
			.topbar { min-height: 78px; display: flex; align-items: center; border-bottom: 1px solid var(--line); }
			.brand { display: inline-flex; align-items: center; gap: 11px; color: var(--ink); text-decoration: none; font-size: 15px; font-weight: 700; }
			.brand-mark { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 9px; color: #172012; background: var(--accent); }
			main { max-width: 820px; padding: 56px 0 80px; }
			.detail-layout { display: grid; grid-template-columns: minmax(230px, .85fr) minmax(0, 1fr); gap: 34px; align-items: center; }
			.detail-cover { display: grid; place-items: center; aspect-ratio: 1; overflow: hidden; position: relative; border: 1px solid var(--line); border-radius: 7px; background: linear-gradient(135deg, #365746, #17241d 72%); }
			.detail-cover img { width: 100%; height: 100%; object-fit: cover; }
			.detail-icon { color: rgba(238,247,224,.9); font-size: 76px; }
			.eyebrow { color: var(--accent); font: 11px 'DM Mono', monospace; letter-spacing: .14em; text-transform: uppercase; }
			h1 { margin: 12px 0 10px; font-size: clamp(34px, 5vw, 52px); line-height: 1; }
			.category { color: var(--muted); font: 11px 'DM Mono', monospace; }
			.play-count { margin: 22px 0; color: var(--muted); font-size: 12px; }
			.launch-button { display: inline-flex; align-items: center; justify-content: center; min-height: 42px; padding: 0 17px; color: #172012; background: var(--accent); border-radius: 4px; text-decoration: none; font-size: 12px; font-weight: 700; }
			.launch-button:hover { filter: brightness(1.08); }
			.missing { padding: 50px 0; }
			.back-link { display: inline-block; margin-top: 22px; color: var(--accent); font-size: 12px; text-decoration: none; }
			@media (max-width: 620px) { .shell { padding: 0 18px; } main { padding-top: 38px; } .detail-layout { grid-template-columns: 1fr; gap: 25px; } .detail-cover { max-width: 380px; width: 100%; } }
		`;
		document.head.append(style);
		document.body.innerHTML = `<div class="shell"><header class="topbar"><a class="brand" href="index.html"><span class="brand-mark" aria-hidden="true">S</span> SIDEQUEST</a></header><main>${game ? renderDetails(game) : '<section class="missing"><h1 data-i18n="page-game-not-found">Game not found</h1><p data-i18n="game-removed-copy">This game may have been removed from your library.</p><a class="back-link" href="discover.html" data-i18n="back-to-discover">Back to discover</a></section>'}</main></div>`;
		applyUIConfig();

		function renderDetails(selectedGame) {
			const image = safeUrl(selectedGame.icon || selectedGame.image || selectedGame.cover || '');
			const launchUrl = safeUrl(selectedGame.url || selectedGame.link || '');
			const icon = selectedGame.icon && !image ? escapeHtml(String(selectedGame.icon).slice(0, 8)) : '🎮';
			const category = selectedGame.category || '其他';
			const categoryKey = categoryTranslationKey(category);
			return `<section class="detail-layout"><div class="detail-cover">${image ? `<img src="${escapeAttribute(image)}" alt="">` : `<span class="detail-icon" aria-hidden="true">${icon}</span>`}</div><div><div class="eyebrow" data-i18n="game-details">Game details</div><h1>${escapeHtml(selectedGame.name)}</h1><div class="category"${categoryKey ? ` data-i18n="${categoryKey}"` : ''}>${escapeHtml(category)}</div><p class="play-count" data-i18n="play-count" data-i18n-value-count="${selectedGame.playCount}">${translate('play-count', { count: selectedGame.playCount })}</p>${launchUrl ? `<a class="launch-button" href="${escapeAttribute(launchUrl)}" target="_blank" rel="noopener noreferrer"><span data-i18n="play-game">Play game</span> ↗</a>` : '<p data-i18n="invalid-launch-link">This game does not have a valid launch link.</p>'}<br><a class="back-link" href="discover.html" data-i18n="back-to-discover">Back to discover</a></div></section>`;
		}
	}
})();
