// Enter one secret from a TTY (no echo) into DATA_DIR/runtime.secrets.
// Usage: node --experimental-strip-types src/secret-cli.ts SECRET_ID
// The value is validated against the id's format and written with mode 600.
import { loadConfig } from "./config.ts";
import { readSecret } from "./secret-tty.ts";
import { loadSecrets, SECRET_IDS, saveSecret, secretStatus } from "./secrets.ts";

const id = process.argv[2] ?? "";
if (process.argv.length !== 3 || !(SECRET_IDS as readonly string[]).includes(id)) {
  console.error(`usage: secret-cli.ts <${SECRET_IDS.join("|")}>`);
  process.exitCode = 2;
} else {
  const config = loadConfig();
  const store = loadSecrets(config.dataDir);
  console.log(`${id}: enter privately; input is not echoed. Return saves, Ctrl-C cancels.`);
  try {
    let value = await readSecret(process.stdin);
    const saved = saveSecret(store, id, value);
    value = "";
    if (!saved.ok) {
      console.error(`secret_rejected: ${saved.reason}`);
      process.exitCode = 1;
    } else {
      console.log(JSON.stringify({ saved: id, file: store.filePath, keys: secretStatus(store) }));
    }
  } catch {
    console.error("secret_input_failed");
    process.exitCode = 1;
  }
}
