import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// API Functions
export const apiClient = {
  // AI Endpoints
  async parseIntent(userInput: string) {
    const { data } = await api.post('/api/ai/parse-intent', { userInput });
    return data;
  },

  async generateStrategy(intent: any) {
    const { data } = await api.post('/api/ai/generate-strategy', { intent });
    return data;
  },

  async fullStrategy(userInput: string) {
    const { data } = await api.post('/api/ai/full-strategy', { userInput });
    return data;
  },

  // Execution Endpoints
  async simulateStrategy(strategy: any, actions: any[]) {
    const { data } = await api.post('/api/execute/simulate', { strategy, actions });
    return data;
  },

  async executeStrategy(strategy: any, actions: any[]) {
    const { data } = await api.post('/api/execute/strategy', { strategy, actions });
    return data;
  },

  async fullFlow(userInput: string, executeImmediately: boolean = false) {
    const { data } = await api.post('/api/execute/full-flow', {
      userInput,
      executeImmediately,
    });
    return data;
  },

  // Session Endpoints
  async startSession(userAddress: string, userPrompt: string, checkIntervalMinutes: number) {
    const { data } = await api.post('/api/agent/start', {
      userAddress,
      userPrompt,
      checkIntervalMinutes,
    });
    return data;
  },

  async getSessions(userAddress?: string) {
    const { data } = await api.get('/api/agent/sessions', {
      params: { userAddress },
    });
    return data;
  },

  async stopSession(sessionId: string) {
    const { data } = await api.post(`/api/agent/stop/${sessionId}`);
    return data;
  },

  async pauseSession(sessionId: string) {
    const { data } = await api.post(`/api/agent/pause/${sessionId}`);
    return data;
  },

  async resumeSession(sessionId: string) {
    const { data } = await api.post(`/api/agent/resume/${sessionId}`);
    return data;
  },

  // Data Endpoints
  async getPortfolio(address: string) {
    const { data } = await api.get(`/api/data/aave/user/${address}`);
    return data;
  },

  async getWalletInfo() {
    const { data } = await api.get('/api/execute/wallet');
    return data;
  },
};
