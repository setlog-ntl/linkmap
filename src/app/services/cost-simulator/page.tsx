import type { Metadata } from 'next';

// DB 카탈로그를 읽는 공개 페이지 — 1시간 ISR. 쿠키를 읽는 서버 클라이언트를 쓰면 revalidate와 무관하게
// 매 요청 동적 렌더(ƒ)가 되므로, 쿠키 없는 공개 클라이언트(anon RLS)로만 조회한다.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: '비용 시뮬레이터 | Linkmap',
  description: '서비스 조합별 월간 비용을 시뮬레이션하세요. 무료 스택 조합을 한눈에 확인할 수 있습니다.',
  keywords: ['비용 시뮬레이터', '스택 비용 계산기', 'SaaS 비용', '무료 스택'],
  alternates: { canonical: 'https://www.linkmap.biz/services/cost-simulator' },
};

import { createPublicClient } from '@/lib/supabase/public';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { CostSimulatorClient } from '@/components/service/cost-simulator-client';
import type { Service, ServiceCostTier } from '@/types';

export default async function CostSimulatorPage() {
  let services: Service[] = [];
  let costTiers: ServiceCostTier[] = [];

  try {
    const supabase = createPublicClient();
    const [servicesRes, tiersRes] = await Promise.all([
      supabase
        .from('services')
        .select('*')
        .eq('is_custom', false)
        .order('name'),
      supabase
        .from('service_cost_tiers')
        .select('*')
        .order('order_index'),
    ]);

    services = (servicesRes.data ?? []) as Service[];
    costTiers = (tiersRes.data ?? []) as ServiceCostTier[];
  } catch {
    // fallback: empty data
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header profile={null} />
      <main className="flex-1 container py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">비용 시뮬레이터</h1>
          <p className="text-muted-foreground mt-1">
            서비스를 선택하고 요금제를 비교해 최적의 스택을 찾아보세요
          </p>
        </div>
        <CostSimulatorClient services={services} costTiers={costTiers} />
      </main>
      <Footer />
    </div>
  );
}
