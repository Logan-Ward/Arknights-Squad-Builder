import axios from 'axios';
import type { AuthResponse, Challenge, ChallengeConstraints, Operator, OperatorFilters, SessionDuration, Solution, Squad, Stage, User } from '../types';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const auth = {
  register: (username: string, email: string, password: string, sessionDuration: SessionDuration) =>
    api.post<AuthResponse>('/auth/register', { username, email, password, sessionDuration }).then((r) => r.data),

  login: (username: string, password: string, sessionDuration: SessionDuration) =>
    api.post<AuthResponse>('/auth/login', { username, password, sessionDuration }).then((r) => r.data),

  me: () =>
    api.get<User>('/auth/me').then((r) => r.data),

  recover: (email: string) =>
    api.post<{ ok: true }>('/auth/recover', { email }).then((r) => r.data),

  resetPassword: (token: string, password: string) =>
    api.post<{ ok: true }>('/auth/reset-password', { token, password }).then((r) => r.data),

  devSeed: () =>
    api.post<{ upserted: number; users: User[] }>('/auth/dev-seed').then((r) => r.data),

  devClear: () =>
    api.delete<{ deleted: number }>('/auth/dev-clear').then((r) => r.data),
};

export const operators = {
  list: (filters?: OperatorFilters) => {
    const params: Record<string, unknown> = {};
    if (filters?.operatorClass) params.class = filters.operatorClass;
    if (filters?.rarity) params.rarity = filters.rarity;
    if (filters?.search) params.search = filters.search;
    return api.get<Operator[]>('/operators', { params }).then((r) => r.data);
  },

  byGameIds: (gameIds: string[]) =>
    api.get<Operator[]>('/operators', { params: { gameIds: gameIds.join(',') } }).then((r) => r.data),

  byNums: (nums: number[]) =>
    api.get<Operator[]>('/operators', { params: { nums: nums.join(',') } }).then((r) => r.data),

  get: (gameId: string) =>
    api.get<Operator>(`/operators/${gameId}`).then((r) => r.data),
};

export const factions = {
  list: () => api.get<{ id: string; name: string }[]>('/factions').then((r) => r.data),
};

export const stages = {
  list: () =>
    api.get<Stage[]>('/stages').then((r) => r.data),

  get: (code: string) =>
    api.get<Stage>(`/stages/${code}`).then((r) => r.data),
};

export const squads = {
  my: () =>
    api.get<Squad[]>('/squads/my').then((r) => r.data),

  // Upserts by the squad's clientId, so one squad can be pushed without a full
  // collection replace and without the client needing to know the server _id.
  upsert: (clientId: string, data: { name: string; operators: string[]; stage?: string; notes?: string }) =>
    api.put<Squad>(`/squads/my/by-client/${clientId}`, data).then((r) => r.data),

  remove: (clientId: string) =>
    api.delete<{ success: boolean }>(`/squads/my/by-client/${clientId}`).then((r) => r.data),
};

export const challenges = {
  create: (data: { name: string; stage?: string; constraints: ChallengeConstraints }) =>
    api.post<Challenge>('/challenges', data).then((r) => r.data),

  update: (shareId: string, data: { name: string; stage?: string; constraints: ChallengeConstraints }) =>
    api.put<Challenge>(`/challenges/${shareId}`, data).then((r) => r.data),

  get: (shareId: string) =>
    api.get<Challenge>(`/challenges/${shareId}`).then((r) => r.data),

  my: () =>
    api.get<Challenge[]>('/challenges/my').then((r) => r.data),

  // Upserts and claims by shareId — the challenge may already exist anonymously.
  upsert: (shareId: string, data: { name: string; stage?: string; constraints: ChallengeConstraints }) =>
    api.put<Challenge>(`/challenges/my/${shareId}`, data).then((r) => r.data),

  remove: (shareId: string) =>
    api.delete<{ success: boolean }>(`/challenges/my/${shareId}`).then((r) => r.data),
};

export const solutions = {
  my: () =>
    api.get<Solution[]>('/solutions/my').then((r) => r.data),

  upsert: (clientId: string, data: { name: string; challengeId: string; operators: string[]; stage?: string }) =>
    api.put<Solution>(`/solutions/my/by-client/${clientId}`, data).then((r) => r.data),

  remove: (clientId: string) =>
    api.delete<{ success: boolean }>(`/solutions/my/by-client/${clientId}`).then((r) => r.data),
};
