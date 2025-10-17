import React from 'react';

export default function DataTable({
  columns = [],
  data = [],
  loading = false,
  emptyLabel = 'Aucune donnee',
  keyField = 'id',
  renderActions,
}) {
  const colCount = columns.length + (renderActions ? 1 : 0);

  return (
    <div className="table-responsive">
      <table className="table table-striped align-middle">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key || column.title} scope="col">
                {column.title}
              </th>
            ))}
            {renderActions ? (
              <th scope="col" className="text-end">
                Actions
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={colCount} className="text-center py-4">
                Chargement...
              </td>
            </tr>
          ) : null}

          {!loading && data.length === 0 ? (
            <tr>
              <td colSpan={colCount} className="text-center text-muted">
                {emptyLabel}
              </td>
            </tr>
          ) : null}

          {!loading &&
            data.map((row) => (
              <tr key={row[keyField] ?? JSON.stringify(row)}>
                {columns.map((column) => (
                  <td key={column.key || column.title}>
                    {typeof column.render === 'function' ? column.render(row) : row[column.key]}
                  </td>
                ))}
                {renderActions ? <td className="text-end">{renderActions(row)}</td> : null}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
