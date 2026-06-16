/**
 * Next.js Instant Loading UI for /dashboard route segment.
 *
 * This file is rendered IMMEDIATELY by the framework while the page component
 * JavaScript is still being downloaded, parsed, and hydrated. It prevents the
 * user from seeing a blank white screen during initial navigation.
 *
 * Uses pure CSS animation (Tailwind `animate-pulse`) — zero JS required.
 */
export default function DashboardLoading() {
  return (
    <div className="max-w-[1240px] mx-auto w-full animate-pulse px-1">
      {/* Greeting skeleton */}
      <div className="mb-6 md:mb-8 mt-2">
        <div className="h-9 bg-gray-200/70 rounded-xl w-64 mb-3" />
        <div className="h-5 bg-gray-200/70 rounded-lg w-96 max-w-full" />
      </div>

      {/* Stats grid skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex flex-col bg-white rounded-[20px] p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 min-h-[140px] justify-between"
          >
            <div className="flex justify-between items-start">
              <div className="h-4 bg-gray-100 rounded-md w-24" />
              <div className="size-7 bg-gray-100 rounded-md" />
            </div>
            <div className="h-10 bg-gray-200/70 rounded-lg w-14 mt-auto" />
          </div>
        ))}
      </div>

      {/* Quick actions skeleton */}
      <div className="mb-8">
        <div className="h-6 bg-gray-200/70 rounded-md w-32 mb-3.5" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="flex items-center justify-center gap-4 rounded-[16px] border border-gray-100 bg-white py-5 px-4 h-[76px] shadow-[0px_2px_12px_rgba(0,0,0,0.03)]"
            >
              <div className="size-12 bg-gray-100 rounded-xl shrink-0" />
              <div className="h-5 bg-gray-200/70 rounded-md w-28" />
            </div>
          ))}
        </div>
      </div>

      {/* Two-column panels skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pb-12">
        {/* Task Focus skeleton */}
        <div className="rounded-[20px] bg-white shadow-[0px_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 overflow-hidden min-h-[360px]">
          <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-50/50">
            <div className="h-5 bg-gray-200/70 rounded-md w-28" />
            <div className="h-4 bg-gray-100 rounded-md w-16" />
          </div>
          <div className="p-6 flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex items-center gap-3.5 rounded-[12px] bg-gray-50/60 border border-gray-100 px-4 py-3.5"
              >
                <div className="size-5 rounded-full bg-gray-200/60" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <div className="h-4 bg-gray-200/70 rounded-md w-3/5" />
                  <div className="h-3 bg-gray-100 rounded-md w-2/5" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Notes skeleton */}
        <div className="rounded-[20px] bg-white shadow-[0px_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 overflow-hidden min-h-[360px]">
          <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-50/50">
            <div className="h-5 bg-gray-200/70 rounded-md w-28" />
            <div className="h-4 bg-gray-100 rounded-md w-16" />
          </div>
          <div className="p-6 flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="rounded-[12px] bg-gray-50/60 border border-gray-100 px-4 py-3.5 flex flex-col gap-2"
              >
                <div className="h-4 bg-gray-200/70 rounded-md w-2/5" />
                <div className="h-3 bg-gray-100 rounded-md w-4/5" />
                <div className="h-3 bg-gray-100/50 rounded-md w-20 mt-0.5" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
