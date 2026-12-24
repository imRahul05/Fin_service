import { useEffect, useState } from "react";
import emailjs from "@emailjs/browser";
import { Link } from "react-router";
import { CircleHelp, Mail, MessageSquareText } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Notice } from "@/components/ui/feedback";
import Footer from "@/components/common/Footer";

const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
const CONFIGURED = Boolean(SERVICE_ID && TEMPLATE_ID && PUBLIC_KEY);
// Messages go to the project owner only. The sender's address is passed as
// reply_to, never as a recipient, so the form can't be used to email others.
// Recipient for the EmailJS template. Set VITE_CONTACT_TO_EMAIL to change it.
const OWNER_EMAIL = import.meta.env.VITE_CONTACT_TO_EMAIL || "rahulkumar20000516@gmail.com";

const COOLDOWN_MS = 60_000;
const LAST_SENT_KEY = "finsage_contact_last_sent";
const MAX_MESSAGE = 2000;
const TOPICS = ["General question", "Report a problem", "Idea or feedback", "Help with my account"];

function readLastSent() {
  const value = Number(localStorage.getItem(LAST_SENT_KEY));
  return Number.isFinite(value) ? value : 0;
}

/** Seconds left before another message may be sent (0 when free). */
function useCooldown() {
  const [lastSent, setLastSent] = useState(readLastSent);
  const [now, setNow] = useState(() => Date.now());
  const remaining = Math.max(0, Math.ceil((lastSent + COOLDOWN_MS - now) / 1000));

  useEffect(() => {
    if (remaining <= 0) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [remaining]);

  function markSent() {
    const at = Date.now();
    localStorage.setItem(LAST_SENT_KEY, String(at));
    setLastSent(at);
    setNow(at);
  }
  return [remaining, markSent];
}

export default function ContactUsPage() {
  const { currentUser, isGuestMode } = useAuth();
  const account = currentUser && !isGuestMode ? currentUser : null;
  const [form, setForm] = useState({
    name: account?.displayName || "",
    email: account?.email || "",
    topic: TOPICS[0],
    message: "",
    company: "", // honeypot: real people never see or fill this
  });
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [remaining, markSent] = useCooldown();

  const update = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    if (!CONFIGURED || remaining > 0 || status === "sending") return;

    if (form.company) {
      // Bots fill every field. Pretend it worked and send nothing.
      setStatus("sent");
      return;
    }

    setStatus("sending");
    try {
      await emailjs.send(
        SERVICE_ID,
        TEMPLATE_ID,
        {
          from_name: form.name.trim().slice(0, 100),
          reply_to: form.email.trim(),
          user_email: form.email.trim(),
          subject: form.topic,
          message: form.message.trim().slice(0, MAX_MESSAGE),
          to_email: OWNER_EMAIL,
        },
        { publicKey: PUBLIC_KEY, blockHeadless: true, limitRate: { id: "finsage-contact", throttle: COOLDOWN_MS } },
      );
      markSent();
      setStatus("sent");
      setForm((f) => ({ ...f, message: "" }));
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col fit:min-h-[calc(100dvh-4rem)]">
      <main
        id="main"
        className="mx-auto grid w-full max-w-6xl flex-1 content-center gap-8 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-16 fit:py-8"
      >
        <div className="max-w-md">
          <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[36px]">Get in touch</h1>
          <p className="mt-3 text-[15px] leading-7 text-ink-2">
            Found a problem, have an idea, or need help with your account? Send a message and we'll reply by email.
          </p>
          <ul className="mt-7 space-y-5">
            <ContactPoint icon={MessageSquareText} title="Be specific">
              If something isn't working, tell us which page you were on and what you expected to happen.
            </ContactPoint>
            <ContactPoint icon={Mail} title="Keep it private">
              Please don't include passwords, card numbers or account numbers. We will never ask for them.
            </ContactPoint>
            <ContactPoint icon={CircleHelp} title="Quick answers">
              Questions about cost, accounts, bank links and AI limits are answered in the{" "}
              <Link to={{ pathname: "/", hash: "#faq" }} className="font-medium text-accent underline-offset-4 hover:underline">
                questions on the home page
              </Link>
              .
            </ContactPoint>
          </ul>
        </div>

        <Card>
          <CardBody className="p-5 sm:p-7">
            {status === "sent" ? (
              <div className="space-y-5">
                <Notice tone="success" title="Message sent">
                  Thanks for writing. We'll reply to {form.email || "your email"}.
                </Notice>
                <Button variant="secondary" onClick={() => setStatus("idle")}>
                  Send another message
                </Button>
                {remaining > 0 && <p className="text-xs text-ink-3">You can send another message in {remaining} seconds.</p>}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {!CONFIGURED && (
                  <Notice tone="warn" title="The contact form isn't set up here yet">
                    This copy of FinSage has no email service configured, so messages can't be sent from this page.
                  </Notice>
                )}
                {status === "error" && (
                  <Notice tone="error" title="Your message wasn't sent">
                    Something went wrong on our side. Check your connection and try again in a minute.
                  </Notice>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Name">
                    {(a11y) => <Input {...a11y} autoComplete="name" required maxLength={100} value={form.name} onChange={update("name")} />}
                  </Field>
                  <Field label="Email">
                    {(a11y) => (
                      <Input {...a11y} type="email" autoComplete="email" inputMode="email" required value={form.email} onChange={update("email")} />
                    )}
                  </Field>
                </div>

                <Field label="Topic">
                  {(a11y) => (
                    <Select {...a11y} value={form.topic} onChange={update("topic")}>
                      {TOPICS.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </Select>
                  )}
                </Field>

                <Field label="Message" hint={`${form.message.length} of ${MAX_MESSAGE} characters`}>
                  {(a11y) => (
                    <Textarea {...a11y} required rows={5} maxLength={MAX_MESSAGE} value={form.message} onChange={update("message")} className="min-h-32" />
                  )}
                </Field>

                {/* Honeypot field, hidden from people and screen readers. */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label htmlFor="contact-company">Company</label>
                  <input id="contact-company" name="company" tabIndex={-1} autoComplete="off" value={form.company} onChange={update("company")} />
                </div>

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-ink-3">
                    {remaining > 0 ? `You can send another message in ${remaining} seconds.` : "We only use your email to reply to you."}
                  </p>
                  <Button type="submit" variant="primary" loading={status === "sending"} disabled={!CONFIGURED || remaining > 0}>
                    Send message
                  </Button>
                </div>
              </form>
            )}
          </CardBody>
        </Card>
      </main>
      <Footer compact />
    </div>
  );
}

function ContactPoint({ icon: Icon, title, children }) {
  return (
    <li className="flex gap-3.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink-2">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-sm leading-6 text-ink-2">{children}</p>
      </div>
    </li>
  );
}
