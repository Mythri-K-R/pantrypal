export default function RetailerProducts() {
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Products & Batches</h1>
        <p className="text-muted-foreground text-sm">View your product catalog and batch inventory</p>
      </div>

      <div className="rounded-xl border bg-card p-8 shadow-soft text-center">
        <span className="text-4xl mb-3 block">📦</span>
        <p className="font-medium">Product inventory view</p>
        <p className="text-sm text-muted-foreground mt-1">
          Add stock using the "Add Stock" page. Your products and batches will appear here once added.
        </p>
      </div>
    </div>
  );
}
