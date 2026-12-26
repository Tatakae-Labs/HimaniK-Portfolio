import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { useSite } from '../context/SiteContext';

const INITIAL_FORM = {
  name: '',
  email: '',
  projectType: 'Commercial',
  message: '',
};

export default function ContactPage() {
  const { siteInfo, submitInquiry } = useSite();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const behanceUrl =
    siteInfo?.socialLinks?.behance || 'https://www.behance.net/himanikhandag';
  const email = siteInfo?.email || 'himanikhandagale@gmail.com';
  const phone = siteInfo?.phone || '+91 8600524946';

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Please enter your name.';
    if (!form.email.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      nextErrors.message = 'Please share a brief note (at least 10 characters).';
    }
    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setSubmitError('');
    setSubmitting(true);
    try {
      await submitInquiry(form);
      setSubmitted(true);
      setForm(INITIAL_FORM);
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit inquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <section className="mx-auto max-w-7xl px-6 pb-24 pt-14 md:px-10 md:pt-20">
        <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
          {/* Left Column */}
          <div className="lg:col-span-5">
            <p className="font-display text-xs uppercase tracking-[0.22em] text-[#888888]">
              Inquiries &amp; Collaborations
            </p>
            <h1 className="mt-4 font-display text-4xl font-medium leading-[1.05] tracking-editorial text-white sm:text-5xl lg:text-6xl">
              Let’s Build a World Together.
            </h1>
            <p className="mt-6 max-w-md text-sm font-light leading-relaxed text-[#A3A3A3] sm:text-base">
              {siteInfo?.availability ||
                'Available for independent Production Design, Art Direction, and Set Design commissions across commercials, feature films, and web series.'}
            </p>

            <div className="mt-12 space-y-6 border-t border-[#262626] pt-8">
              <a
                href={`tel:${phone.replace(/\s+/g, '')}`}
                className="group flex items-start gap-4 text-sm transition-colors hover:text-white"
              >
                <Phone className="mt-0.5 h-4 w-4 text-[#888888] transition-colors group-hover:text-white" />
                <div>
                  <span className="block font-display text-[11px] uppercase tracking-[0.18em] text-[#888888]">
                    Phone
                  </span>
                  <span className="mt-1 block text-base tracking-[0.04em] text-[#F5F5F5]">
                    {phone}
                  </span>
                </div>
              </a>

              <a
                href={`mailto:${email}`}
                className="group flex items-start gap-4 text-sm transition-colors hover:text-white"
              >
                <Mail className="mt-0.5 h-4 w-4 text-[#888888] transition-colors group-hover:text-white" />
                <div>
                  <span className="block font-display text-[11px] uppercase tracking-[0.18em] text-[#888888]">
                    Email
                  </span>
                  <span className="mt-1 block text-base tracking-[0.04em] text-[#F5F5F5] uppercase">
                    {email}
                  </span>
                </div>
              </a>

              <div className="flex items-start gap-4 text-sm">
                <MapPin className="mt-0.5 h-4 w-4 text-[#888888]" />
                <div>
                  <span className="block font-display text-[11px] uppercase tracking-[0.18em] text-[#888888]">
                    Base
                  </span>
                  <span className="mt-1 block text-base text-[#F5F5F5]">
                    {siteInfo?.location || 'Mumbai & Nagpur, India'}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href={behanceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 border border-[#2A2A2A] px-5 py-3 font-display text-xs uppercase tracking-[0.18em] text-white transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A]"
                >
                  Behance Portfolio <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Minimalist Dark Contact Form */}
          <div className="lg:col-span-7 lg:pl-8">
            <div className="border border-[#262626] bg-[#111111] p-8 sm:p-10">
              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="py-12"
                >
                  <CheckCircle2 className="h-8 w-8 text-white" />
                  <h2 className="mt-5 font-display text-2xl font-medium tracking-editorial text-white">
                    Inquiry Received
                  </h2>
                  <p className="mt-3 max-w-md text-sm font-light leading-relaxed text-[#A3A3A3]">
                    Thank you for reaching out. Your project brief has been saved—you can
                    also reach Himani directly at{' '}
                    <a
                      href={`mailto:${email}`}
                      className="text-white underline underline-offset-4"
                    >
                      {email}
                    </a>
                    .
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-8 border border-[#333333] px-6 py-3 font-display text-xs uppercase tracking-[0.18em] text-white transition-colors hover:border-white"
                  >
                    Send Another Message
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-8">
                  {submitError && (
                    <div className="border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                      {submitError}
                    </div>
                  )}
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block font-display text-[11px] uppercase tracking-[0.2em] text-[#888888]"
                    >
                      Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your full name"
                      className="mt-2 w-full border-b border-[#333333] bg-transparent py-3 text-sm text-white placeholder-[#555555] outline-none transition-colors focus:border-white"
                    />
                    {errors.name && (
                      <p className="mt-2 text-xs text-[#E5E5E5]">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block font-display text-[11px] uppercase tracking-[0.2em] text-[#888888]"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@studio.com"
                      className="mt-2 w-full border-b border-[#333333] bg-transparent py-3 text-sm text-white placeholder-[#555555] outline-none transition-colors focus:border-white"
                    />
                    {errors.email && (
                      <p className="mt-2 text-xs text-[#E5E5E5]">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-type"
                      className="block font-display text-[11px] uppercase tracking-[0.2em] text-[#888888]"
                    >
                      Project Type
                    </label>
                    <select
                      id="contact-type"
                      value={form.projectType}
                      onChange={(e) =>
                        setForm({ ...form, projectType: e.target.value })
                      }
                      className="mt-2 w-full border-b border-[#333333] bg-[#111111] py-3 text-sm text-white outline-none transition-colors focus:border-white"
                    >
                      <option value="Commercial">Commercial</option>
                      <option value="Feature Film">Feature Film</option>
                      <option value="Web Series">Web Series</option>
                      <option value="Collaboration">Collaboration</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block font-display text-[11px] uppercase tracking-[0.2em] text-[#888888]"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Share your timeline, shoot location, or creative brief..."
                      className="mt-2 w-full resize-none border-b border-[#333333] bg-transparent py-3 text-sm text-white placeholder-[#555555] outline-none transition-colors focus:border-white"
                    />
                    {errors.message && (
                      <p className="mt-2 text-xs text-[#E5E5E5]">{errors.message}</p>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-white px-8 py-4 font-display text-xs font-medium uppercase tracking-[0.2em] text-[#0A0A0A] transition-colors hover:bg-[#E5E5E5] disabled:opacity-50 sm:w-auto"
                    >
                      {submitting ? 'SENDING…' : 'SEND INQUIRY'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
