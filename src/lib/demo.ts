/** Hosted Railway and Vercel deployments default to the bundled read-only catalog. */
export function isReadOnlyDemo(): boolean {
  const configured = process.env.DEMO_READ_ONLY;
  if (configured === '1') return true;
  if (configured === '0') return false;
  return process.env.VERCEL === '1' || Boolean(process.env.RAILWAY_ENVIRONMENT_NAME);
}
