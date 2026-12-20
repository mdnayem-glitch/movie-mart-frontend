import type { Metadata } from "next";
import { Nunito_Sans } from "next/font/google";
import "@app/styles/globals.css";
import Navbar from "@app/components/Navbar";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import MobileMenu from "@app/components/MobileMenu";
import Footer from "./components/Footer";
import { Suspense } from "react";
import { ReduxProviders } from "@/providers/ReduxProviders";
import Providers from "@/providers/Providers";
import Preloader from "./components/Preloader";

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.moviemart.com"),

  title: {
    default: "Movie Mart – Discover Movies, Latest Films & Popular Movies",
    template: "%s | Movie Mart",
  },

  description:
    "Discover movies with Movie Mart. Explore the latest movies, trending films, popular movies, top-rated films, movie details, ratings, genres, and exciting cinema recommendations.",

  applicationName: "Movie Mart",

  keywords: [
    "Movie Mart",
    "movies",
    "latest movies",
    "new movies",
    "trending movies",
    "popular movies",
    "top rated movies",
    "best movies",
    "movie database",
    "movie reviews",
    "movie ratings",
    "Hollywood movies",
    "Bollywood movies",
    "upcoming movies",
    "movie recommendations",
    "action movies",
    "comedy movies",
    "romantic movies",
    "thriller movies",
    "drama movies",
    "sci-fi movies",
    "movie details",
    "film collection",
    "discover movies",
  ],

  authors: [
    {
      name: "Movie Mart",
      url: "https://www.moviemart.com",
    },
  ],

  creator: "Movie Mart",
  publisher: "Movie Mart",

  category: "Entertainment",

  alternates: {
    canonical: "/",
  },

  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.moviemart.com",
    siteName: "Movie Mart",
    title: "Movie Mart – Discover Movies, Latest Films & Popular Movies",
    description:
      "Explore trending movies, latest releases, popular films, top-rated movies, ratings, genres, and discover your next favourite movie with Movie Mart.",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Movie Mart – Discover Movies",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Movie Mart – Discover Movies & Latest Films",
    description:
      "Discover trending movies, latest releases, popular films, top-rated movies, and your next favourite movie.",
    images: ["/og-image.jpg"],
    creator: "@moviemart",
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },

  manifest: "/site.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${nunitoSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Suspense fallback={null}>
          <ReduxProviders>
            <Providers>
              <Preloader />
              <Navbar />
              <MobileMenu />
              {children}
              <Footer />
            </Providers>
          </ReduxProviders>
        </Suspense>
      </body>
    </html>
  );
}
