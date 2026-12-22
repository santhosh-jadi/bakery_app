import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="btn-secondary !py-2 !px-3 !text-xs"
      >
        <ChevronLeft className="h-4 w-4" /> Prev
      </button>
      <span className="px-3 text-xs font-semibold text-cocoa">
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="btn-secondary !py-2 !px-3 !text-xs"
      >
        Next <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
