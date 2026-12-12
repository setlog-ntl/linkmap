import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));
vi.mock('@/lib/audit', () => ({
  logAudit: vi.fn(),
}));
vi.mock('@/lib/crypto', () => ({
  encrypt: vi.fn((v: string) => `encrypted:${v}`),
  decrypt: vi.fn((v: string) => v.replace('encrypted:', '')),
}));

import { GET, PUT } from '../route';
import { createClient } from '@/lib/supabase/server';
import { logAudit } from '@/lib/audit';
import { decrypt } from '@/lib/crypto';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const projectUuid = 'c2aabb77-7e2d-4ef8-bb6d-6bb9bd380a33';

function createGetRequest(params: Record<string, string>) {
  const url = new URL('/api/env/raw', 'http://localhost:3000');
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return new NextRequest(url, { method: 'GET' });
}

function createPutRequest(body: unknown) {
  return new NextRequest(new URL('/api/env/raw', 'http://localhost:3000'), {
    method: 'PUT',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

function createMockSupabase(overrides: {
  user?: { id: string; email: string } | null;
  /** MFA 등록 + 미검증 상태 시뮬레이션 */
  mfaPending?: boolean;
  fromResults?: Record<string, { data: unknown; error: unknown }>;
} = {}) {
  const mockUser =
    overrides.user !== undefined
      ? overrides.user
      : { id: 'user-1', email: 'test@example.com' };

  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: mockUser } }),
      mfa: {
        getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({
          data: overrides.mfaPending
            ? { currentLevel: 'aal1', nextLevel: 'aal2' }
            : { currentLevel: 'aal1', nextLevel: 'aal1' },
          error: null,
        }),
      },
    },
    from: vi.fn((table: string) => {
      const result = overrides.fromResults?.[table] ?? { data: null, error: null };

      const chain: Record<string, unknown> = {
        select: vi.fn(),
        eq: vi.fn(),
        in: vi.fn(),
        is: vi.fn(),
        insert: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        limit: vi.fn(),
        single: vi.fn().mockResolvedValue(result),
        order: vi.fn().mockResolvedValue(result),
        then: (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve),
      };
      for (const key of ['select', 'eq', 'in', 'is', 'insert', 'update', 'delete', 'limit']) {
        (chain[key] as ReturnType<typeof vi.fn>).mockReturnValue(chain);
      }
      return chain;
    }),
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
// 이 라우트는 환경변수를 평문으로 반환/수정하므로 env/decrypt·env/download와
// 동일한 MFA 게이트가 필수다. 과거 MFA 가드만 누락되어 aal1 세션 탈취만으로
// production 시크릿 전량을 획득할 수 있었다 (2026-07-16 레드팀 F-2).
describe('GET /api/env/raw', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 for unauthenticated users', async () => {
    vi.mocked(createClient).mockResolvedValue(createMockSupabase({ user: null }) as never);

    const res = await GET(createGetRequest({ project_id: projectUuid, environment: 'production' }));

    expect(res.status).toBe(401);
  });

  it('returns 403 MFA_REQUIRED when MFA is enrolled but not verified', async () => {
    vi.mocked(createClient).mockResolvedValue(createMockSupabase({ mfaPending: true }) as never);

    const res = await GET(createGetRequest({ project_id: projectUuid, environment: 'production' }));

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.code).toBe('MFA_REQUIRED');
  });

  it('blocks MFA-pending sessions before touching the database', async () => {
    const mock = createMockSupabase({ mfaPending: true });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    await GET(createGetRequest({ project_id: projectUuid, environment: 'production' }));

    // 게이트가 조회보다 먼저 걸려야 평문 복호화 경로에 도달하지 않는다
    expect(mock.from).not.toHaveBeenCalled();
    expect(logAudit).not.toHaveBeenCalled();
  });

  it('returns 400 for an invalid environment parameter', async () => {
    vi.mocked(createClient).mockResolvedValue(createMockSupabase() as never);

    const res = await GET(createGetRequest({ project_id: projectUuid, environment: 'prod' }));

    expect(res.status).toBe(400);
  });

  it('returns 404 when the project is not owned by the caller', async () => {
    vi.mocked(createClient).mockResolvedValue(
      createMockSupabase({ fromResults: { projects: { data: null, error: null } } }) as never,
    );

    const res = await GET(createGetRequest({ project_id: projectUuid, environment: 'production' }));

    expect(res.status).toBe(404);
  });

  it('returns decrypted vars for a valid request', async () => {
    vi.mocked(createClient).mockResolvedValue(
      createMockSupabase({
        fromResults: {
          projects: { data: { id: projectUuid }, error: null },
          environment_variables: {
            data: [
              {
                id: 'env-1',
                key_name: 'DATABASE_URL',
                encrypted_value: 'encrypted:postgres://localhost/db',
                is_secret: true,
                service_id: null,
                description: null,
              },
            ],
            error: null,
          },
        },
      }) as never,
    );

    const res = await GET(createGetRequest({ project_id: projectUuid, environment: 'production' }));

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.vars).toEqual([
      expect.objectContaining({ key: 'DATABASE_URL', value: 'postgres://localhost/db' }),
    ]);
  });

  it('calls logAudit with env_var.raw_read action', async () => {
    vi.mocked(createClient).mockResolvedValue(
      createMockSupabase({
        fromResults: {
          projects: { data: { id: projectUuid }, error: null },
          environment_variables: { data: [], error: null },
        },
      }) as never,
    );

    await GET(createGetRequest({ project_id: projectUuid, environment: 'production' }));

    expect(logAudit).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        action: 'env_var.raw_read',
        resourceId: projectUuid,
      }),
    );
  });
});

describe('PUT /api/env/raw', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const validBody = {
    project_id: projectUuid,
    environment: 'production',
    vars: [{ key: 'API_KEY', value: 'secret-value' }],
  };

  it('returns 401 for unauthenticated users', async () => {
    vi.mocked(createClient).mockResolvedValue(createMockSupabase({ user: null }) as never);

    const res = await PUT(createPutRequest(validBody));

    expect(res.status).toBe(401);
  });

  it('returns 403 MFA_REQUIRED when MFA is enrolled but not verified', async () => {
    const mock = createMockSupabase({ mfaPending: true });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await PUT(createPutRequest(validBody));

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.code).toBe('MFA_REQUIRED');
    // 쓰기 경로도 게이트 이후에만 도달해야 한다
    expect(mock.from).not.toHaveBeenCalled();
  });

  it('returns 400 for an invalid payload', async () => {
    vi.mocked(createClient).mockResolvedValue(createMockSupabase() as never);

    const res = await PUT(createPutRequest({ project_id: projectUuid, environment: 'production' }));

    expect(res.status).toBe(400);
  });

  it('returns 404 when the project is not owned by the caller', async () => {
    vi.mocked(createClient).mockResolvedValue(
      createMockSupabase({ fromResults: { projects: { data: null, error: null } } }) as never,
    );

    const res = await PUT(createPutRequest(validBody));

    expect(res.status).toBe(404);
  });

  it('applies the diff and calls logAudit with env_var.raw_update action', async () => {
    vi.mocked(createClient).mockResolvedValue(
      createMockSupabase({
        fromResults: {
          projects: { data: { id: projectUuid }, error: null },
          environment_variables: { data: [], error: null },
        },
      }) as never,
    );

    const res = await PUT(createPutRequest(validBody));

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ added: 1, updated: 0, deleted: 0, skipped: 0 });
    expect(logAudit).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ action: 'env_var.raw_update' }),
    );
  });
});

// GET은 복호화에 실패한 값을 빈 문자열로 내려준다. 사용자가 다른 키만 고쳐 그대로
// 저장하면 PUT이 그 빈 값으로 원본 암호문을 덮어써, 키 문제만 해결하면 되살릴 수
// 있던 값이 영구 소실됐다. 빈 값이면 원본을 보존하고, 새 값을 직접 입력했을 때만 갱신한다.
describe('PUT /api/env/raw — 복호화 실패 값 보존', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(decrypt).mockImplementation((v: string) => {
      if (v === 'corrupted') throw new Error('Unsupported state or unable to authenticate data');
      return v.replace('encrypted:', '');
    });
  });

  afterEach(() => {
    vi.mocked(decrypt).mockImplementation((v: string) => v.replace('encrypted:', ''));
  });

  function mockWithUndecryptable() {
    const mock = createMockSupabase({
      fromResults: {
        projects: { data: { id: projectUuid }, error: null },
        environment_variables: {
          data: [{ id: 'ev-1', key_name: 'API_KEY', encrypted_value: 'corrupted' }],
          error: null,
        },
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);
    return mock;
  }

  function updateCalls(mock: ReturnType<typeof createMockSupabase>) {
    return mock.from.mock.results.flatMap(
      (r) => (r.value as { update: ReturnType<typeof vi.fn> }).update.mock.calls,
    );
  }

  it('빈 값으로 저장하면 원본 암호문을 덮어쓰지 않는다', async () => {
    const mock = mockWithUndecryptable();

    const res = await PUT(createPutRequest({
      project_id: projectUuid,
      environment: 'production',
      vars: [{ key: 'API_KEY', value: '' }],
    }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ added: 0, updated: 0, deleted: 0, skipped: 1 });
    expect(updateCalls(mock)).toHaveLength(0);
  });

  it('새 값을 입력하면 복호화 실패 값을 교체한다', async () => {
    const mock = mockWithUndecryptable();

    const res = await PUT(createPutRequest({
      project_id: projectUuid,
      environment: 'production',
      vars: [{ key: 'API_KEY', value: 'new-value' }],
    }));

    expect(await res.json()).toEqual({ added: 0, updated: 1, deleted: 0, skipped: 0 });
    expect(updateCalls(mock)).toEqual([
      [expect.objectContaining({ encrypted_value: 'encrypted:new-value' })],
    ]);
  });
});
