export async function readSecret(input: NodeJS.ReadStream, timeoutMs = 60000): Promise<string> {
  if (!input.isTTY || typeof input.setRawMode !== "function") throw new Error("tty_required");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60000) throw new Error("invalid_timeout");
  const previous = input.isRaw === true;
  return new Promise((resolve, reject) => {
    let value = ""; let done = false;
    const finish = (failed: boolean) => {
      if (done) return; done = true; clearTimeout(timer);
      input.off("data", onData); input.off("error", onFailure); input.off("end", onFailure); input.off("close", onFailure);
      let restored = true;
      try { input.setRawMode(previous); } catch { restored = false; }
      try { input.pause(); } catch { restored = false; }
      const result = value; value = "";
      if (failed || !restored) reject(new Error("secret_input_failed")); else resolve(result);
    };
    const onData = (chunk: Buffer) => {
      if (!Buffer.isBuffer(chunk)) { finish(true); return; }
      for (const byte of chunk) {
        if (byte === 10 || byte === 13) { finish(value.length === 0); return; }
        if (byte < 33 || byte > 126 || value.length >= 512) { finish(true); return; }
        value += String.fromCharCode(byte);
      }
    };
    const onFailure = () => finish(true);
    const timer = setTimeout(onFailure, timeoutMs);
    try {
      input.setRawMode(true); input.on("data", onData);
      input.once("error", onFailure); input.once("end", onFailure); input.once("close", onFailure); input.resume();
    } catch { finish(true); }
  });
}
