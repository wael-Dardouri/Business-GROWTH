import React, { useState } from 'react';

export default function SearchBar({ placeholder = 'Rechercher...', onSearch, initialValue = '' }) {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (typeof onSearch === 'function') {
      onSearch(value.trim());
    }
  };

  return (
    <form className="d-flex gap-2" onSubmit={handleSubmit} role="search">
      <input
        className="form-control"
        type="search"
        placeholder={placeholder}
        aria-label="Recherche"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="submit" className="btn btn-outline-primary">
        Rechercher
      </button>
    </form>
  );
}
