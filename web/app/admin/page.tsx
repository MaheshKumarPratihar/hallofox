import { ArrowLeft } from "lucide-react";
import AdminDashboard from "../AdminDashboard";
import "../admin.css";

export const metadata = {
  title: "Admin dashboard · Hallofox",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <>
      <header>
        <div className="wrap bar admin-bar">
          <a className="brand" href="/">
            <img src="/assets/fox.svg" alt="" width={43} height={40} />
            Hallofox
          </a>
          <a href="/">
            <ArrowLeft size={17} /> Back to Learn
          </a>
        </div>
      </header>
      <main className="wrap admin-page">
        <h1>Admin dashboard</h1>
        <div className="admin-panel">
          <AdminDashboard />
        </div>
      </main>
    </>
  );
}
