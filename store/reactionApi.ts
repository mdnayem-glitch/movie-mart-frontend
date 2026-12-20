import { watchlistApi } from "./watchListApi";

export type Reaction = "like" | "dislike" | null;

export interface ReactionSummary {
  likes: number;
  dislikes: number;
  myReaction: Reaction;
}

// Bina login ke har browser ki apni ID (refresh ke baad bhi same)
let cachedVisitorId = "";

export const getVisitorId = () => {
  if (!cachedVisitorId) {
    cachedVisitorId =
      localStorage.getItem("mm_visitor") ??
      `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem("mm_visitor", cachedVisitorId);
  }
  return cachedVisitorId;
};

// watchlistApi mein inject kiya hai, store.ts mein naya kuch add nahi karna
export const reactionApi = watchlistApi
  .enhanceEndpoints({ addTagTypes: ["Reaction"] })
  .injectEndpoints({
    endpoints: (builder) => ({
      getReaction: builder.query<
        ReactionSummary,
        { id: string; visitorId: string }
      >({
        query: ({ id, visitorId }) => `/reactions/${id}?visitorId=${visitorId}`,
        transformResponse: (res: { data: ReactionSummary }) => res.data,
        providesTags: ["Reaction"],
      }),

      setReaction: builder.mutation<
        unknown,
        { id: string; visitorId: string; type: Reaction }
      >({
        query: ({ id, ...body }) => ({
          url: `/reactions/${id}`,
          method: "PUT",
          body,
        }),
        invalidatesTags: ["Reaction"],
      }),
    }),
  });

export const { useGetReactionQuery, useSetReactionMutation } = reactionApi;
