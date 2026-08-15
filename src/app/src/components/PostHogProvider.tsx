import React from 'react';

// FORK: PostHog is removed from the web UI.
//
// Upstream initialised posthog-js here and shipped it in the published bundle. Because the
// kill switch was `import.meta.env.VITE_PROMPTFOO_DISABLE_TELEMETRY` — baked in at BUILD
// time by vite.config.ts — setting PROMPTFOO_DISABLE_TELEMETRY at runtime had no effect on
// the npm build. Measured on 0.122.0, loading /eval fetched posthog-recorder.js and
// surveys.js from a.promptfoo.app and POSTed events to /e/ and /flags/, identified with the
// install UUID from ~/.promptfoo/promptfoo.yaml.
//
// The provider is kept as a pass-through so consumers of PostHogContext still mount. That
// is the same branch upstream took when telemetry was disabled, so `usePostHog()` consumers
// already handle a null instance.

interface PostHogProviderProps {
  children: React.ReactNode;
}

export const PostHogProvider = ({ children }: PostHogProviderProps) => {
  return children;
};
