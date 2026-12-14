/**
 * Shared GraftConfig factory for GraftPulse local Graft packages.
 * Mirrors Graftcode's official `GraftConfig` API (`host`, `setHeaders`, `invokeWithHeaders`, `stateless`)
 * and adds optional RPC trace observability for the GraftMesh inspector UI.
 */

function createGraftConfig(serviceName) {
  let _host = "inmemory";
  let _stateless = true;
  let _headers = {};
  const _listeners = new Set();

  function emitTrace(entry) {
    for (const listener of _listeners) {
      try {
        listener(entry);
      } catch {
        // Ignore observer errors so RPC execution is unaffected
      }
    }
  }

  return {
    get host() {
      return _host;
    },
    set host(value) {
      _host = value || "inmemory";
    },
    get Host() {
      return _host;
    },
    set Host(value) {
      _host = value || "inmemory";
    },
    get stateless() {
      return _stateless;
    },
    set stateless(value) {
      _stateless = Boolean(value);
    },
    get Stateless() {
      return _stateless;
    },
    set Stateless(value) {
      _stateless = Boolean(value);
    },
    setHost(value) {
      _host = value || "inmemory";
    },
    setHeaders(headers) {
      _headers = { ...(headers || {}) };
    },
    getHeaders() {
      return { ..._headers };
    },
    async invokeWithHeaders(scopedHeaders, fn) {
      const previous = _headers;
      _headers = { ...previous, ...(scopedHeaders || {}) };
      try {
        return await fn();
      } finally {
        _headers = previous;
      }
    },
    onTrace(listener) {
      _listeners.add(listener);
      return () => _listeners.delete(listener);
    },
    async execute(className, methodName, args, targetFn) {
      if (_host !== "inmemory" && /^wss?:\/\//i.test(_host)) {
        throw new Error(
          `[${serviceName}] GraftConfig.host is set to "${_host}", which requires the live Graftcode Gateway package generated from https://grft.dev. Run scripts/install-grafts.ps1 after starting \`gg\`, or set GRAFT_MODE=inmemory for local execution.`
        );
      }

      const started = performance.now ? performance.now() : Date.now();
      const headersSnapshot = { ..._headers };
      try {
        const result = await targetFn(...args);
        const durationMs = Math.max(
          1,
          Math.round(((performance.now ? performance.now() : Date.now()) - started) * 100) / 100
        );
        emitTrace({
          id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toISOString(),
          service: serviceName,
          target: `${className}.${methodName}`,
          host: _host,
          caller: headersSnapshot["X-Caller-Service"] || "frontend-web",
          correlationId: headersSnapshot["X-Correlation-Id"] || null,
          status: "ok",
          durationMs
        });
        return result;
      } catch (err) {
        const durationMs = Math.max(
          1,
          Math.round(((performance.now ? performance.now() : Date.now()) - started) * 100) / 100
        );
        emitTrace({
          id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toISOString(),
          service: serviceName,
          target: `${className}.${methodName}`,
          host: _host,
          caller: headersSnapshot["X-Caller-Service"] || "frontend-web",
          correlationId: headersSnapshot["X-Correlation-Id"] || null,
          status: "error",
          error: err.message,
          durationMs
        });
        throw err;
      }
    }
  };
}

module.exports = { createGraftConfig };
