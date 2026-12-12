import type { Metadata } from 'next';

// DB 카탈로그를 읽는 공개 페이지 — 1시간 ISR. 쿠키를 읽는 서버 클라이언트를 쓰면 revalidate와 무관하게
// 매 요청 동적 렌더(ƒ)가 되므로, 쿠키 없는 공개 클라이언트(anon RLS)로만 조회한다.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: '서비스 카탈로그 | Linkmap',
  description: '바이브 코딩에 필요한 인증, 데이터베이스, 배포, AI 등 서비스를 비교하고 프로젝트에 연결하세요.',
  keywords: ['서비스 카탈로그', 'API 서비스', 'Supabase', 'Stripe', 'Vercel', '바이브 코딩'],
  alternates: { canonical: 'https://www.linkmap.biz/services' },
};

import { createPublicClient } from '@/lib/supabase/public';
import { ServiceCatalogClient } from '@/components/service/service-catalog-client';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { JsonLdScript } from '@/components/seo/json-ld-script';
import { generateItemListJsonLd } from '@/lib/seo/json-ld';
import type { Service, ServiceDomainRecord } from '@/types';

export default async function ServicesPage() {
  let services: Service[] = [];
  let domains: ServiceDomainRecord[] = [];
  let guideApiKeyMap: Record<string, { url: string; label: string | null }> = {};

  try {
    const supabase = createPublicClient();
    const [servicesRes, domainsRes, guidesRes] = await Promise.all([
      supabase.from('services').select('*').eq('is_custom', false).order('name'),
      supabase.from('service_domains').select('*').order('order_index'),
      supabase.from('service_guides').select('service_id, api_key_url, api_key_url_label'),
    ]);
    services = (servicesRes.data ?? []) as Service[];
    domains = (domainsRes.data ?? []) as ServiceDomainRecord[];
    const guidesData = (guidesRes.data ?? []) as { service_id: string; api_key_url: string | null; api_key_url_label: string | null }[];
    guideApiKeyMap = Object.fromEntries(
      guidesData
        .filter((g) => g.api_key_url)
        .map((g) => [g.service_id, { url: g.api_key_url!, label: g.api_key_url_label }])
    );
  } catch {
    // 카탈로그 조회 실패 시 빈 상태로 표시
  }

  const itemListData = services.slice(0, 50).map((s) => ({
    name: s.name,
    url: `https://www.linkmap.biz/services/${s.slug}`,
    description: s.description ?? undefined,
  }));

  return (
    <div className="min-h-screen flex flex-col">
      {itemListData.length > 0 && (
        <JsonLdScript data={generateItemListJsonLd(itemListData)} />
      )}
      <Header profile={null} />
      <main className="flex-1 container py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">서비스 카탈로그</h1>
          <p className="text-muted-foreground mt-1">
            내 프로젝트에 필요한 서비스를 쉽게 찾아 연결하세요
          </p>
        </div>
        <ServiceCatalogClient services={services} domains={domains} usedServiceIds={[]} guideApiKeyMap={guideApiKeyMap} />
      </main>
      <Footer />
    </div>
  );
}
