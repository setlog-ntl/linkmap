// DB 카탈로그를 읽는 공개 페이지 — 1시간 ISR. 쿠키를 읽는 서버 클라이언트를 쓰면 revalidate와 무관하게
// 매 요청 동적 렌더(ƒ)가 되므로, 쿠키 없는 공개 클라이언트(anon RLS)로만 조회한다.
export const revalidate = 3600;

import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/lib/supabase/public';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { ServiceDetailClient } from '@/components/service/service-detail-client';
import { JsonLdScript } from '@/components/seo/json-ld-script';
import { generateServiceJsonLd } from '@/lib/seo/json-ld';
import type { Service, ServiceGuide, ServiceCostTier, ServiceDependency } from '@/types';

interface Props {
  params: Promise<{ slug: string }>;
}

// 빌드 시 미리 만들지 않고 첫 방문 때 생성 후 캐시(on-demand ISR) — 빈 배열이 없으면 동적 렌더(ƒ)로 처리된다
export async function generateStaticParams() {
  return [];
}

// generateMetadata와 페이지가 같은 서비스를 두 번 조회하지 않도록 요청 단위로 공유
const getService = cache(async (slug: string) => {
  const { data } = await createPublicClient()
    .from('services')
    .select('*')
    .eq('slug', slug)
    .single();
  return data;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const service = await getService(slug);

  if (!service) {
    return { title: '서비스를 찾을 수 없습니다 | Linkmap' };
  }

  const title = `${service.name} — 서비스 상세 | Linkmap`;
  const description = service.description_ko || service.description;

  return {
    title,
    description,
    keywords: [service.name, service.category, '서비스', '환경변수', 'API', 'Linkmap'],
    openGraph: {
      title,
      description,
      type: 'website',
    },
  };
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const supabase = createPublicClient();
  const service = await getService(slug);

  if (!service) notFound();

  // Parallel fetch related data (auth 제거 — 공개 카탈로그)
  const [
    { data: guide },
    { data: costTiers },
    { data: dependencies },
  ] = await Promise.all([
    supabase
      .from('service_guides')
      .select('*')
      .eq('service_id', service.id)
      .single(),
    supabase
      .from('service_cost_tiers')
      .select('*')
      .eq('service_id', service.id)
      .order('order_index'),
    supabase
      .from('service_dependencies')
      .select('*, depends_on_service:services!service_dependencies_depends_on_service_id_fkey(*)')
      .eq('service_id', service.id),
  ]);

  const typedService = service as Service;
  const serviceJsonLd = generateServiceJsonLd({
    name: typedService.name,
    slug: typedService.slug,
    description: typedService.description_ko ?? typedService.description ?? '',
    category: typedService.category,
    websiteUrl: typedService.website_url ?? undefined,
    pricingInfo: (typedService.pricing_info as Record<string, unknown>) ?? undefined,
    difficultyLevel: typedService.difficulty_level ?? undefined,
  });

  return (
    <div className="min-h-screen flex flex-col">
      <JsonLdScript data={serviceJsonLd} />
      <Header profile={null} />
      <main className="flex-1 container py-8">
        <ServiceDetailClient
          service={typedService}
          guide={(guide as ServiceGuide) || null}
          costTiers={(costTiers as ServiceCostTier[]) || []}
          dependencies={(dependencies as (ServiceDependency & { depends_on_service: Service })[]) || []}
        />
      </main>
      <Footer />
    </div>
  );
}
