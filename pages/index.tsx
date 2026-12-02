import { InferGetStaticPropsType } from "next";
import dynamic from "next/dynamic";
import Head from "next/head";
import PageMeta from "../components/seo/page";
import { useDirectusUser } from "../hooks/useDirectusUser";
import { getHomePage } from "../lib/contentful/pages/home";
import AppHome from "../views/home/app/appHome";
import AppShell from "../views/home/app/appShell";

const ArchivePlayer = dynamic(() => import("../components/archivePlayer"), {
  ssr: false,
});

export async function getStaticProps() {
  return {
    props: await getHomePage(),
  };
}

/**
 * PROTOTYPE: homepage restyled after the mobile app's Live screen
 * (themed full-bleed colour, inverted label blocks, ruled schedule rows,
 * pill tab bar). It opts out of the global layout (nav / live bar / footer)
 * via `noLayout`, so it mounts its own live audio + archive player.
 * The previous homepage sections still live in views/home/*.
 */
export default function HomePage({
  featuredShows,
  featuredArticles,
  latestArticles,
}: InferGetStaticPropsType<typeof getStaticProps>) {
  const { loading, hasSupporterAccess } = useDirectusUser();

  return (
    <>
      <Head>
        <meta
          name="google-site-verification"
          content="g7Ag5vgmFrmumUxVok2GYLriMQ1x0Ba-qbC26445h0I"
        />
      </Head>
      <PageMeta title="Refuge Worldwide" path="/" />

      <AppShell>
        <main>
          <AppHome
            featuredShows={featuredShows}
            featuredArticles={featuredArticles}
            latestArticles={latestArticles}
            showSupporter={!loading && !hasSupporterAccess}
          />
        </main>
      </AppShell>

      <ArchivePlayer />
    </>
  );
}

HomePage.noLayout = true;
