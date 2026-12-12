/**
 * Root Suspense boundary for every route. Pages read URL data (useParams,
 * useSearchParams) and the clock on the client; with cacheComponents, a
 * production build requires that to happen inside <Suspense>.
 * Screens render their own skeletons once mounted, so this stays blank.
 */
export default function Loading() {
  return <div aria-busy="true" className="min-h-dvh bg-bg" />;
}
