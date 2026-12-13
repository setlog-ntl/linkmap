import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  // 큐가 없으면 기본 dummy 큐가 예외를 던져, 만료된 ISR 페이지가 다음 배포까지 STALE로 고정된다.
  queue: memoryQueue,
});
