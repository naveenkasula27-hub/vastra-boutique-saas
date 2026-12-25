import { requireSession } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { PageHeader, Section } from "@/components/ui";
import { StoreForm, StaffForm } from "@/components/SettingsForms";
import { toggleStaffAction } from "@/app/actions/settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { store, user } = await requireSession();
  const staff = await all(`SELECT * FROM users WHERE store_id = ? ORDER BY role, name`, [store.id]);
  const counts = await get(
    `SELECT (SELECT COUNT(*) FROM products WHERE store_id = ?) products,
            (SELECT COUNT(*) FROM variants WHERE store_id = ?) variants,
            (SELECT COUNT(*) FROM invoices WHERE store_id = ?) invoices,
            (SELECT COUNT(*) FROM customers WHERE store_id = ?) customers`,
    [store.id, store.id, store.id, store.id]
  );

  return (
    <>
      <PageHeader title="Settings" sub="Shop details, staff logins and your data." />

      <div className="space-y-5 p-5 sm:p-8">
        <Section title="Shop details" sub="These appear on every bill you print">
          {user.role === "owner" ? (
            <StoreForm store={store} />
          ) : (
            <p className="rounded-lg bg-ink-50 px-3.5 py-3 text-sm text-ink-600">
              Only the owner can change shop details. Ask them to update it.
            </p>
          )}
        </Section>

        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="Staff logins" sub="Who can get into this shop">
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {staff.map((s) => (
                    <tr key={s.id}>
                      <td className="font-bold">{s.name}{s.id === user.id ? " (you)" : ""}</td>
                      <td className="text-xs text-ink-500">{s.email}</td>
                      <td className="capitalize text-ink-500">{s.role}</td>
                      <td>
                        <span className={`chip ${s.active ? "bg-emerald-50 text-emerald-700" : "bg-ink-100 text-ink-500"}`}>
                          {s.active ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="text-right">
                        {user.role === "owner" && s.role !== "owner" && (
                          <form action={toggleStaffAction}>
                            <input type="hidden" name="id" value={s.id} />
                            <button className="text-xs font-bold text-ink-400 hover:text-rose-600">
                              {s.active ? "Disable" : "Enable"}
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {user.role === "owner" && (
              <div className="mt-6 border-t border-ink-100 pt-5">
                <h3 className="mb-3 text-sm font-extrabold">Add a staff login</h3>
                <StaffForm />
              </div>
            )}
          </Section>

          <Section title="Your data" sub="Download anything, any time — it is yours">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["products", "Designs & stock", `${counts.variants} rows`],
                ["invoices", "Bills", `${counts.invoices} bills`],
                ["items", "Bill line items", "Item-wise with tax"],
                ["customers", "Customers", `${counts.customers} people`],
              ].map(([kind, label, hint]) => (
                <a key={kind} href={`/api/export/${kind}`} className="card card-lift block p-4">
                  <p className="text-sm font-extrabold">{label}</p>
                  <p className="text-xs text-ink-500">{hint}</p>
                  <p className="mt-2 text-xs font-bold text-saffron-700">Download CSV →</p>
                </a>
              ))}
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              {[
                ["Designs", counts.products],
                ["Size rows", counts.variants],
                ["Bills", counts.invoices],
                ["Customers", counts.customers],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-ink-50 p-3">
                  <dt className="text-[0.65rem] font-bold uppercase tracking-wider text-ink-500">{k}</dt>
                  <dd className="num text-lg font-extrabold">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>
        </div>
      </div>
    </>
  );
}
