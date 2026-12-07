import { Link } from "react-router-dom";
import { getBackendAssetUrl } from "../api";
import usePublicCategories from "../utils/usePublicCategories";

const productCategoryBySlug = new Map([
    ["mosquito-net-windows", "Mosquito Nets"],
    ["mosquito-net-doors", "Mosquito Doors"],
    ["blinds", "Window Blinds"],
]);

const CategorySection = () => {
    const { categories, loading, error } = usePublicCategories();

    return (
        <section className="py-16 bg-[radial-gradient(circle_at_top_left,_rgba(12,89,64,0.08),_transparent_35%),linear-gradient(to_bottom,#ffffff,#f7fcf9)]">
            <div className="max-w-7xl mx-auto px-4">

                {/* Heading */}
                <div className="text-center mb-12">
                    <span className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#eaf7ed] text-[#0c5940] font-semibold uppercase tracking-widest text-xs">
                        Explore
                    </span>

                    <h2 className="text-4xl font-black mt-6 leading-tight">
                        <span className="text-gray-900">Shop By</span>{" "}
                        <span
                            className="text-transparent bg-clip-text"
                            style={{
                                backgroundImage:
                                    "linear-gradient(90deg, #0c5940 0%, #0ea5e9 45%, #22c55e 100%)",
                            }}
                        >
                            Category
                        </span>
                    </h2>

                    <p className="text-slate-600 mt-3 max-w-2xl mx-auto">
                        Discover our premium collection of architectural hardware and
                        mosquito protection solutions.
                    </p>
                </div>

                {/* Categories */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    {loading && (
                        <p className="col-span-full py-8 text-center text-slate-500">
                            Loading categories...
                        </p>
                    )}
                    {!loading && error && (
                        <p className="col-span-full py-8 text-center text-red-600" role="alert">
                            Unable to load categories: {error}
                        </p>
                    )}
                    {!loading && !error && categories.length === 0 && (
                        <p className="col-span-full py-8 text-center text-slate-500">
                            No categories are available right now.
                        </p>
                    )}
                    {categories.map((category) => (
                        <Link
                            key={category.id}
                            to="/products"
                            state={{
                                category: productCategoryBySlug.get(category.slug) || category.name,
                            }}
                            className="group"
                        >
                            <div className="relative bg-white rounded-[32px] p-8 shadow-lg border border-gray-100 hover:border-[#0c5940]/30 transition-all duration-500 hover:-translate-y-3 hover:shadow-2xl overflow-hidden">

                                {/* Background Circle */}
                                <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-gradient-to-br from-[#0c5940]/15 to-[#081A59]/10 group-hover:scale-125 transition duration-700"></div>

                                {/* Image */}
                                <div className="relative z-10 flex justify-center">
                                    <div className="w-45 h-45 lg:w-50 lg:h-50 rounded-full overflow-hidden border-4 border-white shadow-2xl">
                                        {category.image ? (
                                            <img
                                                src={getBackendAssetUrl(category.image)}
                                                alt={category.name}
                                                className="w-full h-full object-cover group-hover:scale-110 transition duration-700"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center bg-[#eaf7ed] text-5xl font-black text-[#0c5940]">
                                                {category.name.charAt(0)}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="relative z-10 mt-8 text-center">
                                    <h3 className="text-xl font-bold bg-gradient-to-r from-[#0c5940] via-[#0a7d5a] to-[#08124E] bg-clip-text text-transparent">
                                        {category.name}
                                    </h3>

                                    {/* <p className="mt-3 text-sm text-slate-500">
                                        Premium fitment collection with elegant finishes.
                                    </p> */}
                                    <div className="mt-6 inline-flex items-center gap-2 font-semibold group-hover:gap-4 transition-all duration-300">
                                        <span className="bg-gradient-to-r from-[#08124E] to-[#0c5940] bg-clip-text text-transparent">
                                            Explore
                                        </span>
                                        <span className="text-xl text-[#08124E] group-hover:translate-x-1 transition-transform">
                                            →
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>

            </div>
        </section>
    );
};

export default CategorySection;