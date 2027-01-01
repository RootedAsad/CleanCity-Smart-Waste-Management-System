/** Simple responsive table: scrolls inside its own container. columns: [{key, header, render?}] */
export default function DataTable({ columns, rows, rowKey = 'id' }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="min-w-full divide-y divide-line text-left text-sm">
        <thead className="bg-slate-50">
          <tr>{columns.map((c) => <th key={c.key} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold text-heading">{c.header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line bg-surface">
          {rows.map((r) => (
            <tr key={r[rowKey]}>{columns.map((c) => <td key={c.key} className="px-4 py-3 align-middle">{c.render ? c.render(r) : r[c.key]}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
