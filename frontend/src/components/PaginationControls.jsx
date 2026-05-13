import { memo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function PaginationControls({
  page = 1,
  totalPages = 1,
  total = 0,
  itemLabel = 'records',
  loading = false,
  onPrevious,
  onNext
}) {
  if (totalPages <= 1 && total <= 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/5 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-app-muted">
        {loading ? 'Loading...' : `${total.toLocaleString()} ${itemLabel}`}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onPrevious}
          disabled={loading || page <= 1}
          className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-app-text transition hover:bg-white/10 disabled:opacity-50"
        >
          <ChevronLeft size={16} />
          Previous
        </button>

        <div className="min-w-[120px] text-center text-sm text-app-muted">
          Page {page} / {Math.max(1, totalPages)}
        </div>

        <button
          type="button"
          onClick={onNext}
          disabled={loading || page >= totalPages}
          className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-app-text transition hover:bg-white/10 disabled:opacity-50"
        >
          Next
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export default memo(PaginationControls);
