import { createClient } from '@aws-amplifygen3/backend-client-js';

// One shared connection to the Amplify backend (database + sign-in),
// created the first time something asks for it.

type Backend = ReturnType<typeof createClient>;

let backend: Backend | null = null;

export function getBackend(): Backend {
  if (backend) return backend;

  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      'Backend not configured: AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY are missing.'
    );
  }

  backend = createClient(url, key);
  return backend;
}
