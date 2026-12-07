import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, LoaderCircle, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api";
import productsData from "../../data/products.json";
import AddProduct from "./AddProduct";

const initialCategories = [...new Set(productsData.map((product) => product.category))];

function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState(initialCategories);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const loadFormData = async () => {
      setLoading(true);
      setError("");
      try {
        const [productResult, productListResult, categoryResult] = await Promise.all([
          id ? api.get(`/api/admin/products/${id}`) : Promise.resolve({ data: { product: null } }),
          api.get("/api/admin/products"),
          api.get("/api/admin/categories?status=Active"),
        ]);
        if (id && !productResult.data?.product) {
          throw new Error("The requested product could not be loaded.");
        }
        if (!Array.isArray(productListResult.data?.categories)) {
          throw new Error("The product category options were invalid.");
        }
        if (!Array.isArray(categoryResult.data?.categories)) {
          throw new Error("The managed category options were invalid.");
        }
        if (active) {
          setProduct(productResult.data.product);
          setCategories([
            ...new Set([
              ...initialCategories,
              ...productListResult.data.categories,
              ...categoryResult.data.categories.map((category) => category.name),
            ]),
          ]);
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadFormData();
    return () => {
      active = false;
    };
  }, [id]);

  const saveProduct = async (formData) => {
    setSaving(true);
    try {
      if (id) {
        await api.put(`/api/admin/products/${id}`, formData);
        toast.success("Product updated.");
      } else {
        await api.post("/api/admin/products", formData);
        toast.success("Product created.");
      }
      navigate("/admin/products", { replace: true });
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white text-sm font-medium text-slate-500">
        <LoaderCircle className="h-5 w-5 animate-spin text-emerald-600" />
        Loading product form...
      </div>
    );
  }

  if (error) {
    return (
      <section className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white px-6 py-14 text-center shadow-sm">
        <ShieldAlert className="h-9 w-9 text-rose-500" />
        <h1 className="mt-3 font-bold text-slate-800">Could not load product form</h1>
        <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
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
    <div>
      <button
        type="button"
        onClick={() => navigate("/admin/products")}
        disabled={saving}
        className="mb-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to products
      </button>
      <AddProduct
        key={product?.id || "new-product"}
        product={product}
        categories={categories}
        saving={saving}
        onClose={() => navigate("/admin/products")}
        onSave={saveProduct}
      />
    </div>
  );
}

export default ProductFormPage;
