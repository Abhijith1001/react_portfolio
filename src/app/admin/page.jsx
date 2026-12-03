import AdminApp from '@/components/admin/AdminApp';

export const metadata = {
  title: 'Admin',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  alternates: { canonical: null },
};

/** Content admin (Skapi). Access is enforced by Skapi: only admin accounts can write. */
export default function AdminPage() {
  return <AdminApp />;
}
