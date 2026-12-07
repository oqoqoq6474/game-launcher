const CLIENT_ID = '898872199220-bib1s6hm26mnjr5hpdek22i5ipnd0q8j.apps.googleusercontent.com';
const SCOPES = 'https://www.googleapis.com/auth/drive.appdata';
const BACKUP_FILE_NAME = 'game_launcher_backup.json';
const DRIVE_DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest';

let tokenClient = null;
let accessToken = null;
let tokenExpiresAt = 0;
let driveClientReady = false;

function setSyncStatus(message, isError = false) {
	const status = document.getElementById('sync-status');
	if (!status) return;
	let matchedTranslation = null;
	let valuesForTranslation = {};
	for (const [key, translations] of Object.entries(window.translations || {})) {
		for (const template of Object.values(translations)) {
			const names = [...template.matchAll(/\{(\w+)\}/g)].map(match => match[1]);
			const pattern = template.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{\w+\\\}/g, '(.+?)');
			const match = message.match(new RegExp(`^${pattern}$`));
			if (match) {
				matchedTranslation = [key];
				valuesForTranslation = Object.fromEntries(names.map((name, index) => [name, match[index + 1]]));
				break;
			}
		}
		if (matchedTranslation) break;
	}
	if (matchedTranslation && typeof window.translate === 'function') {
		status.dataset.i18n = matchedTranslation[0];
		Object.keys(status.dataset).filter(name => name.startsWith('i18nValue')).forEach(name => delete status.dataset[name]);
		Object.entries(valuesForTranslation).forEach(([name, value]) => { status.dataset[`i18nValue${name[0].toUpperCase()}${name.slice(1)}`] = value; });
		status.textContent = window.translate(matchedTranslation[0], valuesForTranslation);
	} else {
		delete status.dataset.i18n;
		status.textContent = message;
	}
	status.dataset.error = String(isError);
}

function setSignedIn(profile) {
	document.getElementById('google-signin-button').hidden = true;
	document.getElementById('account-panel').hidden = false;
	document.getElementById('sync-actions').hidden = false;
	document.getElementById('account-email').textContent = profile.email || 'Google account';
	const avatar = document.getElementById('account-avatar');
	avatar.src = typeof profile.picture === 'string' && profile.picture.startsWith('https://')
		? profile.picture
		: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"%3E%3Crect width="48" height="48" rx="24" fill="%23343c34"/%3E%3Ccircle cx="24" cy="18" r="8" fill="%23d7f36a"/%3E%3Cpath d="M8 44c1-10 7-15 16-15s15 5 16 15" fill="%23d7f36a"/%3E%3C/svg%3E';
}

function setSignedOut() {
	document.getElementById('google-signin-button').hidden = false;
	document.getElementById('account-panel').hidden = true;
	document.getElementById('sync-actions').hidden = true;
}

function initializeGoogleAuth() {
	const container = document.getElementById('google-signin-button');
	if (!container) return;
	container.innerHTML = '';
	const signInButton = document.createElement('button');
	signInButton.className = 'login-button';
	signInButton.type = 'button';
	signInButton.textContent = window.translate?.('google-sign-in') || '使用 Google 账号登录';
	signInButton.dataset.i18n = 'google-sign-in';
	container.append(signInButton);

	if (!window.google?.accounts?.oauth2) {
		setSyncStatus('Google 登录组件未能加载，请检查网络连接后刷新。', true);
		return;
	}
	tokenClient = google.accounts.oauth2.initTokenClient({
		client_id: CLIENT_ID,
		scope: `${SCOPES} openid email profile`,
		include_granted_scopes: true,
		callback: handleTokenResponse,
		error_callback: error => setSyncStatus(error.message || 'Google 登录窗口无法打开。', true)
	});

	signInButton.addEventListener('click', () => {
		tokenClient.requestAccessToken({ prompt: accessToken ? '' : 'consent' });
	});
}

async function handleTokenResponse(response) {
	if (response.error) {
		setSyncStatus(`Google 登录失败：${response.error}`, true);
		return;
	}
	accessToken = response.access_token;
	tokenExpiresAt = Date.now() + (Number(response.expires_in) || 3600) * 1000;
	try {
		await initializeDriveClient();
		const profileResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
			headers: { Authorization: `Bearer ${accessToken}` }
		});
		if (!profileResponse.ok) {
			if (profileResponse.status === 401) throw { status: 401 };
			throw new Error('无法读取 Google 账号资料。');
		}
		const profile = await profileResponse.json();
		setSignedIn(profile);
		setSyncStatus(window.translate('sync-signed-in'));
	} catch (error) {
		if (handleExpiredToken(error)) return;
		setSyncStatus(error.message || '初始化 Google Drive 失败。', true);
	}
}

async function initializeDriveClient() {
	if (!window.gapi?.load) throw new Error('Google Drive 客户端未能加载，请刷新页面。');
	if (!driveClientReady) {
		await new Promise((resolve, reject) => {
			gapi.load('client', {
				callback: resolve,
				onerror: () => reject(new Error('Google API 客户端加载失败。')),
				timeout: 10000,
				ontimeout: () => reject(new Error('Google API 客户端加载超时。'))
			});
		});
		await gapi.client.init({ discoveryDocs: [DRIVE_DISCOVERY_DOC] });
		driveClientReady = true;
	}
	gapi.client.setToken({ access_token: accessToken });
}

function requireValidToken() {
	if (!accessToken || Date.now() >= tokenExpiresAt - 30000) {
		const error = new Error('Google 授权已过期，请重新登录后重试。');
		error.status = 401;
		throw error;
	}
	if (!driveClientReady) throw new Error('Drive API 尚未准备好，请重新登录。');
}

function isUnauthorized(error) {
	return error?.status === 401 || error?.result?.error?.code === 401 || error?.error?.status === 401;
}

function handleExpiredToken(error) {
	if (!isUnauthorized(error)) return false;
	accessToken = null;
	tokenExpiresAt = 0;
	if (window.gapi?.client) gapi.client.setToken(null);
	setSignedOut();
	setSyncStatus('Google 授权已过期，请重新登录后重试。', true);
	return true;
}

async function listBackupFiles() {
	const response = await gapi.client.drive.files.list({
		q: `name = '${BACKUP_FILE_NAME}' and 'appDataFolder' in parents and trashed = false`,
		spaces: 'appDataFolder',
		pageSize: 100,
		orderBy: 'modifiedTime desc',
		fields: 'files(id,name,modifiedTime)'
	});
	return response.result?.files || [];
}

async function uploadMedia(fileId, dataObject) {
	const response = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media`, {
		method: 'PATCH',
		headers: {
			Authorization: `Bearer ${accessToken}`,
			'Content-Type': 'application/json; charset=utf-8'
		},
		body: JSON.stringify(dataObject)
	});
	if (response.status === 401) {
		const error = new Error('Google 授权已过期。');
		error.status = 401;
		throw error;
	}
	if (!response.ok) {
		const details = await response.json().catch(() => ({}));
		throw new Error(details.error?.message || `云端文件内容上传失败（${response.status}）。`);
	}
}

async function uploadToDrive(dataObject) {
	try {
		requireValidToken();
		const json = JSON.stringify(dataObject);
		if (typeof json !== 'string') throw new Error('备份数据无法转换为 JSON。');
		const files = await listBackupFiles();
		let fileId;
		if (files.length > 0) {
			fileId = files[0].id;
			await gapi.client.drive.files.update({
				fileId,
				resource: { name: BACKUP_FILE_NAME, mimeType: 'application/json' },
				fields: 'id,name'
			});
		} else {
			const created = await gapi.client.drive.files.create({
				resource: {
					name: BACKUP_FILE_NAME,
					mimeType: 'application/json',
					parents: ['appDataFolder']
				},
				fields: 'id,name'
			});
			fileId = created.result?.id;
			if (!fileId) throw new Error('Google Drive 未返回新备份文件 ID。');
		}
		await uploadMedia(fileId, dataObject);
		return { fileId, name: BACKUP_FILE_NAME };
	} catch (error) {
		if (handleExpiredToken(error)) throw new Error('Google 授权已过期，请重新登录后重试。');
		throw error;
	}
}

async function downloadFromDrive() {
	try {
		requireValidToken();
		const files = await listBackupFiles();
		if (files.length === 0) throw new Error('appDataFolder 中还没有找到备份文件。');
		const response = await gapi.client.drive.files.get({ fileId: files[0].id, alt: 'media' });
		let backup;
		if (typeof response.body === 'string' && response.body) backup = JSON.parse(response.body);
		else if (response.result && typeof response.result === 'object') backup = response.result;
		else throw new Error('云端备份内容为空或格式不正确。');
		if (!backup || !Array.isArray(backup.games) || !backup.settings || typeof backup.settings !== 'object') {
			throw new Error('云端备份格式不正确，未修改本地数据。');
		}
		return backup;
	} catch (error) {
		if (handleExpiredToken(error)) throw new Error('Google 授权已过期，请重新登录后重试。');
		if (error instanceof SyntaxError) throw new Error('云端备份不是有效的 JSON 文件。');
		throw error;
	}
}

window.uploadToDrive = uploadToDrive;
window.downloadFromDrive = downloadFromDrive;
window.setSyncStatus = setSyncStatus;
window.addEventListener('load', initializeGoogleAuth, { once: true });