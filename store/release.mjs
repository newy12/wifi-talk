// 아이폰 앱을 앱스토어에 올린다. 사용법은 AGENTS.md 의 '앱스토어 배포'
//   npm run appstore status    심사 상태, 빌드, 글, 스크린샷을 읽기만 한다
//   npm run appstore build     public/ 을 앱에 복사하고 빌드해 업로드한다
//   npm run appstore prepare   버전을 만들고(없으면) 빌드, 글, 스크린샷을 넣는다. 제출은 하지 않는다
//   npm run appstore submit    심사에 제출한다
//   npm run appstore cancel    대기 중인 심사를 취소한다
// 키는 .appstore/ 에 있다(깃에 올리지 않는다): AuthKey_<keyId>.p8, config.json { keyId, issuerId }
import { createPrivateKey, createHash, sign } from 'node:crypto'; import { readFileSync, readdirSync, existsSync, mkdirSync, openSync } from 'node:fs'; import { execFileSync, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), KEYS = ROOT + '.appstore/', APP = '6852682796', SHOTS = ROOT + 'store/screenshots/1206x2622/', read = f => readFileSync(ROOT + f, 'utf8');
const stop = m => { console.error('멈춤: ' + m); process.exit(1); }, wait = ms => new Promise(r => setTimeout(r, ms));
if (!existsSync(KEYS + 'config.json')) stop('.appstore/config.json 이 없다. 이 컴퓨터에 키를 먼저 넣는다');
if (execFileSync('git', ['ls-files', '.appstore', '*.p8'], { cwd: ROOT, encoding: 'utf8' }).trim()) stop('키가 깃에 들어가 있다. 먼저 빼고, 키를 새로 만든다');
const { keyId, issuerId } = JSON.parse(readFileSync(KEYS + 'config.json', 'utf8')), key = createPrivateKey(readFileSync(`${KEYS}AuthKey_${keyId}.p8`));
const token = () => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000), h = b({ alg: 'ES256', kid: keyId, typ: 'JWT' }) + '.' + b({ iss: issuerId, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' }); return h + '.' + sign('sha256', Buffer.from(h), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url'); };
const api = async (method, path, data) => { const r = await fetch('https://api.appstoreconnect.apple.com/v1/' + path, { method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: data && JSON.stringify({ data }) }), t = await r.text(), j = t ? JSON.parse(t) : {}; if (!r.ok) throw new Error(`${method} ${path} ${r.status} ${JSON.stringify(j.errors)}`); return j; };
const get = p => api('GET', p), to = (type, id) => ({ data: { type, id } });

// 버전과 빌드 번호는 Xcode 프로젝트에서, 글은 store/appstore.md 의 코드 칸에서 읽는다
const pbx = read('ios/App/App.xcodeproj/project.pbxproj'), one = k => { const s = [...new Set([...pbx.matchAll(new RegExp(k + ' = ([^;]+);', 'g'))].map(m => m[1]))]; if (s.length !== 1) stop(k + ' 값이 여럿이다: ' + s); return s[0]; };
const VER = one('MARKETING_VERSION'), BUILD = one('CURRENT_PROJECT_VERSION'); if (JSON.parse(read('package.json')).version.replace(/\.0$/, '') !== VER) stop('package.json 의 version 과 MARKETING_VERSION 이 다르다');
const md = read('store/appstore.md'), text = head => { const i = md.indexOf(head); if (i < 0) stop(`appstore.md 에 "${head.trim()}" 이 없다`); const m = md.slice(i + head.length).match(/^[\s\S]*?```\n([\s\S]*?)\n```/); return m[1]; };
const TEXT = () => ({ whatsNew: text(`## 새로운 기능 (${VER})`), description: text('\n## 설명 '), keywords: text('\n## 키워드 '), promotionalText: text('\n## 프로모션 문구 ') }), NOTES = () => text('\n- 메모:');
const EDIT = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];

const version = async () => { const q = await get(`apps/${APP}/appStoreVersions?filter[versionString]=${VER}&filter[platform]=IOS&include=build`), v = q.data[0]; return v && { id: v.id, state: v.attributes.appVersionState, release: v.attributes.releaseType, build: q.included?.find(i => i.type === 'builds')?.attributes.version }; };
const korean = async v => (await get(`appStoreVersions/${v.id}/appStoreVersionLocalizations`)).data.find(l => l.attributes.locale === 'ko') || stop('한국어 소개가 없다');
const shotSet = async l => (await get(`appStoreVersionLocalizations/${l.id}/appScreenshotSets`)).data.find(s => s.attributes.screenshotDisplayType === 'APP_IPHONE_61');
const shots = async s => (await get(`appScreenshotSets/${s.id}/appScreenshots?limit=20`)).data, files = () => readdirSync(SHOTS).filter(f => f.endsWith('.jpg')).sort(), md5 = b => createHash('md5').update(b).digest('hex');
// 연령 등급 답 가운데 앱이 정하는 것. 광고가 든 앱이 '아니요'로 두면 심사가 멈춘다 (2026-12-30 에 그랬다)
const RATING = { advertising: /'?admob'?|ADMOB/i.test(read('public/config.js')) };
const rating = async () => { const i = (await get(`apps/${APP}/appInfos`)).data.find(i => i.attributes.state !== 'READY_FOR_DISTRIBUTION'); return i && (await get(`appInfos/${i.id}/ageRatingDeclaration`)).data; };
// 앱스토어에 들어 있는 것과 저장소가 다른 곳을 모은다
async function diff(v) {
  const l = await korean(v), t = TEXT(), out = [], s = await shotSet(l), have = s ? await shots(s) : []; if (v.build !== BUILD) out.push(`빌드 ${v.build} → ${BUILD}`);
  for (const k in t) if ((l.attributes[k] || '').trim() !== t[k].trim()) out.push(k); const n = (await get(`appStoreVersions/${v.id}/appStoreReviewDetail`)).data?.attributes.notes || ''; if (n.trim() !== NOTES().trim()) out.push('심사 메모');
  const g = await rating(); if (g) for (const k in RATING) if (g.attributes[k] !== RATING[k]) out.push('연령 등급 ' + k);
  if (have.map(o => o.attributes.sourceFileChecksum).join() !== files().map(f => md5(readFileSync(SHOTS + f))).join()) out.push('스크린샷'); return out;
}

const DO = {
  async status() {
    for (const v of (await get(`apps/${APP}/appStoreVersions?limit=3`)).data) console.log('버전', v.attributes.versionString, v.attributes.appVersionState);
    for (const b of (await get(`builds?filter[app]=${APP}&sort=-uploadedDate&limit=3`)).data) console.log('빌드', b.attributes.version, b.attributes.processingState, b.attributes.uploadedDate);
    for (const r of (await get(`reviewSubmissions?filter[app]=${APP}&limit=3`)).data) console.log('심사', r.attributes.state, r.attributes.submittedDate);
    const v = await version(); if (!v) return console.log(`저장소는 ${VER} (${BUILD}). 앱스토어에는 아직 이 버전이 없다`); const d = await diff(v); console.log(`저장소 ${VER} (${BUILD}) 와 비교:`, d.length ? '다른 곳 ' + d.join(', ') : '모두 같다');
  },
  async build() {
    if ((await get(`builds?filter[app]=${APP}&filter[version]=${BUILD}&filter[preReleaseVersion.version]=${VER}`)).data.length) stop(`${VER} (${BUILD}) 는 이미 올라가 있다. CURRENT_PROJECT_VERSION 을 올린다`);
    const T = ROOT + 'dist/ios/', arc = `${T}${VER}-${BUILD}.xcarchive`; mkdirSync(T, { recursive: true });
    const run = (name, cmd, args) => { console.log(name); const log = openSync(`${T}${name}.log`, 'w'); if (spawnSync(cmd, args, { cwd: ROOT, stdio: ['ignore', log, log] }).status) stop(`${name} 실패. ${T}${name}.log`); };
    run('sync', 'npm', ['run', 'ios:sync']); run('archive', 'xcodebuild', ['-project', 'ios/App/App.xcodeproj', '-scheme', 'App', '-configuration', 'Release', '-destination', 'generic/platform=iOS', '-derivedDataPath', T + 'dd', '-archivePath', arc, '-allowProvisioningUpdates', 'archive']);
    const app = arc + '/Products/Applications/App.app/', plist = k => execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Print ' + k, app + 'Info.plist'], { encoding: 'utf8' }).trim(); if (plist('CFBundleVersion') !== BUILD || plist('CFBundleShortVersionString') !== VER) stop('묶음의 버전이 다르다');
    if (plist('GADApplicationIdentifier').includes('3940256099942544')) stop('시험용 광고 앱 ID 가 들어 있다'); for (const f of readdirSync(ROOT + 'public').filter(f => /\.(js|css|html)$/.test(f) && f !== 'version.js')) if (md5(readFileSync(ROOT + 'public/' + f)) !== md5(readFileSync(app + 'public/' + f))) stop('앱에 든 ' + f + ' 가 다르다');
    run('upload', 'xcodebuild', ['-exportArchive', '-archivePath', arc, '-exportOptionsPlist', 'store/export.plist', '-exportPath', T + 'out', '-allowProvisioningUpdates']); console.log(`${VER} (${BUILD}) 업로드 끝. 애플 처리에 몇 분 걸린다`);
  },
  async prepare() {
    const t = TEXT(), notes = NOTES(); if (Buffer.byteLength(t.keywords) > 100 || t.description.length > 4000 || t.whatsNew.length > 4000 || t.promotionalText.length > 170 || notes.length > 4000) stop('글이 너무 길다'); if (!files().length || files().length > 10) stop('스크린샷은 1~10장');
    const b = (await get(`builds?filter[app]=${APP}&filter[version]=${BUILD}&filter[preReleaseVersion.version]=${VER}`)).data[0]; if (b?.attributes.processingState !== 'VALID') stop(`빌드 ${BUILD}: ${b?.attributes.processingState || '아직 없다'}`);
    let v = await version(); if (!v) { await api('POST', 'appStoreVersions', { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: VER, releaseType: 'AFTER_APPROVAL' }, relationships: { app: to('apps', APP) } }); v = await version(); console.log('버전 만듦', VER); }
    if (!EDIT.includes(v.state)) stop(`지금은 고칠 수 없다 (${v.state}). 대기 중이면 cancel 을 먼저 한다`); const d = await diff(v), l = await korean(v); if (!d.length) return console.log('바꿀 것이 없다'); console.log('바꿀 것:', d.join(', '));
    if (v.build !== BUILD) await api('PATCH', `appStoreVersions/${v.id}/relationships/build`, { type: 'builds', id: b.id }); await api('PATCH', 'appStoreVersionLocalizations/' + l.id, { type: 'appStoreVersionLocalizations', id: l.id, attributes: t });
    const r = (await get(`appStoreVersions/${v.id}/appStoreReviewDetail`)).data; if (!r) stop('심사 정보(연락처)를 화면에서 한 번 채운다'); await api('PATCH', 'appStoreReviewDetails/' + r.id, { type: 'appStoreReviewDetails', id: r.id, attributes: { notes } });
    const g = await rating(); if (g && d.some(x => x.startsWith('연령 등급'))) await api('PATCH', 'ageRatingDeclarations/' + g.id, { type: 'ageRatingDeclarations', id: g.id, attributes: RATING });
    if (d.includes('스크린샷')) {
      const s = await shotSet(l) || (await api('POST', 'appScreenshotSets', { type: 'appScreenshotSets', attributes: { screenshotDisplayType: 'APP_IPHONE_61' }, relationships: { appStoreVersionLocalization: to('appStoreVersionLocalizations', l.id) } })).data, ids = []; for (const o of await shots(s)) await api('DELETE', 'appScreenshots/' + o.id);
      for (const f of files()) { const buf = readFileSync(SHOTS + f), o = (await api('POST', 'appScreenshots', { type: 'appScreenshots', attributes: { fileName: f, fileSize: buf.length }, relationships: { appScreenshotSet: to('appScreenshotSets', s.id) } })).data; for (const u of o.attributes.uploadOperations) { const q = await fetch(u.url, { method: u.method, headers: Object.fromEntries(u.requestHeaders.map(h => [h.name, h.value])), body: buf.subarray(u.offset, u.offset + u.length) }); if (!q.ok) stop(`${f} 올리기 ${q.status}`); } await api('PATCH', 'appScreenshots/' + o.id, { type: 'appScreenshots', id: o.id, attributes: { uploaded: true, sourceFileChecksum: md5(buf) } }); ids.push(o.id); console.log('올림', f); }
      await api('PATCH', `appScreenshotSets/${s.id}/relationships/appScreenshots`, ids.map(id => ({ type: 'appScreenshots', id }))); for (let i = 0; ; i++) { const st = (await shots(s)).map(o => o.attributes.assetDeliveryState.state); if (st.every(x => x === 'COMPLETE')) break; if (st.includes('FAILED') || i > 40) stop('스크린샷 처리: ' + st); await wait(3000); }
    }
    const left = await diff(await version()); left.length ? stop('아직 다른 곳: ' + left.join(', ')) : console.log('준비 끝. 확인을 받고 submit 을 한다');
  },
  async submit() {
    const v = await version(); if (!v || !EDIT.includes(v.state)) stop('제출할 수 있는 상태가 아니다: ' + v?.state); const d = await diff(v); if (d.length) stop('저장소와 다르다: ' + d.join(', ') + '. prepare 를 먼저 한다');
    const r = (await get(`reviewSubmissions?filter[app]=${APP}&filter[state]=READY_FOR_REVIEW,UNRESOLVED_ISSUES`)).data[0] || (await api('POST', 'reviewSubmissions', { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: to('apps', APP) } })).data;
    const items = (await get(`reviewSubmissions/${r.id}/items`)).data; for (const o of items) if (o.attributes.state === 'REJECTED') await api('PATCH', 'reviewSubmissionItems/' + o.id, { type: 'reviewSubmissionItems', id: o.id, attributes: { resolved: true } });      // 거절된 뒤 고쳐서 다시 낼 때
    if (!items.length) await api('POST', 'reviewSubmissionItems', { type: 'reviewSubmissionItems', relationships: { reviewSubmission: to('reviewSubmissions', r.id), appStoreVersion: to('appStoreVersions', v.id) } });
    await api('PATCH', 'reviewSubmissions/' + r.id, { type: 'reviewSubmissions', id: r.id, attributes: { submitted: true } }); await wait(4000); console.log(VER, (await version()).state);
  },
  async cancel() {
    const r = (await get(`reviewSubmissions?filter[app]=${APP}&filter[state]=WAITING_FOR_REVIEW`)).data; if (r.length !== 1) stop('대기 중인 심사가 ' + r.length + '개'); await api('PATCH', 'reviewSubmissions/' + r[0].id, { type: 'reviewSubmissions', id: r[0].id, attributes: { canceled: true } });
    for (let i = 0; i < 30; i++) { await wait(3000); if ((await get('reviewSubmissions/' + r[0].id)).data.attributes.state === 'COMPLETE') return console.log('취소됨', (await version()).state); } stop('취소가 아직 끝나지 않았다. status 로 본다');
  }
};
const cmd = process.argv[2] || 'status'; if (!DO[cmd]) stop('명령: ' + Object.keys(DO).join(', ')); await DO[cmd]().catch(e => stop(e.message));
