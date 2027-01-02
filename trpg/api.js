const localArchive = ['localhost', '127.0.0.1'].includes(location.hostname)
const archiveApi = localArchive
  ? `http://${location.hostname}:8787`
  : document.querySelector('meta[name="trpg-api"]').content.trim()
const minSharedPasswordLength = 6

const apiMessages = {
  auth_required: '로그인이 필요해요. 편집을 계속하려면 다시 로그인해 주세요.',
  auth_unconfigured: '서버에 인증 설정이 필요해요.',
  forbidden: '이 탁을 편집할 권한이 없어요.',
  conflict: '기록이 바뀌었어요. 새로고침한 뒤 다시 시도해 주세요.',
  invalid_data: '입력값이나 글 길이를 확인해 주세요.',
  invalid_attachment: 'HTML 첨부를 처리할 수 없어요. 파일을 다시 선택해 주세요.',
  invalid_log_url: 'https://로 시작하는 HTML 로그 주소를 입력해 주세요.',
  protected_log_url: '비밀번호로 보호할 HTML은 외부 링크 대신 파일로 첨부해 주세요.',
  attachment_pending: '첨부 파일이 아직 반영 중이에요. 잠시 뒤 다시 열어 주세요.',
  attachment_unavailable: '지금은 첨부 파일을 저장할 수 없어요. 잠시 뒤 다시 시도해 주세요.',
  invalid_url: 'http 또는 https 주소를 입력해 주세요.',
  log_too_large: '플레이로그 HTML 파일은 2 MB까지 첨부할 수 있어요.',
  not_found: '기록을 찾을 수 없어요.',
  password_length: `새 비밀번호는 ${minSharedPasswordLength}자 이상 128자 이하로 입력해 주세요.`,
  invalid_password: '비밀번호를 입력해 주세요.',
  password_required: '로그를 열려면 비밀번호가 필요해요.',
  too_large: '저장할 내용이 너무 커요. 이미지 크기를 줄이거나 외부 이미지 링크를 사용해 주세요.',
  too_many_attempts: '입력 횟수를 초과했어요. 잠시 뒤 다시 시도해 주세요.',
  wrong_password: '비밀번호를 확인해 주세요.',
}

// The Worker validates the scoped credential. The browser does the expensive derivation.
async function passwordCredential(password, scope, creating = false) {
  if (!password.trim() || password.length > 128 || (creating && password.length < minSharedPasswordLength)) {
    throw new Error(creating ? apiMessages.password_length : apiMessages.invalid_password)
  }
  const encoder = new TextEncoder()
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const credential = await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', iterations: 600_000, salt: encoder.encode('mulgyeol-trpg-v1:' + scope),
  }, material, 256)
  return btoa(String.fromCharCode(...new Uint8Array(credential)))
}

async function trpgApi(path, { method = 'GET', body, token } = {}) {
  if (!archiveApi) throw new Error('공개 주소에 연결할 Worker API가 아직 설정되지 않았어요.')
  const headers = new Headers()
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', 'Bearer ' + token)

  let response
  try {
    response = await fetch(archiveApi + '/api' + path, {
      method, headers, credentials: 'include', cache: 'no-store',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('기록 서버에 연결할 수 없어요.')
  }
  if (response.status === 204) return
  const result = await response.json().catch(() => ({}))
  if (response.ok) return result
  const error = new Error(apiMessages[result.error] || '요청을 처리하지 못했어요.')
  error.status = response.status
  throw error
}
