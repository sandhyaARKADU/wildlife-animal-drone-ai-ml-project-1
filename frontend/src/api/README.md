# API & Data Fetching

- **React Query** (`@tanstack/react-query`) is used for server state (API data). The app is wrapped with `QueryClientProvider` in `main.tsx`.
- **Query client** options live in `queryClient.ts` (stale time, cache time, retry).
- **Query keys** are centralized in `queryKeys.ts` so cache invalidation stays consistent.
- **Hooks** in `hooks.ts` expose:
  - Batch jobs: `useBatchJobsList`, `useBatchJobStatus`, `useBatchJobResults`, `useBatchJobFiles`, `useInvalidateBatchJobs`
  - Storage: `useStorageConfigs`, `useInvalidateStorageConfigs`
  - Missions: `useMissions`, `useInvalidateMissions`

Use these hooks in components for cached, refetchable data. After mutations (e.g. creating a storage config), call the matching `useInvalidate*` to refetch.
