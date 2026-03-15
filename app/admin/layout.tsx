// Generated: 2026-03-14 12:00
import AdminSidebar from '@/components/AdminSidebar';

export const metadata = { title: { default: '管理后台', template: '%s | 管理后台' } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-layout font-sans">
      <AdminSidebar />
      <div className="admin-main">{children}</div>
    </div>
  );
}
