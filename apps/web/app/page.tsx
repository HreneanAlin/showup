import { ButtonLink } from '../components/button';
import { CategoryArtwork } from '../components/category-artwork';
import { MemberPage } from '../components/page';
import { EVENT_CATEGORIES } from '../lib/event-categories';
import {
  getMemberOrUnknown,
  getSupportedCommunities,
} from '../lib/member-session';

/** The rest of the page is still useful when the communities can't be loaded. */
async function loadCommunities() {
  try {
    return await getSupportedCommunities();
  } catch (error) {
    console.error('Could not load the supported communities.', error);
    return null;
  }
}

export default async function Home() {
  const member = await getMemberOrUnknown();
  const communities = await loadCommunities();

  return (
    <MemberPage>
      <section className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6 px-gutter pt-8 pb-11">
        {member && member !== 'unknown' ? (
          <>
            <h1 className="min-w-0 flex-[1_1_35rem] text-poster headline">
              Hi, {member.displayName}
            </h1>
            <div className="flex-[0_1_20rem]">
              <p className="mb-5 text-lg">
                Your home community is{' '}
                <strong>{member.homeCommunity.name}</strong>. Events are coming
                soon.
              </p>
              <ButtonLink href="/profile">Your profile</ButtonLink>
            </div>
          </>
        ) : (
          <>
            <h1 className="min-w-0 flex-[1_1_35rem] text-display headline">
              Meet people at local events
            </h1>
            <div className="flex-[0_1_20rem]">
              {member === 'unknown' ? (
                <p className="text-lg">
                  We can’t check whether you’re signed in right now. Try again
                  in a moment.
                </p>
              ) : (
                <>
                  <p className="mb-5 text-lg">
                    Join your local community to host and attend events near
                    you.
                  </p>
                  <ButtonLink href="/join">Join showup</ButtonLink>
                </>
              )}
            </div>
          </>
        )}
      </section>

      <section
        aria-label="Event categories"
        className="grid grid-cols-[repeat(auto-fit,minmax(max(24%,10rem),1fr))]"
      >
        {EVENT_CATEGORIES.map(({ slug, name, background }) => (
          <div key={slug} className={background}>
            <CategoryArtwork category={slug} />
            <h2 className="px-4 pt-3 pb-5 text-2xl leading-tight font-extrabold font-stretch-condensed">
              {name}
            </h2>
          </div>
        ))}
        <div className="flex flex-col justify-between gap-6 bg-ink px-4 py-5 text-white">
          <h2 className="text-5xl leading-none headline">
            Got an idea?
            <br />
            Host it.
          </h2>
          <p>
            Pick a place, a time and a category. Every event is free to join.
          </p>
        </div>
      </section>

      <section className="px-gutter pt-16 pb-18">
        <h2 className="mb-4 text-xl font-bold">Open communities</h2>
        {communities === null ? (
          <p>We can’t show the communities right now. Try again in a moment.</p>
        ) : communities.length === 0 ? (
          <p>No local communities are open yet. Check back soon.</p>
        ) : (
          <ul className="text-poster headline">
            {communities.map((community) => (
              <li key={community.id}>{community.name}</li>
            ))}
          </ul>
        )}
        <p className="mt-6 max-w-[52ch]">
          Events are visible only to verified members of the same community.
        </p>
      </section>
    </MemberPage>
  );
}
