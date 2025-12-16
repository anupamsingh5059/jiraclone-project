import { Button } from "@/components/ui/Button";

export default function Pagination({ pagination, loading, onPageChange }) {
  if (pagination.pages <= 1) return null;

  const handlePrevious = () => {
    if (pagination.page > 1 && !loading) {
      onPageChange(pagination.page - 1);
    }
  };

  const handleNext = () => {
    if (pagination.page < pagination.pages && !loading) {
      onPageChange(pagination.page + 1);
    }
  };

  return (
    <div className="flex items-center justify-between mt-6">
      <p className="text-sm text-muted-foreground">
        Page {pagination.page} of {pagination.pages}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handlePrevious}
          disabled={pagination.page === 1 || loading}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleNext}
          disabled={pagination.page === pagination.pages || loading}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

