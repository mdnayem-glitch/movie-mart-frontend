"use client";

import { useState } from "react";
import TopFilter, { type MovieFilters } from "./TopFilter";
import MoviesList from "./MoviesList";

// Client wrapper: holds the filter state so the filter bar and the list
// can talk to each other while the page itself stays a server component.
const FilmTradeContent = () => {
  const [filters, setFilters] = useState<MovieFilters>();

  return (
    <>
      <TopFilter onChange={setFilters} />
      <MoviesList filters={filters} />
    </>
  );
};

export default FilmTradeContent;
