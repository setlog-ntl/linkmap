'use client';

import { useEffect, useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  CheckCircle2,
  Circle,
  Loader2,
  XCircle,
  AlertTriangle,
  GitFork,
  Settings2,
  Globe,
  Lightbulb,
  Clock,
} from 'lucide-react';
import { Github } from '@/components/icons/brand-icons';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useLocaleStore } from '@/stores/locale-store';
import { t, type Locale } from '@/lib/i18n';
import type { DeployStatus, HomepageTemplate } from '@/lib/queries/oneclick';
import { BuildingIllustration } from './building-illustration';
import { WireframeSVG } from './template-card';

interface DeployProgressProps {
  status: DeployStatus;
  template?: HomepageTemplate | null;
}

const TIPS_KEYS = ['tip1', 'tip2', 'tip3', 'tip4', 'tip5'] as const;
const TIP_INTERVAL_MS = 8000;

function useElapsedTime(isActive: boolean) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(0);

  useEffect(() => {
    if (!isActive) return;
    startRef.current = Date.now();
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [isActive]);

  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function useRotatingTip(isActive: boolean) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!isActive) return;
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % TIPS_KEYS.length);
    }, TIP_INTERVAL_MS);
    return () => clearInterval(id);
  }, [isActive]);

  return TIPS_KEYS[index];
}

function getStepDescription(stepName: string, locale: Locale): string | null {
  if (stepName.includes('repo') || stepName.includes('fork')) {
    return t(locale, 'deployProgress.repoDesc');
  }
  if (stepName.includes('pages') || stepName.includes('config') || stepName.includes('setting')) {
    return t(locale, 'deployProgress.pagesDesc');
  }
  if (stepName.includes('live') || stepName.includes('deploy') || stepName.includes('build')) {
    return t(locale, 'deployProgress.liveDesc');
  }
  return null;
}

function getStepIcon(stepName: string) {
  if (stepName.includes('repo') || stepName.includes('fork')) return GitFork;
  if (stepName.includes('pages') || stepName.includes('config') || stepName.includes('setting')) return Settings2;
  if (stepName.includes('live') || stepName.includes('deploy') || stepName.includes('build')) return Globe;
  return Circle;
}

export function DeployProgress({ status, template }: DeployProgressProps) {
  const { locale } = useLocaleStore();
  const prefersReducedMotion = useReducedMotion();

  const isCompleted = status.deploy_status === 'ready';
  const isError = status.deploy_status === 'error';
  const isTimeout = status.deploy_status === 'timeout';
  const isRunning = !isCompleted && !isError && !isTimeout;

  const completedSteps = status.steps.filter((s) => s.status === 'completed').length;
  const progressPercent = (completedSteps / status.steps.length) * 100;

  const elapsedTime = useElapsedTime(isRunning);
  const currentTipKey = useRotatingTip(isRunning);

  const activeStep = status.steps.find((s) => s.status === 'in_progress');
  const activeStepDesc = activeStep ? getStepDescription(activeStep.name, locale) : null;

  // "설정 중" 단계가 가장 오래 걸리므로 이때 조립 애니메이션 표시
  const isConfiguring = activeStep?.name.includes('pages')
    || activeStep?.name.includes('config')
    || activeStep?.name.includes('setting');

  return (
    <Card>
      <CardContent className="py-6">
        <div className="space-y-5">
          {/* Template preview — 설정 중일 때 조립 애니메이션, 그 외 미니 프리뷰 */}
          {template && (
            isConfiguring ? (
              <div className="pb-3 border-b">
                <BuildingIllustration slug={template.slug} />
                <p className="text-center text-sm font-semibold mt-2">
                  {locale === 'ko' ? template.name_ko : template.name}
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-3 pb-3 border-b">
                <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                  <WireframeSVG slug={template.slug} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">
                    {t(locale, 'deployProgress.selectedTemplate')}
                  </p>
                  <p className="text-sm font-semibold truncate">
                    {locale === 'ko' ? template.name_ko : template.name}
                  </p>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {locale === 'ko' ? template.description_ko : template.description}
                  </p>
                </div>
              </div>
            )
          )}

          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold truncate min-w-0">
              {isCompleted
                ? t(locale, 'deployProgress.completed')
                : isError
                  ? '배포에 실패했습니다'
                  : isTimeout
                    ? t(locale, 'deployProgress.timeout')
                    : t(locale, 'deployProgress.preparingSite')}
            </h3>
            <div className="flex items-center gap-2 shrink-0">
              {isRunning && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground whitespace-nowrap">
                  <Clock className="h-3 w-3 shrink-0" />
                  {elapsedTime} {t(locale, 'deployProgress.elapsed')}
                </span>
              )}
              {isRunning && (
                <Badge variant="secondary" className="gap-1.5 pr-2.5">
                  <span className="relative flex items-center justify-center">
                    <Github className="h-3.5 w-3.5 animate-github-wiggle" />
                    <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                  </span>
                  <span className="flex items-center gap-1">
                    {t(locale, 'deployProgress.inProgress')}
                    <span className="flex gap-[2px] items-center ml-0.5">
                      <span className="h-[3px] w-[3px] rounded-full bg-current animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="h-[3px] w-[3px] rounded-full bg-current animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="h-[3px] w-[3px] rounded-full bg-current animate-bounce" style={{ animationDelay: '300ms' }} />
                    </span>
                  </span>
                </Badge>
              )}
              {isError && (
                <Badge variant="outline" className="gap-1 border-amber-500 text-amber-600">
                  <AlertTriangle className="h-3 w-3" />
                  배포 실패
                </Badge>
              )}
              {isTimeout && (
                <Badge variant="outline" className="gap-1 border-amber-500 text-amber-600">
                  <AlertTriangle className="h-3 w-3" />
                  {t(locale, 'deployProgress.timeout')}
                </Badge>
              )}
            </div>
          </div>

          {/* Progress bar with pulse animation when running */}
          <div className={isRunning ? 'animate-pulse' : ''}>
            <Progress
              value={progressPercent}
              className={`h-2 ${isError ? '[&>div]:bg-amber-500' : ''}`}
            />
          </div>

          {/* Steps — 단계가 많아도 뷰포트를 넘지 않도록 스크롤 */}
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            {status.steps.map((step) => {
              const IconComponent = getStepIcon(step.name);
              const isActive = step.status === 'in_progress';
              const isStepCompleted = step.status === 'completed';
              const desc = isActive ? getStepDescription(step.name, locale) : null;

              return (
                <motion.div
                  key={step.name}
                  layout={!prefersReducedMotion}
                  className="space-y-1"
                >
                  <div className="flex items-center gap-3">
                    {/* Step icon */}
                    {isStepCompleted ? (
                      <motion.div
                        initial={prefersReducedMotion ? false : { scale: 0.5 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                      >
                        <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                      </motion.div>
                    ) : isActive && (step.name.includes('live') || step.name.includes('deploy') || step.name.includes('build')) ? (
                      <span className="relative flex-shrink-0">
                        <Github className="h-5 w-5 text-primary animate-github-wiggle" />
                        <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-background bg-amber-500 animate-pulse" />
                      </span>
                    ) : isActive ? (
                      <Loader2 className="h-5 w-5 text-primary animate-spin flex-shrink-0" />
                    ) : step.status === 'error' ? (
                      <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0" />
                    ) : (
                      <IconComponent className="h-5 w-5 text-muted-foreground/40 flex-shrink-0" />
                    )}

                    <span className={`text-sm ${
                      isStepCompleted ? 'text-foreground' :
                      isActive ? 'text-primary font-medium' :
                      step.status === 'error' ? 'text-amber-600 dark:text-amber-400 font-medium' :
                      'text-muted-foreground'
                    }`}>
                      {step.label}
                    </span>
                  </div>

                  {/* Active step description */}
                  <AnimatePresence>
                    {desc && (
                      <motion.p
                        initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-xs text-muted-foreground ml-8 leading-relaxed"
                      >
                        {desc}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>

          {/* Rotating tips */}
          {isRunning && (
            <div className="border-t pt-4 space-y-2">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Lightbulb className="h-3.5 w-3.5" />
                {t(locale, 'deployProgress.tipPrefix')}
              </p>
              <AnimatePresence mode="wait">
                <motion.p
                  key={currentTipKey}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.3 }}
                  className="text-sm text-muted-foreground"
                >
                  {t(locale, `deployProgress.${currentTipKey}`)}
                </motion.p>
              </AnimatePresence>

              {/* Don't close warning */}
              <p className="text-xs text-muted-foreground/60 pt-1">
                {t(locale, 'deployProgress.doNotClose')}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
