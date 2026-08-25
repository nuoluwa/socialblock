/**
 * Cut-down stand-ins for the real pages: enough markup to exercise every rule
 * in the blocker configs. Keyed by `host + pathname [+ search]`.
 */
const page = (body) => `<!doctype html><html><head><title>fixture</title></head><body>${body}</body></html>`;

export const fixtures = {
  'm.youtube.com/': page('<ytm-rich-grid-renderer id="home-grid">home feed</ytm-rich-grid-renderer>'),

  'm.youtube.com/feed/subscriptions': page(`
    <ytm-searchbox id="search">search</ytm-searchbox>
    <ytm-reel-shelf-renderer id="shorts-shelf">Shorts</ytm-reel-shelf-renderer>
    <ytm-item-section-renderer id="subs">
      <h2>Latest</h2>
      <ytm-video-with-context-renderer id="sub-video">a video from a channel you subscribe to</ytm-video-with-context-renderer>
    </ytm-item-section-renderer>
    <ytm-item-section-renderer id="recommended-shelf"><h2>Recommended</h2><span>stuff</span></ytm-item-section-renderer>
    <ytm-pivot-bar-renderer>
      <ytm-pivot-bar-item-renderer id="pivot-home">Home</ytm-pivot-bar-item-renderer>
      <ytm-pivot-bar-item-renderer id="pivot-shorts">Shorts</ytm-pivot-bar-item-renderer>
      <ytm-pivot-bar-item-renderer id="pivot-subs">Subscriptions</ytm-pivot-bar-item-renderer>
    </ytm-pivot-bar-renderer>`),

  'm.youtube.com/watch': page(`
    <div id="player">
      <div class="ytp-endscreen-content" id="endscreen">end cards</div>
      <div class="ytp-ce-element" id="card">card</div>
    </div>
    <ytm-single-column-watch-next-results-renderer>
      <ytm-item-section-renderer id="watch-comments">
        <ytm-comments-entry-point-header-renderer>Comments</ytm-comments-entry-point-header-renderer>
      </ytm-item-section-renderer>
      <ytm-item-section-renderer id="watch-related">
        <ytm-video-with-context-renderer>up next</ytm-video-with-context-renderer>
      </ytm-item-section-renderer>
    </ytm-single-column-watch-next-results-renderer>
    <ytm-watch-next-secondary-results-renderer id="secondary">related</ytm-watch-next-secondary-results-renderer>`),

  'www.instagram.com/': page('<main>home</main>'),

  'www.instagram.com/?variant=following': page(`
    <nav role="navigation">
      <a id="nav-home" href="/">Home</a>
      <a id="nav-search" href="/explore/search/" aria-label="Search">Search</a>
      <a id="nav-explore" href="/explore/" aria-label="Explore">Explore</a>
      <a id="nav-reels" href="/reels/" aria-label="Reels">Reels</a>
      <a id="nav-dm" href="/direct/inbox/">Messages</a>
    </nav>
    <main role="main">
      <article id="real-post"><span>someone_you_follow</span><div>a real post</div></article>
      <article id="suggested-post"><span>Suggested for you</span><div>an algorithmic post</div></article>
      <div id="rail-wrapper"><div id="rail"><h3>Suggested for you</h3><div id="rail-items">accounts</div></div></div>
    </main>`),

  'x.com/home': page(`
    <div data-testid="primaryColumn">
      <div role="tablist">
        <div role="tab" id="tab-foryou" aria-selected="true">For you</div>
        <div role="tab" id="tab-following" aria-selected="false">Following</div>
      </div>
      <div data-testid="cellInnerDiv" id="real-tweet"><article><span>a real tweet</span></article></div>
      <div data-testid="cellInnerDiv" id="promoted-tweet">
        <article><div data-testid="placementTracking"><span>Ad</span></div><span>buy things</span></article>
      </div>
      <div data-testid="cellInnerDiv" id="who-to-follow">
        <h2 role="heading"><span>Who to follow</span></h2>
        <div data-testid="UserCell">an account</div>
      </div>
    </div>
    <div data-testid="sidebarColumn" id="sidebar">
      <section><h2 role="heading"><span>Trends for you</span></h2></section>
    </div>`),
};
