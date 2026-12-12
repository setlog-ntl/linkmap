'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LinkmapLogo } from '@/components/icons/linkmap-logo';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { ThemeToggle } from '@/components/theme-toggle';
import { IconTooltip } from '@/components/ui/icon-tooltip';
import { Menu, Globe, Search, BookOpen, PenLine, ChevronDown, Settings, LogOut, Bot, User, GitBranch, Wrench, ArrowRight, Rocket, BarChart3, Trophy, Code, Palette, Workflow, Library, Gift } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { GUIDE_CATEGORIES_DATA, LEARNING_STAGES_DATA, GUIDE_DATA, getGuideDataByCategory } from '@/data/ui/guide-data';

const STAGE_ICON_MAP: Record<string, LucideIcon> = {
  start: Bot, develop: Code, polish: Palette, deploy: Rocket, scale: Workflow,
};
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useUIStore } from '@/stores/ui-store';
import { useLocaleStore } from '@/stores/locale-store';
import { t, localeNames } from '@/lib/i18n';
import type { Locale } from '@/lib/i18n';
import type { Profile } from '@/types';

interface HeaderProps {
  profile: Profile | null;
}

export function Header({ profile: profileProp }: HeaderProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [clientProfile, setClientProfile] = useState<Profile | null>(null);

  // 서버에서 profile이 전달되지 않은 공개 페이지에서 클라이언트 인증 상태 확인
  useEffect(() => {
    if (profileProp) return;
    let cancelled = false;
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || cancelled) return;
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        if (!cancelled && data) setClientProfile(data as Profile);
      } catch {
        // 인증 확인 실패는 무시
      }
    })();
    return () => { cancelled = true; };
  }, [profileProp, supabase]);

  const profile = profileProp ?? clientProfile;
  const { sidebarOpen, setSidebarOpen, setCommandOpen } = useUIStore();
  const { locale, setLocale } = useLocaleStore();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setClientProfile(null);
    router.push('/');
    router.refresh();
  };

  const navLinks = (
    <>
      <Link
        href="/sites/new"
        prefetch={false}
        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
        onClick={() => setSidebarOpen(false)}
      >
        <Rocket className="h-3.5 w-3.5" />
        원클릭 배포
      </Link>
      <Link
        href="/resources"
        prefetch={false}
        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
        onClick={() => setSidebarOpen(false)}
      >
        <Gift className="h-3.5 w-3.5" />
        무료배포 자료
      </Link>
      {!profile && (
        <Link
          href="/demo"
          prefetch={false}
          className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => setSidebarOpen(false)}
        >
          샘플 프로젝트
        </Link>
      )}
      {profile && (
        <Link
          href="/dashboard"
          prefetch={false}
          className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => setSidebarOpen(false)}
        >
          {t(locale, 'common.dashboard')}
        </Link>
      )}
      <Link
        href="/pricing"
        prefetch={false}
        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        onClick={() => setSidebarOpen(false)}
      >
        {t(locale, 'nav.pricing')}
      </Link>
      <Link
        href="/services"
        prefetch={false}
        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        onClick={() => setSidebarOpen(false)}
      >
        {t(locale, 'nav.serviceCatalog')}
      </Link>
      <Link
        href="/feedback"
        prefetch={false}
        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        onClick={() => setSidebarOpen(false)}
      >
        기능 요청
      </Link>
      <Link
        href="/showcase"
        prefetch={false}
        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
        onClick={() => setSidebarOpen(false)}
      >
        <Trophy className="h-3.5 w-3.5" />
        쇼케이스
      </Link>

      <Link
        href="/blog"
        prefetch={false}
        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
        onClick={() => setSidebarOpen(false)}
      >
        <PenLine className="h-3.5 w-3.5" />
        블로그
      </Link>

      {/* Guides dropdown — 학습 단계별 그룹 */}
      <DropdownMenu>
        <DropdownMenuTrigger className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 outline-none">
          <BookOpen className="h-3.5 w-3.5" />
          {t(locale, 'nav.guides')}
          <ChevronDown className="h-3 w-3" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72 max-h-[70vh] overflow-y-auto">
          {/* 전체 보기 — 최상단 */}
          <DropdownMenuItem asChild>
            <Link href="/guides" prefetch={false} onClick={() => setSidebarOpen(false)} className="flex items-center gap-2 font-medium">
              <BookOpen className="h-3.5 w-3.5" />
              가이드 전체 보기
              <ArrowRight className="h-3.5 w-3.5 ml-auto" />
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />

          {/* 기본 개념 — 학습 단계별 */}
          <DropdownMenuLabel className="flex items-center gap-1.5 text-xs">
            <BookOpen className="h-3.5 w-3.5" />
            {GUIDE_CATEGORIES_DATA.concept.label}
          </DropdownMenuLabel>
          {LEARNING_STAGES_DATA.map((stage) => {
            const StageIcon = STAGE_ICON_MAP[stage.id] ?? BookOpen;
            const stageGuides = stage.slugs
              .map(slug => GUIDE_DATA.find(g => g.slug === slug))
              .filter(Boolean);
            if (stageGuides.length === 0) return null;
            return (
              <Collapsible key={stage.id}>
                <CollapsibleTrigger className="flex items-center gap-2 w-full px-2 py-1.5 text-sm rounded-sm hover:bg-accent hover:text-accent-foreground cursor-pointer">
                  <StageIcon className="h-3.5 w-3.5 opacity-60 shrink-0" />
                  <span className="flex-1 text-left font-medium">{stage.label}</span>
                  <span className="text-[10px] text-muted-foreground mr-1">{stageGuides.length}</span>
                  <ChevronDown className="h-3 w-3 opacity-50 transition-transform duration-200 [[data-state=open]>&]:rotate-180" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="ml-4 border-l border-border/50 pl-2 py-0.5">
                    {stageGuides.map((guide) => {
                      if (!guide) return null;
                      return (
                        <DropdownMenuItem key={guide.slug} asChild className="text-xs h-7">
                          <Link href={guide.href} prefetch={false} onClick={() => setSidebarOpen(false)}>
                            {guide.title}
                          </Link>
                        </DropdownMenuItem>
                      );
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            );
          })}

          {/* 서비스 가이드 */}
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="flex items-center gap-1.5 text-xs">
            <Wrench className="h-3.5 w-3.5" />
            {GUIDE_CATEGORIES_DATA.service.label}
          </DropdownMenuLabel>
          {getGuideDataByCategory('service').map((guide) => (
            <DropdownMenuItem key={guide.slug} asChild>
              <Link href={guide.href} prefetch={false} onClick={() => setSidebarOpen(false)}>
                {guide.title}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Link
        href="/glossary"
        prefetch={false}
        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
        onClick={() => setSidebarOpen(false)}
      >
        <Library className="h-3.5 w-3.5" />
        용어사전
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <Link href="/" prefetch={false} className="flex items-center gap-2 font-bold text-xl">
          <LinkmapLogo size={32} />
          <div className="flex items-center">
            <span className="text-[#38bdf8]">Link</span>
            <span className="text-foreground">map</span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="ml-8 hidden md:flex items-center gap-6">
          {navLinks}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {/* Command Palette Hint */}
          <Button
            variant="outline"
            size="sm"
            className="hidden md:flex items-center gap-2 h-8 px-2 text-muted-foreground"
            onClick={() => setCommandOpen(true)}
          >
            <Search className="h-3.5 w-3.5" />
            <span className="text-xs">{t(locale, 'commandPalette.search')}</span>
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              <span className="text-xs">⌘</span>K
            </kbd>
          </Button>

          {/* Language Toggle */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconTooltip label="언어 변경">
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Globe className="h-4 w-4" />
                </Button>
              </IconTooltip>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(Object.keys(localeNames) as Locale[]).map((loc) => (
                <DropdownMenuItem
                  key={loc}
                  onClick={() => setLocale(loc)}
                  className={locale === loc ? 'font-bold' : ''}
                >
                  {localeNames[loc]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <ThemeToggle />

          {/* Auth buttons */}
          <div className="flex items-center gap-2">
            {profile ? (
              <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                      <Avatar className="h-7 w-7">
                        <AvatarImage src={profile.avatar_url || undefined} alt={profile.name || ''} />
                        <AvatarFallback className="text-xs">
                          {profile.name?.charAt(0)?.toUpperCase() || profile.email.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56" align="end">
                    <div className="flex items-center gap-2 p-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={profile.avatar_url || undefined} alt={profile.name || ''} />
                        <AvatarFallback>{profile.name?.charAt(0)?.toUpperCase() || 'U'}</AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{profile.name || t(locale, 'common.home')}</span>
                        <span className="text-xs text-muted-foreground">{profile.email}</span>
                      </div>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/settings/account" prefetch={false}>
                        <User className="mr-2 h-4 w-4" />
                        {t(locale, 'nav.settingsAccount')}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/settings/github" prefetch={false}>
                        <GitBranch className="mr-2 h-4 w-4" />
                        {t(locale, 'nav.settingsGithub')}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/settings/developer" prefetch={false}>
                        <Wrench className="mr-2 h-4 w-4" />
                        {t(locale, 'nav.settingsDeveloper')}
                      </Link>
                    </DropdownMenuItem>
                    {profile.is_admin && (
                      <DropdownMenuItem asChild>
                        <Link href="/admin/ai-config" prefetch={false}>
                          <Bot className="mr-2 h-4 w-4" />
                          {t(locale, 'nav.adminAi')}
                        </Link>
                      </DropdownMenuItem>
                    )}
                    {profile.is_admin && (
                      <DropdownMenuItem asChild>
                        <Link href="/admin/usage-stats" prefetch={false}>
                          <BarChart3 className="mr-2 h-4 w-4" />
                          기능 통계
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut}>
                      <LogOut className="mr-2 h-4 w-4" />
                      {t(locale, 'common.logout')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild className="hidden md:inline-flex">
                  <Link href="/login" prefetch={false}>{t(locale, 'common.login')}</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href="/signup" prefetch={false}>{t(locale, 'common.signup')}</Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile menu */}
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild className="md:hidden">
              <IconTooltip label="메뉴">
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Menu className="h-5 w-5" />
                </Button>
              </IconTooltip>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 overflow-y-auto pb-safe">
              {/* 스크린리더용 제목 (Radix Dialog 접근성 요구) — 시각적으로는 숨김 */}
              <SheetTitle className="sr-only">메뉴</SheetTitle>
              <nav className="flex flex-col gap-2 mt-8">
                <Link
                  href="/sites/new"
                  prefetch={false}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 flex items-center gap-2"
                  onClick={() => setSidebarOpen(false)}
                >
                  <Rocket className="h-4 w-4" />
                  원클릭 배포
                </Link>
                <Link
                  href="/resources"
                  prefetch={false}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 flex items-center gap-2"
                  onClick={() => setSidebarOpen(false)}
                >
                  <Gift className="h-4 w-4" />
                  무료배포 자료
                </Link>
                {!profile && (
                  <Link
                    href="/demo"
                    prefetch={false}
                    className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5"
                    onClick={() => setSidebarOpen(false)}
                  >
                    샘플 프로젝트
                  </Link>
                )}
                {profile && (
                  <>
                    <div className="flex items-center gap-2 px-2.5 py-1.5 mb-1">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={profile.avatar_url || undefined} alt={profile.name || ''} />
                        <AvatarFallback className="text-xs">
                          {profile.name?.charAt(0)?.toUpperCase() || profile.email.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{profile.name || t(locale, 'common.home')}</span>
                        <span className="text-xs text-muted-foreground">{profile.email}</span>
                      </div>
                    </div>
                    <div className="border-t my-1" />
                    <Link
                      href="/dashboard"
                      prefetch={false}
                      className="text-sm font-medium text-foreground px-2.5 py-1.5"
                      onClick={() => setSidebarOpen(false)}
                    >
                      {t(locale, 'common.dashboard')}
                    </Link>
                  </>
                )}
                <Link
                  href="/pricing"
                  prefetch={false}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5"
                  onClick={() => setSidebarOpen(false)}
                >
                  {t(locale, 'nav.pricing')}
                </Link>
                <Link
                  href="/services"
                  prefetch={false}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5"
                  onClick={() => setSidebarOpen(false)}
                >
                  {t(locale, 'nav.serviceCatalog')}
                </Link>
                <Link
                  href="/showcase"
                  prefetch={false}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 flex items-center gap-2"
                  onClick={() => setSidebarOpen(false)}
                >
                  <Trophy className="h-4 w-4" />
                  쇼케이스
                </Link>

                <Link
                  href="/blog"
                  prefetch={false}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 flex items-center gap-2"
                  onClick={() => setSidebarOpen(false)}
                >
                  <PenLine className="h-4 w-4" />
                  블로그
                </Link>

                <Link
                  href="/glossary"
                  prefetch={false}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 flex items-center gap-2"
                  onClick={() => setSidebarOpen(false)}
                >
                  <Library className="h-4 w-4" />
                  용어사전
                </Link>

                <div className="border-t my-2" />

                {/* 가이드 — 전체 보기 최상단 */}
                <Link
                  href="/guides"
                  prefetch={false}
                  className="text-sm font-medium text-foreground hover:text-brand-blue transition-colors px-2.5 py-1.5 flex items-center gap-2"
                  onClick={() => setSidebarOpen(false)}
                >
                  <BookOpen className="h-4 w-4" />
                  가이드 전체 보기
                  <ArrowRight className="h-3.5 w-3.5 ml-auto" />
                </Link>

                {/* 기본 개념 — 학습 단계별 */}
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-semibold px-2.5 mb-1 mt-2">
                  {GUIDE_CATEGORIES_DATA.concept.label}
                </p>
                {LEARNING_STAGES_DATA.map((stage) => {
                  const StageIcon = STAGE_ICON_MAP[stage.id] ?? BookOpen;
                  const stageGuides = stage.slugs
                    .map(slug => GUIDE_DATA.find(g => g.slug === slug))
                    .filter(Boolean);
                  if (stageGuides.length === 0) return null;
                  return (
                    <Collapsible key={stage.id}>
                      <CollapsibleTrigger className="w-full text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 flex items-center gap-2 cursor-pointer">
                        <StageIcon className="h-3.5 w-3.5 opacity-60 shrink-0" />
                        <span className="flex-1 text-left">{stage.label}</span>
                        <span className="text-[10px] text-muted-foreground mr-1">{stageGuides.length}</span>
                        <ChevronDown className="h-3 w-3 opacity-50 transition-transform duration-200 [[data-state=open]>&]:rotate-180" />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="ml-7 border-l border-border/50 pl-2 py-0.5">
                          {stageGuides.map((guide) => {
                            if (!guide) return null;
                            return (
                              <Link
                                key={guide.slug}
                                href={guide.href}
                                prefetch={false}
                                className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 flex items-center gap-1.5"
                                onClick={() => setSidebarOpen(false)}
                              >
                                {guide.title}
                              </Link>
                            );
                          })}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  );
                })}

                {/* 서비스 가이드 */}
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-semibold px-2.5 mb-1 mt-2">
                  {GUIDE_CATEGORIES_DATA.service.label}
                </p>
                {getGuideDataByCategory('service').map((guide) => (
                  <Link
                    key={guide.slug}
                    href={guide.href}
                    prefetch={false}
                    className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 flex items-center gap-2"
                    onClick={() => setSidebarOpen(false)}
                  >
                    {guide.title}
                  </Link>
                ))}

                <div className="border-t my-2" />
                {!profile ? (
                  <>
                    <Link href="/login" prefetch={false} className="text-sm font-medium px-2.5 py-1.5" onClick={() => setSidebarOpen(false)}>
                      {t(locale, 'common.login')}
                    </Link>
                    <Link href="/signup" prefetch={false} className="text-sm font-medium px-2.5 py-1.5" onClick={() => setSidebarOpen(false)}>
                      {t(locale, 'common.signup')}
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/settings"
                      prefetch={false}
                      className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5 flex items-center gap-2"
                      onClick={() => setSidebarOpen(false)}
                    >
                      <Settings className="h-4 w-4" />
                      {t(locale, 'common.settings')}
                    </Link>
                    <button
                      onClick={() => { handleSignOut(); setSidebarOpen(false); }}
                      className="text-sm font-medium text-muted-foreground hover:text-foreground text-left px-2.5 py-1.5 flex items-center gap-2"
                    >
                      <LogOut className="h-4 w-4" />
                      {t(locale, 'common.logout')}
                    </button>
                  </>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
