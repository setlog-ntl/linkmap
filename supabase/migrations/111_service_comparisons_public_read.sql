-- ============================================================
-- 서비스 비교 데이터 공개 읽기 (M049 누락분)
-- 기존: authenticated만 SELECT 가능 (M002)
-- 변경: anon 포함 누구나 읽기 가능
-- 이유: /services/compare는 공개 SEO 페이지인데 비로그인 방문자·검색 크롤러에게
--       comparisons가 빈 배열로 내려가 "비교 데이터가 아직 없습니다"만 표시됐다
--       (2026-12-12 라이브 확인). M049에서 다른 카탈로그 테이블은 공개했으나 이 테이블이 빠졌다.
--       비교표는 공식 가격·기능 기반 공개 콘텐츠로, 사용자 데이터가 없다.
-- ============================================================

DROP POLICY IF EXISTS "Authenticated users can view comparisons" ON public.service_comparisons;
CREATE POLICY "public_read_service_comparisons"
  ON public.service_comparisons
  FOR SELECT
  USING (true);
