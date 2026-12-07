function Categery({ value, onChange, categories }) {
  return (
    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
      Category
      <input
        required
        maxLength={100}
        list="admin-product-categories"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Choose or enter a category"
        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
      />
      <datalist id="admin-product-categories">
        {categories.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>
    </label>
  );
}

export default Categery;