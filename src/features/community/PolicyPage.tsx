import { Icon } from '../../components/Icon';
import { MobileBackButton } from '../../components/MobileBackButton';
import { MobilePageTitle } from '../../components/MobilePageTitle';
import { childSafetyEmail, policyLinks, supportEmail } from './policies';
import { useAuth } from './auth-context';

export function PolicyPage({ path }: { path: string }) {
  const { user } = useAuth();
  const policy = policyLinks.find((link) => link.path === path);
  if (!policy) return null;
  function back() {
    if (
      document.referrer.startsWith(`${window.location.origin}/`) &&
      window.history.length > 1
    )
      window.history.back();
    else window.location.assign('/');
  }

  return (
    <div className="app-shell is-trip-page" data-policy={path}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div className="site-header-frame">
        <header className="site-header">
          <a className="wordmark" href="/" aria-label="Earth home">
            earth<span>.</span>
          </a>
          <div className="mobile-back-slot policy-mobile-heading">
            <MobileBackButton onClick={back} />
            <MobilePageTitle title={policy.title} />
          </div>
        </header>
      </div>
      <main id="main-content" tabIndex={-1}>
        <section className="trip-detail policy-page">
          <div className="trip-breadcrumb page-back-navigation">
            <button className="text-button" type="button" onClick={back}>
              <Icon name="back" />
              Back
            </button>
            <span>/</span>
            <span>{policy.title}</span>
          </div>
          <h1 className="policy-desktop-title">{policy.title}</h1>
          {path === '/about' && (
            <>
              <p>
                Earth helps travelers discover places, share travel plans, and
                find people to explore with.
              </p>
              <p>
                Browse trips and Quickies, publish a plan, or message another
                traveler to start planning together.
              </p>
            </>
          )}
          {path === '/privacy' && (
            <>
              <p>
                Earth operates a travel and social planning community. You can
                browse public plans without an account.
              </p>
              <h2>What Earth collects and why</h2>
              <p>
                Earth uses your sign-in contact, display name, age, and account
                preferences to operate and protect your account. Your email and
                phone number stay off your public profile. Your profile, plans,
                photos, and reviews may be public. Messages and requests are
                shared with the relevant participants. Earth processes and
                stores new messages on its server, where the message contents
                are readable by the service. If you report content, authorized
                Earth moderators use your report and any evidence you share to
                review and respond. Earth shares the outcome and any moderator
                remarks with the people involved. Reporter details stay within
                the moderation process.
              </p>
              <p>
                You can choose a city manually or ask Earth to look up a city
                from approximate device location. If you turn on Magnet, Earth
                uses recent device location while the app is open to find
                opted-in people nearby for travel or social plans. Other
                travelers can see a nearby introduction. Earth does not send
                them your coordinates.
              </p>
              <p>
                Optional photo verification compares a selfie with your profile
                photo on Earth’s server, then discards the selfie. If you choose
                manual review, authorized reviewers can see the selfie and Earth
                deletes the file after a decision or after 30 days without a
                decision. The verification outcome may be used for profile
                features.
              </p>
              <p>
                Earth uses cookies for sessions and visit counts, and processes
                network information to protect the service and limit abuse.
                Browser storage remembers preferences and can hold messaging
                keys.
              </p>
              <h2>Service providers and retention</h2>
              <p>
                Earth stores uploaded photos in its own application database and
                reviews them on its server. Rejected or taken-down uploads are
                deleted from the live database and detached from any Earth
                profile or plan that used them. Unattached uploads kept for 30
                days are purged unless needed for an open report.
              </p>
              <p>
                Hosting providers operate the service, and email and SMS
                providers deliver account codes. Google handles sign-in if you
                choose Google. Razorpay handles optional web purchases when
                offered. Earth limits provider access to the data needed for
                those services and requires appropriate data protection from
                providers.
              </p>
              <p>
                Earth keeps account and public content data while needed to
                operate your account. Magnet uses recent location and expires
                stale points. When you delete your account, Earth removes your
                account and authored content from the live service. Limited
                records may be retained for safety, fraud prevention, or
                required accounting. Unresolved reports may be kept until review
                is complete. Earth removes submitted evidence from the ordinary
                report queue when the case closes. Decision records and Team
                Earth report notices are retained for 180 days. Earth may keep a
                limited record to honor blocks or prevent a new nearby
                introduction between reported accounts. Backups expire under the
                service’s backup schedule. A legal preservation obligation may
                require restricted retention outside the ordinary moderation
                queue.
              </p>
              <h2>Your choices</h2>
              <p>
                Use Settings to manage profile visibility, turn off Magnet,
                clear saved location, or delete your account. Revoke camera and
                location permissions in your browser or device settings.
              </p>
              <p>
                <a href="/delete-account">Delete your account</a> or{' '}
                <a
                  href={`mailto:${supportEmail}?subject=Earth%20privacy%20request`}
                >
                  contact Earth about your data
                </a>
                .
              </p>
            </>
          )}
          {path === '/community-rules' && (
            <>
              <p>
                Earth is intended for people who are at least 18 years old. Use
                Earth to plan trips, local activities, and social outings. Share
                accurate profile and plan information and post only content you
                have permission to share.
              </p>
              <p>
                Magnet introduces nearby people who opt in for travel or social
                plans. Respect the purpose of a plan, its boundaries, and each
                person’s choice to decline or stop contact. Unwanted romantic or
                sexual advances, sexual solicitation, and repeated contact after
                a refusal are prohibited.
              </p>
              <p>
                Earth prohibits threats, harassment, hate, discrimination,
                stalking, impersonation, scams, spam, sexual exploitation,
                nonconsensual intimate content, and sharing anyone’s private
                information without permission. Earth also prohibits all child
                sexual abuse and exploitation.
              </p>
              <p>
                Report unsafe content or conduct in Earth, block users if
                needed, or{' '}
                <a
                  href={`mailto:${supportEmail}?subject=Earth%20safety%20report`}
                >
                  contact Earth’s moderation team
                </a>
                . Earth may remove content or suspend accounts for violations.
              </p>
              <p>
                Confirm plans and costs with the host. For first meetings,
                choose a public place and tell someone you trust where you’re
                going.
              </p>
              <p>
                <a href="/child-safety">Child safety standards</a>
              </p>
            </>
          )}
          {path === '/child-safety' && (
            <>
              <p>
                Earth prohibits child sexual abuse and exploitation, including
                grooming, solicitation, sextortion, trafficking, and creating,
                requesting, or sharing child sexual abuse material.
              </p>
              <p>
                Use Report on content, a profile, or a conversation and select
                Child safety concern. You can also{' '}
                <a
                  href={`mailto:${childSafetyEmail}?subject=Earth%20child%20safety%20report`}
                >
                  contact Earth’s child safety team
                </a>
                . Describe the concern without downloading or forwarding
                suspected abuse material.
              </p>
              <p>
                Earth moderators prioritize child safety reports and restrict
                access to evidence. Earth removes confirmed prohibited material
                from the service, takes action against accounts, and reports
                confirmed material to the appropriate authority as required.
              </p>
            </>
          )}
          {path === '/delete-account' && (
            <>
              <p>
                Delete your Earth account from the website or from Settings in
                Earth. Deletion permanently removes your sign-in details,
                profile, photos, posts, reviews, and messages. Anonymous plan
                history and limited records needed for safety or accounting may
                remain. An unresolved safety report can be retained until review
                is complete. Ordinary report decision records expire after 180
                days. Copies in backups are removed through backup rotation.
              </p>
              <a className="trip-primary" href="/#/settings">
                {user
                  ? 'Open Settings to delete account'
                  : 'Sign in on the website to delete account'}
              </a>
              <p>
                In Settings, under Manage account, choose Delete account and
                confirm. If you cannot sign in,{' '}
                <a
                  href={`mailto:${supportEmail}?subject=Earth%20account%20deletion%20request`}
                >
                  request help deleting your account
                </a>
                . Earth will verify that you own it. Never send your password or
                sign-in code.
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
