import { apiRequest } from './client';
import {
  AiSettingsResponse,
  TestAiConnectionPayload,
  TestAiConnectionResult,
  UpdateAiSettingsPayload,
} from './admin-ai-settings.types';

export const adminAiSettingsApi = {
  get() {
    return apiRequest<AiSettingsResponse>('/admin/ai-settings');
  },

  update(payload: UpdateAiSettingsPayload) {
    return apiRequest<AiSettingsResponse>('/admin/ai-settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  testConnection(payload: TestAiConnectionPayload = {}) {
    return apiRequest<TestAiConnectionResult>(
      '/admin/ai-settings/test-connection',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },
};
