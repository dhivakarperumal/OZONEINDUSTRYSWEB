import { useAuth } from "../PrivateRouter/authContext";

function AdminHome() {
  const { profileName } = useAuth();

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
        Admin dashboard
      </p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">
        Welcome, {profileName}
      </h1>
      <p className="mt-2 text-slate-600">
        You are signed in with administrator access.
      </p>
    </section>
  );
}

export default AdminHome;
