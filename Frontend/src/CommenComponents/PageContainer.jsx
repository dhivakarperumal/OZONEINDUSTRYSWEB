const PageContainer = ({ children, className = "" }) => {
  return (
    <div
      className={`mx-auto w-full min-w-0 max-w-screen-2xl px-4 sm:px-6 lg:px-8 xl:px-10 ${className}`}
    >
      {children}
    </div>
  );
};

export default PageContainer;