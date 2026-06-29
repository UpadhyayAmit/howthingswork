"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const AuthScaleVisualizer = dynamic(() => import("./AuthScaleVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `// Stateless JWT: verify locally on every server, no store lookup.
const token = jwt.sign(
  { sub: user.id, role: user.role },
  PRIVATE_KEY,
  { algorithm: "RS256", expiresIn: "15m" }   // short-lived!
);

// Any app server validates with the PUBLIC key — zero shared state:
const claims = jwt.verify(bearer, PUBLIC_KEY, { algorithms: ["RS256"] });

// The catch: you can't un-sign a token. Solve revocation with
// SHORT access tokens + a refresh token you CAN revoke server-side:
app.post("/refresh", async (req, res) => {
  const rt = req.cookies.refresh;
  if (await isRevoked(rt)) return res.sendStatus(401); // checked store
  res.json({ access: signAccess(rt.user), expiresIn: "15m" });
});`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "Authentication vs Authorization",
    body: "Authentication answers 'who are you?' (login). Authorization answers 'what may you do?' (roles/permissions). After login the server issues a credential the client presents on every later request so it doesn't re-authenticate each time.",
  },
  {
    title: "Server Sessions (Stateful)",
    body: "The server stores session state and hands the client an opaque session-id cookie. On each request it looks up that id in a store to find the user. Simple and instantly revocable (delete the row) — but with many app servers the session store must be shared (Redis), adding a dependency and a lookup hop.",
  },
  {
    title: "JWT / Tokens (Stateless)",
    body: "The server signs a token containing the user's claims. Any server can verify the signature locally and trust the claims — no shared store, no lookup. This scales out beautifully. The trade-off: a signed token can't be un-signed, so revocation before expiry is hard.",
  },
  {
    title: "OAuth2 / OIDC & the Hybrid",
    body: "Real systems delegate login to an identity provider via OAuth2/OpenID Connect (SSO), which returns tokens. To balance scale and revocation, they use short-lived access tokens (JWT, ~15min) plus a long-lived refresh token that IS checked against a store — so you get stateless validation on the hot path and revocation where it counts.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Session (Stateful)", definition: "Auth state lives on the server, keyed by an opaque cookie. Instantly revocable; needs a shared store to scale out.", icon: "🍪" },
  { term: "JWT (Stateless)", definition: "A signed token carrying the user's claims. Verified locally with no store lookup — ideal for horizontal scale.", icon: "🎫" },
  { term: "Access vs Refresh Token", definition: "A short-lived access token (used per request) plus a long-lived refresh token (exchanged for new access tokens, revocable).", icon: "🔄" },
  { term: "OAuth2 / OIDC", definition: "Delegated auth: an identity provider authenticates the user and issues tokens, enabling SSO across apps.", icon: "🔐" },
  { term: "Revocation", definition: "Invalidating a credential before expiry. Trivial for sessions, hard for pure JWTs — hence short TTLs + refresh.", icon: "🚫" },
  { term: "Sticky Sessions", definition: "Pinning a user to one server so in-memory session data survives — a crutch that a shared store or JWT removes.", icon: "📌" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Logout Doesn't Log Out",
    scenario: "A security team reports that after a user clicks 'log out' (or an admin disables an account), the old JWT keeps working for up to an hour until it expires.",
    problem: "Pure JWTs are stateless and self-validating — the server never checks a store, so there's nothing to flip to invalidate an outstanding token. Long token lifetimes made the window dangerous.",
    solution: "Shorten access-token TTL to ~15 minutes and move long-term sessions to a revocable refresh token checked against a store. On logout/disable, revoke the refresh token (and optionally maintain a small deny-list of access-token jti values). The next refresh fails, closing the window.",
    takeaway: "Stateless tokens trade revocability for scale. Short access tokens + a revocable refresh token restore control without putting a store lookup on every request.",
  },
  {
    title: "Sessions Break When You Scale Out",
    scenario: "An app that ran fine on one server starts logging users out randomly after the team scales to four instances behind a load balancer.",
    problem: "Sessions were stored in each server's local memory. The load balancer sent a user's next request to a different instance that had never seen their session, so it looked like they weren't logged in.",
    solution: "Move session storage to a shared external store (Redis) that every instance reads, so any server can validate any session. (Sticky sessions are a weaker fallback.) Alternatively switch to stateless JWTs to remove the shared dependency entirely.",
    takeaway: "In-memory sessions are invisible-state that breaks horizontal scaling. Either externalize session state to a shared store or go stateless with tokens — never assume requests return to the same instance.",
  },
];

export default function AuthAtScalePage() {
  return (
    <MotionFade>
      <Section
        title="Authentication at Scale"
        subtitle="How identity survives horizontal scaling — stateful server sessions vs stateless JWTs, OAuth2/OIDC single sign-on, and the access-token + refresh-token hybrid that balances scale with revocation."
      >
        <AuthScaleVisualizer />
        <ConceptExplainer
          overview="Once a system runs on many servers, where you keep auth state becomes an architectural decision. Server sessions keep state centrally (simple, revocable, but needs a shared store). JWTs make each token self-validating (scales effortlessly, but hard to revoke). Production systems usually combine short-lived JWTs with revocable refresh tokens behind OAuth2/OIDC."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "Stateless JWT + revocable refresh", code: CODE_EXAMPLE }}
          whyItMatters="Auth touches every request and every security incident. The session-vs-token trade-off (statefulness, revocation, scale) is a classic interview question, and getting it wrong causes real bugs — random logouts when scaling, or tokens that outlive a logout. Understanding OAuth2/OIDC and the refresh-token pattern is essential for any multi-server system."
          pitfalls={[
            "Storing sessions in local server memory — breaks the moment you run more than one instance.",
            "Long-lived JWTs with no revocation path — a leaked or post-logout token stays valid for its full lifetime.",
            "Putting sensitive or large data inside a JWT — it's only signed, not encrypted, and it's sent on every request.",
            "Skipping signature/issuer/audience/expiry validation — accepting unverified tokens is a critical vulnerability.",
            "Rolling your own crypto/auth instead of a vetted library or identity provider (OIDC).",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
