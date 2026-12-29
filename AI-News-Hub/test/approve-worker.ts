import { Db } from '../src/db.ts';
import { Service, type User } from '../src/service.ts';
import { CHECK } from './helpers.ts';
const [, , path, id, start] = process.argv, s = new Service(new Db(path));
const admin = s.db.get("SELECT * FROM users WHERE handle='admin1'") as User;
while (Date.now() < Number(start));
try { s.review(admin, Number(id), 'approve', CHECK); console.log('OK'); } catch (e: any) { console.log(e.code); }
