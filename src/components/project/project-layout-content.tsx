'use client';

import { usePathname } from 'next/navigation';
import { ProjectTabs } from './project-tabs';

interface ProjectLayoutContentProps {
    children: React.ReactNode;
    projectId: string;
    projectName: string;
    projectDescription?: string;
}

export function ProjectLayoutContent({
    children,
    projectId,
    projectName,
    projectDescription,
}: ProjectLayoutContentProps) {
    const pathname = usePathname();
    // We want the canvas (service-map) to occupy the full screen without padding.
    const isCanvasView = pathname.endsWith('/service-map');

    if (isCanvasView) {
        return (
            <div className="relative flex flex-col h-[calc(100dvh-3.5rem)] overflow-hidden">
                {/* 모바일: 탭을 캔버스 위 고정 행으로 — 겹쳐 띄우면 맵 툴바를 가린다 */}
                <div className="md:hidden shrink-0 border-b bg-background px-2">
                    <ProjectTabs projectId={projectId} />
                </div>

                {/* Full-bleed children */}
                <div className="flex-1 min-h-0 w-full">
                    {children}
                </div>
            </div>
        );
    }

    return (
        <div className="container py-6 flex flex-col flex-1">
            <div className="mb-6">
                <h1 className="text-2xl font-bold">{projectName}</h1>
                {!!projectDescription && (
                    <p className="text-muted-foreground mt-1">{projectDescription}</p>
                )}
            </div>
            {/* Mobile tabs */}
            <div className="md:hidden">
                <ProjectTabs projectId={projectId} />
            </div>
            <div className="mt-6 flex-1 flex flex-col object-contain">
                {children}
            </div>
        </div>
    );
}
