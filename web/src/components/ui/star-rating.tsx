export function StarRating({ rating, onRate, readonly = false }: { rating: number; onRate?: (r: number) => void; readonly?: boolean }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          className={`text-xl transition-colors ${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'} ${star <= rating ? 'text-amber-500' : 'text-gray-300 dark:text-gray-600'}`}
          onClick={() => onRate?.(star)}
        >
          ★
        </button>
      ))}
    </div>
  );
}
