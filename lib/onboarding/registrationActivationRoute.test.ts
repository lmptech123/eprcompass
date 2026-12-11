import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
  recyclerInsert: vi.fn(),
}));

vi.mock('@/lib/supabase/createServerComponentClient', () => ({
  createServerComponentClient: async () => ({ auth: { getUser: mocks.getUser } }),
}));
vi.mock('@/lib/supabase/adminEprClient', () => ({
  adminEprClient: () => ({ from: mocks.from }),
}));
vi.mock('@/lib/saas/requestGuard', () => ({ rejectUnsafeWorkspaceWrite: () => null }));

import { POST } from '@/app/api/auth/registration/activate/route';

function request() {
  return new NextRequest('http://localhost:3000/api/auth/registration/activate', {
    method: 'POST',
    headers: { origin: 'http://localhost:3000', 'content-type': 'application/json' },
    body: JSON.stringify({ workspace_type: 'pwp' }),
  });
}

describe('recycler portal activation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.recyclerInsert.mockReset();
    mocks.getUser.mockResolvedValue({
      data: {
        user: {
          id: 'user-1',
          email: 'recycler@example.com',
          email_confirmed_at: '2026-12-11T00:00:00.000Z',
          user_metadata: { full_name: 'Recycler Owner' },
        },
      },
    });
    mocks.from.mockImplementation((table: string) => {
      const chain: any = {
        select: () => chain,
        eq: () => chain,
        limit: () => chain,
        maybeSingle: async () => ({ data: null, error: null }),
        insert: async (payload: unknown) => {
          if (table === 'recyclers') mocks.recyclerInsert(payload);
          return { error: null };
        },
        update: () => chain,
        is: () => chain,
      };
      return chain;
    });
  });

  it('includes the required company_name when creating a recycler record', async () => {
    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(mocks.recyclerInsert).toHaveBeenCalledWith({
      user_id: 'user-1',
      profile_id: 'user-1',
      email: 'recycler@example.com',
      contact_email: 'recycler@example.com',
      name: 'Recycler Owner',
      company_name: 'Recycler Owner',
    });
  });
});
