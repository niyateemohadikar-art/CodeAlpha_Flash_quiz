import { Loader2 } from 'lucide-react'

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  if (fullScreen) {
    return (
      <div className="min-h-screen bg-[#FAF8FF] flex flex-col items-center justify-center gap-3 px-4">
        <div className="w-12 h-12 rounded-2xl bg-violet-100 flex items-center justify-center shadow-sm">
          <Loader2 className="w-6 h-6 text-violet-600 animate-spin" />
        </div>
        <p className="text-sm font-medium text-slate-600">{label}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center py-14 gap-3">
      <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
        <Loader2 className="w-5 h-5 text-violet-600 animate-spin" />
      </div>
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  )
}
