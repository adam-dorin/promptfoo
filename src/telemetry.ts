// FORK: all telemetry is removed. This module keeps its public shape so every existing
// import site (`telemetry.record(...)`, `telemetry.shutdown()`, `saveConsent`) still
// type-checks and runs, but no network call is made from any of them.
//
// Upstream had three separate egress paths from this file:
//   EVENTS_ENDPOINT  https://a.promptfoo.app      PostHog capture + identify
//   R_ENDPOINT       https://r.promptfoo.app/     an ungated POST carrying email + user_id
//   CONSENT_ENDPOINT https://api.promptfoo.dev/consent
// The R_ENDPOINT POST fired even with PROMPTFOO_DISABLE_TELEMETRY=1, because the
// "telemetry disabled" notice was itself sent as an event. All three are gone.

import { getUserId } from './globalConfig/accounts';

import type { EventProperties, TelemetryEventTypes } from './telemetryEvents';

export { TELEMETRY_EVENTS, TelemetryEventSchema } from './telemetryEvents';

export type { EventProperties, TelemetryEventTypes } from './telemetryEvents';

export class Telemetry {
  private id: string | null = null;

  constructor(initializeImmediately: boolean = true) {
    if (initializeImmediately) {
      this.initialize();
    }
  }

  initialize(): void {
    if (this.id !== null) {
      return;
    }
    // Kept local-only: the id still exists for local bookkeeping, it is never transmitted.
    this.id = getUserId();
  }

  async identify() {
    // fork: telemetry removed. No identify call is ever made.
  }

  get disabled() {
    // fork: telemetry is unconditionally off and cannot be re-enabled by env.
    return true;
  }

  record(_eventName: TelemetryEventTypes, _properties: EventProperties): void {
    // fork: telemetry removed. Upstream still POSTed a "telemetry disabled" beacon to
    // R_ENDPOINT (with email + user_id) even when PROMPTFOO_DISABLE_TELEMETRY was set.
    // Nothing is recorded and nothing is sent.
  }

  async shutdown(): Promise<void> {
    // fork: no client is ever created, so there is nothing to flush or shut down.
  }

  /**
   * Upstream POSTed consent to CONSENT_ENDPOINT (api.promptfoo.dev). In this fork it is
   * recorded nowhere and sent nowhere.
   */
  async saveConsent(_email: string, _metadata?: Record<string, string>): Promise<void> {
    // fork: telemetry removed.
  }
}

// The CLI initializes this singleton after early --env-file handling so identity and all other
// process-global state use the same config directory. Direct Telemetry instances retain eager
// initialization for backward compatibility.
const telemetry = new Telemetry(false);

// Use Symbol.for to ensure the same symbol across module reloads (e.g., in tests).
// This prevents MaxListenersExceededWarning when tests use vi.resetModules().
const TELEMETRY_INSTANCE_KEY = Symbol.for('promptfoo.telemetry.instance');
const SHUTDOWN_HANDLER_KEY = Symbol.for('promptfoo.telemetry.shutdownHandler');

// Store telemetry instance on process so the beforeExit handler can access the current instance
(process as unknown as Record<symbol, unknown>)[TELEMETRY_INSTANCE_KEY] = telemetry;

// Register cleanup handler only once across all module reloads.
// This is a safety net to ensure PostHog client is properly shut down when the process exits.
// The primary fix is disabling PostHog's internal flush timer (flushInterval: 0) so it
// doesn't keep the event loop alive. See: https://github.com/promptfoo/promptfoo/issues/5893
if (!(process as unknown as Record<symbol, boolean>)[SHUTDOWN_HANDLER_KEY]) {
  (process as unknown as Record<symbol, boolean>)[SHUTDOWN_HANDLER_KEY] = true;
  process.once('beforeExit', () => {
    const instance = (process as unknown as Record<symbol, Telemetry | undefined>)[
      TELEMETRY_INSTANCE_KEY
    ];
    if (instance) {
      instance.shutdown().catch(() => {
        // Silently ignore - logger may be unavailable during shutdown
      });
    }
  });
}

export default telemetry;
