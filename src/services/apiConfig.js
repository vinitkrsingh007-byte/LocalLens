/**
 * Phase 1 API configuration placeholder.
 * No live backend or third-party AI SDK is connected yet.
 * Phase 2 will wire Supabase auth/database and Gemini vision endpoints here.
 */
export const API_CONFIG = {
  phase: 1,
  mode: 'ui-preview',
  supabaseEnabled: false,
  aiVisionEnabled: false,
  baseUrl: '',
};

export function createNotConnectedError(serviceName) {
  const err = new Error(
    `${serviceName} is not connected in Phase 1 (UI foundation). Wire this service in Phase 2.`
  );
  err.code = 'PHASE_1_NOT_CONNECTED';
  return err;
}
