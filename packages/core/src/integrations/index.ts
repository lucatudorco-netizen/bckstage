/** Picks the real or demo implementation of each integration; real ones need a key and a LIVE_INTEGRATIONS entry. */
import { isLive } from "../config";
import { ApifyListenersSource, ApifySocialSource } from "./apify";
import { DemoCoverGenerator, DemoListenersSource, DemoPostingProvider, DemoSocialSource, DemoTrendSource, findDemo } from "./demo";
import { FalGenerator } from "./fal";
import { HiggsfieldGenerator } from "./higgsfield";
import { ScrapeCreatorsSource } from "./scrapecreators";
import type {
  ArtistRef,
  CoverGenerator,
  ListenersSource,
  PostingProvider,
  PublishRequest,
  PushSender,
  SocialSource,
  TrendSource,
} from "./types";
import { DisabledPushSender, vapidConfigured, WebPushSender } from "./webpush";
import { YouTubeSource } from "./youtube";
import { ZernioProvider } from "./zernio";

const demo = {
  social: new DemoSocialSource(),
  posting: new DemoPostingProvider(),
  trends: new DemoTrendSource(),
  listeners: new DemoListenersSource(),
  cover: new DemoCoverGenerator(),
};
let scrapeCreators: ScrapeCreatorsSource | null = null;
let youtube: YouTubeSource | null = null;
let apifySocial: ApifySocialSource | null = null;
let zernio: ZernioProvider | null = null;
let push: PushSender | null = null;

const isDemoArtist = (a: ArtistRef) => !!a.demoKey;
const isDemoId = (id: string | null | undefined) => !!id && id.startsWith("demo");
const isFixtureProfile = (id: string | null | undefined) => !!id && id.startsWith("demo-profile-") && !!findDemo(id.slice("demo-profile-".length));

function demoAware(live: SocialSource): SocialSource {
  return {
    name: live.name,
    platforms: live.platforms,
    fetchPosts: (a, p, o) => (isDemoArtist(a) ? demo.social.fetchPosts(a, p, o) : live.fetchPosts(a, p, o)),
    fetchMetrics: (a, p) => (isDemoArtist(a) ? demo.social.fetchMetrics(a, p) : live.fetchMetrics(a, p)),
  };
}

class RoutedPostingProvider implements PostingProvider {
  readonly name = "zernio" as const;
  constructor(private live: ZernioProvider) {}
  ensureProfile(a: { artistId: string; name: string; providerProfileId: string | null }) {
    return isFixtureProfile(a.providerProfileId) ? demo.posting.ensureProfile(a) : this.live.ensureProfile(a);
  }
  connectUrl(profileId: string, platform: Parameters<PostingProvider["connectUrl"]>[1], redirectUrl: string) {
    return isDemoId(profileId) ? demo.posting.connectUrl(profileId, platform, redirectUrl) : this.live.connectUrl(profileId, platform, redirectUrl);
  }
  listAccounts(profileId: string) {
    return isDemoId(profileId) ? demo.posting.listAccounts(profileId) : this.live.listAccounts(profileId);
  }
  publish(req: PublishRequest) {
    return req.platforms.some((p) => isDemoId(p.accountId)) ? demo.posting.publish(req) : this.live.publish(req);
  }
  getPublishState(providerPostId: string) {
    return providerPostId.startsWith("demo:") ? demo.posting.getPublishState(providerPostId) : this.live.getPublishState(providerPostId);
  }
  postStats(a: ArtistRef) {
    return isDemoArtist(a) || isDemoId(a.providerProfileId) ? demo.posting.postStats(a) : this.live.postStats(a);
  }
  accountStats(a: ArtistRef) {
    return isDemoArtist(a) || isDemoId(a.providerProfileId) ? demo.posting.accountStats(a) : this.live.accountStats(a);
  }
  verifyWebhook(rawBody: string, signature: string | null) {
    return this.live.verifyWebhook(rawBody, signature);
  }
}

export const getPostingProvider = (): PostingProvider => {
  if (!isLive("zernio")) return demo.posting;
  zernio ??= new ZernioProvider();
  return new RoutedPostingProvider(zernio);
};

export const getSocialSources = (opts: { daily?: boolean } = {}): SocialSource[] => {
  const out: SocialSource[] = [];
  if (opts.daily && isLive("apify")) out.push(demoAware((apifySocial ??= new ApifySocialSource())));
  if (isLive("scrapecreators")) out.push(demoAware((scrapeCreators ??= new ScrapeCreatorsSource())));
  if (isLive("youtube")) out.push(demoAware((youtube ??= new YouTubeSource())));
  out.push(demo.social);
  return out;
};

export const getTrendSource = (): TrendSource => (isLive("scrapecreators") ? (scrapeCreators ??= new ScrapeCreatorsSource()) : demo.trends);

export const getListenersSource = (opts: { daily?: boolean } = {}): ListenersSource => {
  if (!isLive("apify")) return demo.listeners;
  const live = new ApifyListenersSource({ timeoutS: opts.daily ? undefined : 45 });
  return {
    monthlyListeners: (a) => (isDemoArtist(a) ? demo.listeners.monthlyListeners(a) : live.monthlyListeners(a)),
    topTracks: (a) => (isDemoArtist(a) ? Promise.resolve([]) : live.topTracks(a)),
  };
};

export const getCoverGenerators = (): CoverGenerator[] => {
  const out: CoverGenerator[] = [];
  if (isLive("higgsfield")) out.push(new HiggsfieldGenerator());
  if (isLive("fal")) out.push(new FalGenerator());
  out.push(demo.cover);
  return out;
};

export const getPushSender = (): PushSender => (push ??= vapidConfigured() ? new WebPushSender() : new DisabledPushSender());

export { IntegrationError } from "./http";
export type * from "./types";
