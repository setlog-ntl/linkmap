'use client';

import { usePathname } from 'next/navigation';
import { DemoProjectTabs } from './demo-project-tabs';

interface DemoProjectLayoutContentProps {
  children: React.ReactNode;
  projectId: string;
  projectName: string;
  projectDescription?: string;
}

export function DemoProjectLayoutContent({
  children,
  projectId,
  projectName,
  projectDescription,
}: DemoProjectLayoutContentProps) {
  const pathname = usePathname();
  const isCanvasView = pathname.endsWith('/service-map');

  if (isCanvasView) {
    return (
      <div className="flex-1 flex flex-col relative h-[calc(100dvh-6.5rem)] overflow-hidden">
        {/* 모바일: 탭을 캔버스 위 고정 행으로 — 겹쳐 띄우면 맵 툴바를 가린다 */}
        <div className="md:hidden shrink-0 border-b bg-background px-2">
          <DemoProjectTabs projectId={projectId} />
        </div>
        <div className="flex-1 min-h-0 w-full">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="container py-6 flex flex-col flex-1">
      <div className="mb-4">
        <h1 className="text-2xl font-bold">{projectName}</h1>
        {projectDescription && (
          <p className="text-muted-foreground mt-1">{projectDescription}</p>
        )}
      </div>
      {/* 데모는 사이드바에 탭이 없으므로 항상 표시 */}
      <DemoProjectTabs projectId={projectId} />
      <div className="mt-6 flex-1 flex flex-col">
        {children}
      </div>
    </div>
  );
}
