import { apiPost } from '@/common/lib/api';

import type { ManagerInfo } from './content';
import { LOGIN_PATH } from './content';

export function login(id: string, password: string): Promise<ManagerInfo> {
  return apiPost<ManagerInfo>(LOGIN_PATH, { id, password });
}
