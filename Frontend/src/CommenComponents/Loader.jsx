const Loader = () => {
  return (
    <div
      role="status"
      aria-label="Loading Ozone Enterprises"
      className="flex min-h-screen items-center justify-center bg-white text-[#0c5940]"
    >
      <div className="flex items-center gap-3">
        <img
          src="/logo1.jpeg"
          alt=""
          className="h-12 w-12 object-contain"
        />
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#0c5940]/20 border-t-[#0c5940]" />
        <span className="text-sm font-semibold">Ozone Enterprises</span>
      </div>
    </div>
  );
};

export default Loader;