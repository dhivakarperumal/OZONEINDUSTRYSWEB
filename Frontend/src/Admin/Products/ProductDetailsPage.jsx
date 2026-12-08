import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, LoaderCircle, ShieldAlert } from "lucide-react";
import api from "../../api";
import ProductPreview from "./ProductPreview";

function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get(`/api/admin/products/${id}`);
        if (!data?.product || typeof data.product !== "object") {
          throw new Error("The product details response was invalid.");
        }
        if (active) setProduct(data.product);
      } catch (requestError) {
        if (active) setError(requestError.message || "Could not load product details.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProduct();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div
        role="status"
        className="flex min-h-64 items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white text-sm font-medium text-slate-500"
      >
        <LoaderCircle className="h-5 w-5 animate-spin text-emerald-600" />
        Loading product details...
      </div>
    );
  }

  if (error || !product) {
    return (
      <section
        role="alert"
        className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-14 text-center shadow-sm"
      >
        <ShieldAlert className="h-9 w-9 text-rose-500" />
        <h1 className="mt-3 font-bold text-slate-800">Could not load product details</h1>
        <p className="mt-1 max-w-md text-sm text-slate-500">
          {error || "The requested product could not be found."}
        </p>
        <button
          type="button"
          onClick={() => navigate("/admin/products")}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#081A59] px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to products
        </button>
      </section>
    );
  }

  return (
    <ProductPreview
      product={product}
      fullPage
      onClose={() => navigate("/admin/products")}
      onEdit={() => navigate(`/admin/products/${product.id}/edit`)}
    />
  );
}

export default ProductDetailsPage;
