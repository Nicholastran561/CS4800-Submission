import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About — BroncoBoard",
  description: "What BroncoBoard is, how it works, and answers to common questions.",
};

const faqGroups: { title: string; items: { q: string; a?: string; bullets?: string[] }[] }[] = [
  {
    title: "General",
    items: [
      {
        q: "Is this official? Is BroncoBoard affiliated with Cal Poly Pomona?",
        a: "No. BroncoBoard is a student-built side project and is not affiliated with, endorsed by, or operated by Cal Poly Pomona. It's just a tool made by a CPP student to help other CPP students find communities.",
      },
      {
        q: "How do I sign in?",
        a: "Sign-in uses your Google account (Gmail). There's no separate password — just click \"Sign in with Google\" and you're in.",
      },
      {
        q: "Do I need a CPP email to use BroncoBoard?",
        a: "You need a Google account to sign in and browse. To actually join a server, you also need to verify a @cpp.edu email address — a one-time code is sent to your CPP inbox to confirm you're a current student. Browsing and submitting servers does not require CPP verification.",
      },
    ],
  },
  {
    title: "For Server Owners",
    items: [
      {
        q: "How do servers get listed?",
        a: "Anyone with a Google account can submit a server using a Discord invite link. Submissions are reviewed manually before going public — no server appears in the directory without approval. This keeps the listing relevant and spam-free.",
      },
      {
        q: "What data do you collect about my server?",
        a: "Only publicly available information from Discord's API: the server name, icon, description, and approximate member count. No member lists, message content, or private information is ever accessed.",
      },
      {
        q: "Can I edit a server I submitted?",
        a: "Yes — from your profile page, click the edit icon next to any of your servers. You can update the description, tags, category, and invite link. Changing the invite link sends the listing back through admin review before going live again.",
      },
      {
        q: "Can I remove a server I submitted?",
        a: "Yes — you can delete any server you submitted (pending, rejected, or approved) directly from your profile page. No need to contact anyone.",
      },
      {
        q: "Can I hand off ownership of my listing to someone else?",
        a: "Yes. From the edit page for your server, there's a Transfer Ownership section at the bottom. Enter the new owner's BroncoBoard email and confirm. They get full edit and delete access immediately. Only an admin can reverse a transfer, so double-check before confirming.",
      },
      {
        q: "Can I get a server removed that I didn't submit?",
        a: "Yes. If you're the Discord server owner and want your server removed, email us at the address below and we'll take it down promptly.",
      },
    ],
  },
  {
    title: "Security & Trust",
    items: [
      {
        q: "How does BroncoBoard prevent bots and scammers from joining servers?",
        a: "Several layers work together:",
        bullets: [
          "Google account required — sign-in is tied to a real Google identity, no anonymous access.",
          "CPP email verification — joining any server requires a verified @cpp.edu address. A one-time code is sent to your CPP inbox to confirm you're a current student.",
          "One CPP email per account — each @cpp.edu address can only be linked to one BroncoBoard account, so ban bypassing via duplicate accounts isn't possible.",
          "Invite links are only accessible to verified CPP students — the link is never exposed to unauthenticated visitors or unverified accounts. Only users who have confirmed a @cpp.edu email address and joined the server can see it.",
        ],
      },
      {
        q: "Will listing my server bring in spam or trolls?",
        a: "BroncoBoard requires a verified CPP email to join — so only verified Cal Poly Pomona students can use the platform to access your server. That said, once a verified student receives the invite link, they could technically share it outside the platform. For the strongest protection, use a limited-use or regularly-rotated invite link when submitting, and keep Discord's own moderation settings (verification level, member screening, etc.) as your additional line of defense.",
      },
    ],
  },
  {
    title: "Privacy & Reporting",
    items: [
      {
        q: "What data do you collect about users?",
        a: "Sign-in is via Google OAuth. We store your Google account's display name, email, and profile photo. We also record which servers you join or leave on the platform. You can edit your profile and control what's publicly visible from your profile page.",
      },
      {
        q: "How do I report a problem with a listing?",
        a: "Every server page has a report button, visible when you're signed in. You can flag things like broken invite links, inactive servers, incorrect info, or inappropriate content. You can submit one report per server, and it goes directly to the admin queue.",
      },
    ],
  },
];

export default function AboutPage() {
  return (
    <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-10">
      {/* Header */}
      <div className="mb-10">
        <h1
          className="text-4xl font-bold tracking-tight mb-3"
          style={{ fontFamily: "var(--font-display)" }}
        >
          About BroncoBoard
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed">
          A directory of Discord servers for Cal Poly Pomona students — built by a CPP student, for CPP students.
        </p>
      </div>

      {/* What it is */}
      <section className="mb-10">
        <div
          className="rounded-xl p-6 border"
          style={{ background: "var(--color-card, var(--card))" }}
        >
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-display)" }}
          >
            What is BroncoBoard?
          </h2>
          <p className="text-muted-foreground leading-relaxed mb-3">
            Finding the right Discord server for your class, club, or housing situation at CPP used to mean digging through random Reddit posts or asking around. BroncoBoard fixes that — it&apos;s a searchable, curated directory scoped entirely to CPP.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Servers are submitted by the community and reviewed before they go live. You can browse by type (community or class), search by name or tag, and join any listed server after a one-time CPP email verification.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="mb-10">
        <h2
          className="text-xl font-semibold mb-6"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Common Questions
        </h2>
        <div className="flex flex-col gap-8">
          {faqGroups.map((group) => (
            <div key={group.title}>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">
                {group.title}
              </h3>
              <div className="flex flex-col gap-3">
                {group.items.map((item, i) => (
                  <div
                    key={i}
                    className="rounded-xl border p-5"
                    style={{ background: "var(--color-card, var(--card))" }}
                  >
                    <p className="font-medium mb-2">{item.q}</p>
                    {item.a && (
                      <p className="text-muted-foreground leading-relaxed text-sm">{item.a}</p>
                    )}
                    {item.bullets && (
                      <ul className="mt-2 space-y-1.5">
                        {item.bullets.map((b, j) => (
                          <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0" style={{ background: "var(--cpp-green-400)" }} />
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Contact */}
      <section>
        <div
          className="rounded-xl border p-6"
          style={{ background: "var(--color-card, var(--card))" }}
        >
          <h2
            className="text-xl font-semibold mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Contact
          </h2>
          <p className="text-muted-foreground text-sm leading-relaxed mb-3">
            Have a question, want a server removed, or found a bug? Email directly:
          </p>
          <a
            href="mailto:nicholastran561@gmail.com"
            className="text-sm font-medium hover:underline"
            style={{ color: "var(--color-cpp-green-400)" }}
          >
            nicholastran561@gmail.com
          </a>
          <p className="text-muted-foreground text-xs mt-4">
            BroncoBoard is not affiliated with Cal Poly Pomona.
          </p>
        </div>
      </section>
    </main>
  );
}
