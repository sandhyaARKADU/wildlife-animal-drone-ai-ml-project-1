# Global Store (Zustand)

- **Zustand** is used for client-only UI state that is shared across components without prop drilling.
- **`useAppStore`** holds:
  - Bulk upload flow: `activeJobId`, `completedJobId`, `bulkUploadError`
  - Actions: `onJobSubmitted`, `onJobComplete`, `onBulkError`, `setBulkUploadError`, `setCompletedJobId`, `clearBulkState`

Use `useAppStore((s) => s.activeJobId)` (or other selectors) in components that need this state. Prefer React Query for server data and Zustand for UI/flow state.
