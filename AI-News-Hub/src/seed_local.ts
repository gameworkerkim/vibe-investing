import { Db } from './db.ts';
import { Service } from './service.ts';

const email = process.env.LOCAL_ADMIN_EMAIL, password = process.env.LOCAL_ADMIN_PASSWORD, handle = process.env.LOCAL_ADMIN_HANDLE || 'admin1';
if (!email || !password) { console.error('LOCAL_ADMIN_EMAIL과 LOCAL_ADMIN_PASSWORD 환경변수가 필요합니다.'); process.exit(1); }
if (password.length < 6) { console.error('LOCAL_ADMIN_PASSWORD는 6자 이상이어야 합니다.'); process.exit(1); }
const db = new Db(process.env.DB_PATH ?? 'dev.sqlite');
const r = new Service(db).setLocalCredential(handle, 'admin', email, password);
console.log(`로컬 이메일 로그인 계정 준비 완료: ${r.email} (${r.handle}, ${r.role})`);
db.close();
