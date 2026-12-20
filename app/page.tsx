"use client";

import React, { useEffect, useMemo } from "react";
import HomeBanner from "@app/pages/HomeBanner";
import HomeMoviesList, { type BgType } from "@app/pages/HomeMoviesList";
import Faq from "@app/pages/Faq";
import {
  IMovies,
  SelectOption,
  useGetMovieFormOptionsQuery,
  useGetMoviesQuery,
} from "@/store/moviesApi";
import { IEvents, useGetHomeEventsQuery } from "@/store/eventsApi";
import { IWatchVideo, useGetWatchVideosQuery } from "@/store/watchVideosApi";
import { useGetWatchVideoFormOptionsQuery } from "@/store/homeRefsApi";
import { idOf, labelOf, toSlug } from "./movies-list/components/movieCard";
import PopularLanguages from "./pages/PopularLanguages";
import PopularGeners from "./pages/PopularGeners";
import EventsCategory from "./pages/EventsCategory";
import Top10Picks, { isTop10Label } from "./pages/Top10Picks";

type Ref = Parameters<typeof idOf>[0];

// Top 10 Picks is always at the 3rd position (after the first 2 sliders)
const TOP10_POSITION = 2;

const NO_EVENTS: IEvents[] = [];
const NO_VIDEOS: IWatchVideo[] = [];
const ID_RE = /^[a-f0-9]{24}$/i;
const SKIP_KEY_RE =
  /(icon|image|img|color|slug|url|createdat|updatedat|order|status)/i;

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

// Remove leading emoji / extra spaces from a name
const clean = (s: string) =>
  s.replace(/^[\p{Extended_Pictographic}\uFE0F\u200d\s]+/u, "").trim();

// id string from a ref (string or object)
const refId = (ref: unknown): string => {
  if (!ref) return "";
  if (typeof ref === "string") return ref;
  if (typeof ref === "object") {
    const r = ref as { _id?: unknown; id?: unknown; value?: unknown };
    const v = r._id ?? r.id ?? r.value;
    if (v) return String(v);
  }
  return String(idOf(ref as Ref) ?? "");
};

// name from a populated ref (object)
const nameFromRef = (ref: unknown): string => {
  if (!ref || typeof ref !== "object") return "";
  const r = ref as Record<string, unknown>;

  for (const key of [
    "title",
    "name",
    "label",
    "sectionTitle",
    "sectionName",
    "heading",
    "titleName",
  ]) {
    const v = r[key];
    if (typeof v === "string" && v.trim()) return clean(v);
  }

  // fallback: first readable string value
  for (const [key, v] of Object.entries(r)) {
    if (key === "_id" || key === "id" || SKIP_KEY_RE.test(key)) continue;
    if (
      typeof v === "string" &&
      v.trim() &&
      !ID_RE.test(v) &&
      !/^(https?:|\/)/.test(v)
    ) {
      return clean(v);
    }
  }
  return "";
};

// name from dropdown options by id
const labelFrom = (list: SelectOption[] | undefined, id: string) =>
  id ? clean(list?.find((o) => String(o.value) === id)?.label ?? "") : "";

// position in the admin dropdown (used for ordering)
const rankIn = (list: SelectOption[] | undefined, id: string) => {
  const i = list?.findIndex((o) => String(o.value) === id) ?? -1;
  return i < 0 ? 999 : i;
};

// merge dropdown options of different APIs (deduped by value)
const mergeOptions = (...lists: (SelectOption[] | undefined)[]) => {
  const map = new Map<string, SelectOption>();
  lists.forEach((list) =>
    list?.forEach((o) => {
      const k = String(o.value);
      if (!map.has(k)) map.set(k, o);
    }),
  );
  return Array.from(map.values());
};

// is the schedule window (visibleFrom / visibleUntil) active right now?
const inScheduleWindow = (item: {
  isScheduled?: boolean;
  visibleFrom?: string | null;
  visibleUntil?: string | null;
}) => {
  if (!item.isScheduled) return true;
  const now = Date.now();
  if (item.visibleFrom && now < new Date(item.visibleFrom).getTime())
    return false;
  if (item.visibleUntil && now > new Date(item.visibleUntil).getTime())
    return false;
  return true;
};

// which events are shown on the public site
const isVisibleEvent = (e: IEvents) => {
  if (e.isActive === false) return false;
  if (e.status === "cancelled" || e.status === "completed") return false;
  return inScheduleWindow(e);
};

// why a watch video is hidden on the home page (null = visible)
const hiddenReason = (v: IWatchVideo): string | null => {
  if (v.isActive === false) return "isActive = false";
  if (v.status !== "published") return `status = ${v.status}`;
  if (v.isScheduled) {
    const now = Date.now();
    if (v.visibleFrom && now < new Date(v.visibleFrom).getTime())
      return "schedule: Visible From has not started yet";
    if (v.visibleUntil && now > new Date(v.visibleUntil).getTime())
      return "schedule: Visible Until has passed (expired)";
  }
  if (!refId(v.homeSection) && !refId(v.homeSectionTitle))
    return "Home Section / Section Title is not selected";
  return null;
};

const isVisibleVideo = (v: IWatchVideo) => hiddenReason(v) === null;

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

interface SliderGroup {
  key: string;
  sectionId: string;
  sectionName: string; // Home page section -> watermark
  title: string; // Home page section title -> heading
  sectionRank: number;
  titleRank: number;
  movies: IMovies[];
  events: IEvents[];
  videos: IWatchVideo[];
}

// bgType: "events" -> first events slider, "videos" -> first watch slider after it
type Slider = SliderGroup & { bgType?: BgType };

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

const Homepage = () => {
  const { data: movieOptions } = useGetMovieFormOptionsQuery();
  // section title names of watch videos / events also come from here
  const { data: videoOptions } = useGetWatchVideoFormOptionsQuery();

  const sectionOpts = useMemo(
    () =>
      mergeOptions(
        movieOptions?.homeSection,
        videoOptions?.homeSection as SelectOption[] | undefined,
      ),
    [movieOptions, videoOptions],
  );
  const titleOpts = useMemo(
    () =>
      mergeOptions(
        movieOptions?.homeSectionTitle,
        videoOptions?.homeSectionTitle as SelectOption[] | undefined,
      ),
    [movieOptions, videoOptions],
  );
  const { data: moviesData } = useGetMoviesQuery({ limit: 50 });
  const { data: eventsData } = useGetHomeEventsQuery();
  const { data: videosData, error: videosError } = useGetWatchVideosQuery({
    limit: 50,
    status: "published",
  });

  const movies = useMemo(() => moviesData?.data ?? [], [moviesData]);
  const events = useMemo(
    () => (eventsData ?? NO_EVENTS).filter(isVisibleEvent),
    [eventsData],
  );
  const videos = useMemo(
    () => (videosData?.data ?? NO_VIDEOS).filter(isVisibleVideo),
    [videosData],
  );

  // DEV ONLY: why watch videos are not shown -> check the browser console
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    if (videosError) {
      console.error("[home] watch-videos API error:", videosError);
      return;
    }
    if (!videosData) return;
    console.table(
      videosData.data.map((v) => ({
        title: v.title,
        videoType: v.videoType,
        status: v.status,
        isActive: v.isActive,
        isScheduled: v.isScheduled,
        visibleFrom: v.visibleFrom,
        visibleUntil: v.visibleUntil,
        homeSection: refId(v.homeSection) || "-",
        homeSectionTitle: refId(v.homeSectionTitle) || "-",
        hiddenReason: hiddenReason(v) ?? "VISIBLE",
      })),
    );
  }, [videosData, videosError]);

  // split movies + events + watch videos into sliders by section / title
  const sliders = useMemo<Slider[]>(() => {
    // id -> name (from populated refs)
    const names = new Map<string, string>();

    [...movies, ...events, ...videos].forEach((item) => {
      [item.homeSection, item.homeSectionTitle].forEach((ref) => {
        const id = refId(ref);
        const name = nameFromRef(ref);
        if (id && name && !names.has(id)) names.set(id, name);
      });
    });

    const nameOf = (
      list: SelectOption[] | undefined,
      ref: unknown,
      id: string,
    ) =>
      labelFrom(list, id) ||
      names.get(id) ||
      nameFromRef(ref) ||
      clean(labelOf(ref as Ref) || "");

    const groups = new Map<string, SliderGroup>();

    // slider key = title id (or section id when there is no title)
    const groupOf = (titleRef: unknown, sectionRef: unknown) => {
      const titleId = refId(titleRef);
      const sectionId = refId(sectionRef);
      const key = titleId || sectionId;
      if (!key) return null;

      let group = groups.get(key);
      if (!group) {
        group = {
          key,
          sectionId,
          sectionName: nameOf(sectionOpts, sectionRef, sectionId),
          title: nameOf(titleOpts, titleRef, titleId),
          sectionRank: rankIn(sectionOpts, sectionId),
          titleRank: rankIn(titleOpts, titleId),
          movies: [],
          events: [],
          videos: [],
        };
        groups.set(key, group);
      }
      return group;
    };

    movies.forEach((m) =>
      groupOf(m.homeSectionTitle, m.homeSection)?.movies.push(m),
    );
    events.forEach((e) =>
      groupOf(e.homeSectionTitle, e.homeSection)?.events.push(e),
    );
    videos.forEach((v) =>
      groupOf(v.homeSectionTitle, v.homeSection)?.videos.push(v),
    );

    const list = Array.from(groups.values())
      // no title -> section name, otherwise "Events"
      .map((g) => ({
        ...g,
        title: g.title || g.sectionName || "Events",
        sectionName: g.sectionName || g.title || "Events",
      }))
      // "Top 10 Picks" is shown only by <Top10Picks />
      .filter((g) => !isTop10Label(g.title))
      // admin dropdown order
      .sort(
        (a, b) => a.sectionRank - b.sectionRank || a.titleRank - b.titleRank,
      );

    // Background ONLY on:
    //  - the FIRST slider that has events                    -> "events"
    //  - the FIRST watch-video slider AFTER the events one   -> "videos"
    // (no events slider -> the first watch-video slider gets "videos")
    const firstEventIdx = list.findIndex((g) => g.events.length > 0);
    const firstVideoIdx = list.findIndex(
      (g, i) => i > firstEventIdx && g.videos.length > 0,
    );

    return list.map((g, i): Slider => {
      let bgType: BgType | undefined;
      if (i === firstEventIdx) bgType = "events";
      else if (i === firstVideoIdx) bgType = "videos";
      return { ...g, bgType };
    });
  }, [sectionOpts, titleOpts, movies, events, videos]);

  // DEV ONLY: which slider gets which background
  useEffect(() => {
    if (process.env.NODE_ENV === "production" || !sliders.length) return;
    console.table(
      sliders.map((g, i) => ({
        index: i,
        title: g.title,
        movies: g.movies.length,
        events: g.events.length,
        videos: g.videos.length,
        bgType: g.bgType ?? "(none)",
      })),
    );
  }, [sliders]);

  const renderSlider = (g: Slider) => {
    const onlyEvents =
      g.events.length > 0 && g.movies.length === 0 && g.videos.length === 0;
    const onlyVideos =
      g.videos.length > 0 && g.movies.length === 0 && g.events.length === 0;

    const subtitle = onlyEvents
      ? "Discover the latest events and experiences"
      : onlyVideos
        ? "Watch the latest movies and web series"
        : "Discover the latest movies and shows";

    // only events -> events page, only watch videos -> watch-movies, else movies page
    const base = onlyEvents
      ? "/events"
      : onlyVideos
        ? "/watch-movies"
        : "/movies-list";

    return (
      <HomeMoviesList
        key={g.key}
        title={g.title}
        sectionName={g.sectionName}
        subtitle={subtitle}
        movies={g.movies}
        events={g.events}
        videos={g.videos}
        bgType={g.bgType}
        viewAllHref={`${base}?section=${toSlug(g.title)}`}
      />
    );
  };

  // sliders + Top 10 Picks (3rd position) + EventsCategory (after the first event slider)
  const sectionNodes = useMemo(() => {
    const nodes: React.ReactNode[] = [];
    const firstEventIdx = sliders.findIndex((g) => g.events.length > 0);

    sliders.forEach((g, i) => {
      nodes.push(renderSlider(g));
      if (i === firstEventIdx) {
        nodes.push(<EventsCategory key="events-category" />);
      }
      if (i === TOP10_POSITION - 1) {
        nodes.push(<Top10Picks key="top10-picks" />);
      }
    });

    // fewer than 2 sliders -> Top 10 goes to the end
    if (sliders.length < TOP10_POSITION) {
      nodes.push(<Top10Picks key="top10-picks" />);
    }
    // no event slider -> EventsCategory goes to the end
    if (firstEventIdx < 0) {
      nodes.push(<EventsCategory key="events-category" />);
    }
    return nodes;
  }, [sliders]);

  return (
    // theme-color: no white background in any gap
    <div className="theme-color">
      <HomeBanner />

      {sectionNodes}

      <PopularLanguages />
      <PopularGeners />

      {/* bottom info */}
      <Faq />
    </div>
  );
};

export default Homepage;
