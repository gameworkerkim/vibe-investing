import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { existsSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, test } from "node:test";
import { SlackIngress } from "../src/ingress/receiver.ts";
import { attachIngress, openIngress } from "../src/ingress/sdk-transport.ts";
import { startSocketAdapter, type SocketLike } from "../src/ingress/ws-transport.ts";
import { loadSecrets } from "../src/secrets.ts";
import { FAKE, ROOT, jobCount, mention, openTestDb, tempDir, testConfig, writeFakeSecrets } from "./helpers.ts";

function setup(extra: Record<string, string> = {}) {
  const dir = tempDir();
  writeFakeSecrets(dir);
  const config = testConfig(dir, extra);
  const db = openTestDb(dir);
  const ingress = new SlackIngress({ db, config, isBotEnabled: () => true });
  return {
    dir,
    db,
    config,
    ingress,
    close() {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

class FakeSocket implements SocketLike {
  listeners = new Map<string, Array<(event: { data?: unknown }) => void>>();
  sent: string[] = [];
  closed = false;
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    queueMicrotask(() => this.emit("close", {}));
  }
  addEventListener(type: string, listener: (event: { data?: unknown }) => void) {
    const list = this.listeners.get(type) ?? [];
    list.push(listener);
    this.listeners.set(type, list);
  }
  emit(type: string, event: { data?: unknown }) {
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }
  frame(frame: unknown) {
    this.emit("message", { data: JSON.stringify(frame) });
  }
}

async function settle(rounds = 10) {
  for (let i = 0; i < rounds; i += 1) await new Promise((resolve) => setImmediate(resolve));
}

describe("raw WebSocket Socket Mode transport", () => {
  test("events_api envelope is acked only after the job is committed", async () => {
    const h = setup({ SOCKET_MODE: "true", SOCKET_MODE_URL: "ws://127.0.0.1:1/fake" });
    const sockets: FakeSocket[] = [];
    const handle = startSocketAdapter(
      { config: h.config, secrets: loadSecrets(h.dir), ingress: h.ingress },
      {
        createSocket: () => {
          const socket = new FakeSocket();
          sockets.push(socket);
          return socket;
        },
        sleep: async () => {},
      },
    );
    await settle();
    const socket = sockets[0]!;
    socket.emit("open", {});
    socket.frame({ type: "hello" });
    socket.frame({ type: "events_api", envelope_id: "ENV1", payload: mention("Ev1", "<@UBOTLOCAL> hi", "1700000000.000001") });
    await settle();
    assert.equal(jobCount(h.db), 1);
    assert.deepEqual(socket.sent.map((s) => JSON.parse(s).envelope_id), ["ENV1"]);
    // redelivery with a new envelope id: duplicate, still acked, still one job
    socket.frame({ type: "events_api", envelope_id: "ENV2", payload: mention("Ev1", "<@UBOTLOCAL> hi", "1700000000.000001") });
    await settle();
    assert.equal(jobCount(h.db), 1);
    assert.equal(socket.sent.length, 2);
    // non-event envelopes are acked and dropped
    socket.frame({ type: "slash_commands", envelope_id: "ENV3", payload: {} });
    await settle();
    assert.equal(socket.sent.length, 3);
    assert.equal(jobCount(h.db), 1);
    const status = handle.status();
    assert.equal(status.connected, true);
    assert.equal(status.received, 2);
    assert.equal(status.acked, 3);
    await handle.stop();
    h.close();
  });

  test("storage failure produces no ack and is counted as a failure", async () => {
    const h = setup({ SOCKET_MODE: "true", SOCKET_MODE_URL: "ws://127.0.0.1:1/fake" });
    h.db.exec("CREATE TRIGGER fail_jobs BEFORE INSERT ON jobs BEGIN SELECT RAISE(ABORT, 'synthetic_failure'); END");
    const sockets: FakeSocket[] = [];
    const handle = startSocketAdapter(
      { config: h.config, secrets: loadSecrets(h.dir), ingress: h.ingress },
      { createSocket: () => sockets[sockets.push(new FakeSocket()) - 1]!, sleep: async () => {} },
    );
    await settle();
    const socket = sockets[0]!;
    socket.emit("open", {});
    socket.frame({ type: "events_api", envelope_id: "ENV1", payload: mention("Ev1", "<@UBOTLOCAL> hi", "1700000000.000001") });
    await settle();
    assert.equal(socket.sent.length, 0, "no ack without a commit");
    assert.equal(jobCount(h.db), 0);
    assert.equal(handle.status().failures, 1);
    await handle.stop();
    h.close();
  });

  test("disconnect frame closes the socket and the loop reconnects", async () => {
    const h = setup({ SOCKET_MODE: "true", SOCKET_MODE_URL: "ws://127.0.0.1:1/fake" });
    const sockets: FakeSocket[] = [];
    const handle = startSocketAdapter(
      { config: h.config, secrets: loadSecrets(h.dir), ingress: h.ingress },
      { createSocket: () => sockets[sockets.push(new FakeSocket()) - 1]!, sleep: async () => {} },
    );
    await settle();
    sockets[0]!.emit("open", {});
    sockets[0]!.frame({ type: "disconnect", reason: "refresh_requested" });
    await settle(20);
    assert.ok(sockets.length >= 2, "a new socket must be created after disconnect");
    assert.ok(handle.status().reconnects >= 1);
    await handle.stop();
    h.close();
  });

  test("live socket stays blocked without ALLOW_LIVE_SOCKET", async () => {
    const h = setup({ SOCKET_MODE: "true" });
    let created = 0;
    const handle = startSocketAdapter(
      { config: h.config, secrets: loadSecrets(h.dir), ingress: h.ingress },
      {
        createSocket: () => {
          created += 1;
          return new FakeSocket();
        },
        fetchImpl: async () => {
          throw new Error("must_not_fetch");
        },
      },
    );
    await settle();
    assert.equal(handle.status().reason, "live_socket_blocked");
    assert.equal(created, 0);
    await handle.stop();
    h.close();
  });
});

describe("SDK-style Socket Mode transport", () => {
  const body = mention("EvS1", "<@UBOTLOCAL> hi", "1700000000.000001");

  test("commits before ack, drains on detach and deduplicates", async () => {
    const h = setup();
    const bus = new EventEmitter();
    const reports: string[] = [];
    let acks = 0;
    const stop = attachIngress(bus, h.ingress, (k) => reports.push(k));
    const ack = async () => {
      assert.equal(jobCount(h.db), 1);
      acks += 1;
    };
    bus.emit("app_mention", { body, ack });
    bus.emit("app_mention", { body, ack });
    await stop();
    bus.emit("app_mention", { body, ack });
    await settle();
    assert.equal(jobCount(h.db), 1);
    assert.equal(acks, 2);
    assert.deepEqual(reports, []);
    h.close();
  });

  test("database failure reports ingress_failure and never acks", async () => {
    const h = setup();
    h.db.exec("CREATE TRIGGER fail_jobs BEFORE INSERT ON jobs BEGIN SELECT RAISE(ABORT, 'synthetic_failure'); END");
    const bus = new EventEmitter();
    const reports: string[] = [];
    let acks = 0;
    const stop = attachIngress(bus, h.ingress, (k) => reports.push(k));
    bus.emit("app_mention", {
      body,
      ack: async () => {
        acks += 1;
      },
    });
    await stop();
    assert.equal(acks, 0);
    assert.equal(jobCount(h.db), 0);
    assert.deepEqual(reports, ["ingress_failure"]);
    h.close();
  });

  test("bounded in-flight refuses extra envelopes without ack", async () => {
    const h = setup();
    const bus = new EventEmitter();
    const reports: string[] = [];
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let acks = 0;
    const stop = attachIngress(bus, h.ingress, (k) => reports.push(k), 1);
    bus.emit("app_mention", {
      body,
      ack: async () => {
        await gate;
        acks += 1;
      },
    });
    bus.emit("app_mention", {
      body,
      ack: async () => {
        acks += 10;
      },
    });
    const drained = stop();
    await Promise.resolve();
    assert.equal(acks, 0);
    release();
    await drained;
    assert.equal(acks, 1);
    assert.deepEqual(reports, ["overload"]);
    h.close();
  });

  test("ack timeout is reported, row stays, redelivery deduplicates", async () => {
    const h = setup();
    const bus = new EventEmitter();
    const reports: string[] = [];
    let stop = attachIngress(bus, h.ingress, (k) => reports.push(k), 32, 20);
    bus.emit("app_mention", { body, ack: () => new Promise<void>(() => {}) });
    await stop();
    assert.equal(jobCount(h.db), 1);
    assert.deepEqual(reports, ["ingress_failure"]);
    let retry = 0;
    stop = attachIngress(bus, h.ingress, (k) => reports.push(k), 32, 20);
    bus.emit("app_mention", {
      body,
      ack: async () => {
        retry += 1;
      },
    });
    await stop();
    assert.equal(retry, 1);
    assert.equal(jobCount(h.db), 1);
    h.close();
  });

  test("openIngress start failure cleans up and reports connect_failure", async () => {
    const h = setup();
    const reports: string[] = [];
    const client = Object.assign(new EventEmitter(), {
      start: async () => {
        throw new Error("boom");
      },
      disconnect: async () => {},
    });
    await assert.rejects(openIngress(client, h.ingress, (k) => reports.push(k)), /connect_failure/);
    assert.deepEqual(reports, ["connect_failure"]);
    h.close();
  });

  test("real @slack/socket-mode client (if vendored) acks only after commit", async (t) => {
    const candidates = [
      path.join(ROOT, "node_modules", "@slack", "socket-mode"),
      path.join(ROOT, "..", "container-rehearsal", "sdk", "node_modules", "@slack", "socket-mode"),
    ];
    const found = candidates.find((candidate) => existsSync(candidate));
    if (!found) {
      t.skip("@slack/socket-mode not vendored");
      return;
    }
    const require = createRequire(import.meta.url);
    const { SocketModeClient } = require(found) as { SocketModeClient: new (opts: unknown) => any };
    const h = setup();
    const client = new SocketModeClient({ appToken: FAKE.app, autoReconnectEnabled: false });
    const sent: Array<{ envelope_id: string }> = [];
    const wire = {
      isActive: () => true,
      readyState: 1,
      send(data: string, cb: (error?: Error) => void) {
        assert.equal(jobCount(h.db), 1, "commit must precede acknowledgement");
        sent.push(JSON.parse(data));
        cb();
      },
    };
    const detach = attachIngress(client, h.ingress);
    await client.onWebSocketMessage(JSON.stringify({ type: "events_api", envelope_id: "ENV1", payload: body }), false, wire);
    await client.onWebSocketMessage(JSON.stringify({ type: "events_api", envelope_id: "ENV2", payload: body }), false, wire);
    await detach();
    assert.equal(jobCount(h.db), 1);
    assert.deepEqual(
      sent.map((s) => s.envelope_id),
      ["ENV1", "ENV2"],
    );
    h.close();
  });
});
