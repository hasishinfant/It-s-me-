import React, { useState, useEffect } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Copy,
  Check,
  ArrowUpRight,
  Calendar,
  FileText,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { GithubIcon, LinkedinIcon } from '../ui/SocialIcons';
import {
  PERSONAL_DATA,
  FREELANCE_SERVICES,
  CONTACT_FORM_CONFIG,
} from '../../data/portfolioData';

interface LetsBuildSectionProps {
  selectedService?: string;
}

const SERVICE_OPTIONS = [
  'GENERAL INQUIRY / INTERNSHIP',
  ...FREELANCE_SERVICES.map((s) => s.title),
];

function sanitizeField(value: string, maxLength: number): string {
  // Strip control characters while keeping normal whitespace/newlines
  let out = '';
  for (let i = 0; i < value.length && out.length < maxLength; i += 1) {
    const code = value.charCodeAt(i);
    const isAllowedControl = code === 9 || code === 10 || code === 13;
    if ((code >= 32 && code !== 127) || isAllowedControl) {
      out += value[i];
    }
  }
  return out;
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const LetsBuildSection: React.FC<LetsBuildSectionProps> = ({
  selectedService,
}) => {
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | 'summary' | null>(null);
  const [formMode, setFormMode] = useState<'direct' | 'gform'>('direct');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    service: SERVICE_OPTIONS[0],
    message: '',
    honeypot: '',
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<{
    name: string;
    email: string;
    service: string;
    message: string;
    viaGoogleForm: boolean;
  } | null>(null);

  useEffect(() => {
    if (selectedService && SERVICE_OPTIONS.includes(selectedService)) {
      setFormData((prev) => ({ ...prev, service: selectedService }));
    }
  }, [selectedService]);

  const hasGoogleFormUrl = Boolean(CONTACT_FORM_CONFIG.googleFormUrl?.trim());
  const hasGoogleFormEndpoint = Boolean(
    CONTACT_FORM_CONFIG.googleFormResponseUrl?.trim() &&
      CONTACT_FORM_CONFIG.entryIds.name &&
      CONTACT_FORM_CONFIG.entryIds.email &&
      CONTACT_FORM_CONFIG.entryIds.message
  );

  const handleCopy = async (
    value: string,
    field: 'email' | 'phone' | 'summary'
  ) => {
    const ok = await copyTextSafely(value);
    if (ok) {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const buildMailtoHref = (data: {
    name: string;
    email: string;
    service: string;
    message: string;
  }) => {
    const subject = encodeURIComponent(
      `[${data.service}] Inquiry from ${data.name || 'Portfolio Visitor'}`
    );
    const body = encodeURIComponent(
      `Hi Hasish,\n\nName: ${data.name}\nEmail: ${data.email}\nTopic: ${data.service}\n\nMessage:\n${data.message}\n`
    );
    return `mailto:${PERSONAL_DATA.socials.email}?subject=${subject}&body=${body}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Silent honeypot check against automated spam bots
    if (formData.honeypot.trim().length > 0) {
      return;
    }

    const cleanName = sanitizeField(formData.name.trim(), 100);
    const cleanEmail = sanitizeField(formData.email.trim(), 160);
    const cleanMessage = sanitizeField(formData.message.trim(), 2000);
    const cleanService = SERVICE_OPTIONS.includes(formData.service)
      ? formData.service
      : SERVICE_OPTIONS[0];

    if (cleanName.length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (cleanMessage.length < 5) {
      setErrorMsg('Please add a brief message (at least 5 characters).');
      return;
    }

    setIsSubmitting(true);
    let sentViaGoogleForm = false;

    if (hasGoogleFormEndpoint) {
      try {
        const body = new URLSearchParams();
        body.append(CONTACT_FORM_CONFIG.entryIds.name, cleanName);
        body.append(CONTACT_FORM_CONFIG.entryIds.email, cleanEmail);
        if (CONTACT_FORM_CONFIG.entryIds.service) {
          body.append(CONTACT_FORM_CONFIG.entryIds.service, cleanService);
        }
        body.append(CONTACT_FORM_CONFIG.entryIds.message, cleanMessage);

        await fetch(CONTACT_FORM_CONFIG.googleFormResponseUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          },
          body: body.toString(),
        });
        sentViaGoogleForm = true;
      } catch {
        sentViaGoogleForm = false;
      }
    }

    setSubmittedRecord({
      name: cleanName,
      email: cleanEmail,
      service: cleanService,
      message: cleanMessage,
      viaGoogleForm: sentViaGoogleForm,
    });
    setIsSubmitting(false);
  };

  const resetForm = () => {
    setSubmittedRecord(null);
    setErrorMsg(null);
    setFormData({
      name: '',
      email: '',
      service: SERVICE_OPTIONS[0],
      message: '',
      honeypot: '',
    });
  };

  const googleFormEmbedSrc = hasGoogleFormUrl
    ? CONTACT_FORM_CONFIG.googleFormUrl.includes('embedded=true')
      ? CONTACT_FORM_CONFIG.googleFormUrl
      : `${CONTACT_FORM_CONFIG.googleFormUrl}${
          CONTACT_FORM_CONFIG.googleFormUrl.includes('?') ? '&' : '?'
        }embedded=true`
    : '';

  return (
    <section
      id="contact"
      className="scroll-mt-24 w-full px-4 sm:px-8 py-24 bg-[#FAFF00] border-t-4 border-black text-black relative overflow-hidden"
    >
      <div className="max-w-6xl mx-auto space-y-16">
        {/* Section Header */}
        <div className="max-w-4xl space-y-4">
          <h2 className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-black font-grotesk tracking-tight text-black leading-[0.95] uppercase">
            LET'S CREATE{' '}
            <span className="inline-block px-3 sm:px-4 py-0.5 sm:py-1 bg-[#FF0000] text-white border-2 sm:border-[3px] border-black shadow-[4px_4px_0px_#000] rotate-[-2deg]">
              SOMETHING BOLD
            </span>
          </h2>

          <p className="text-base sm:text-xl font-body font-bold text-neutral-900 max-w-2xl leading-relaxed">
            Got an internship opportunity, a freelance project, or want to collaborate? Drop me a line.
          </p>
        </div>

        {/* Contact Grid: Details on Left, Form on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Direct Details Box */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 sm:p-8 bg-white border-2 sm:border-[3px] border-black shadow-[8px_8px_0px_#000] space-y-6">
              <div className="space-y-4 font-mono text-xs font-bold">
                {/* Email */}
                <div>
                  <span className="text-neutral-500 block mb-1 uppercase">EMAIL:</span>
                  <div className="p-3 bg-[#F4F4F0] border-2 border-black flex items-center justify-between gap-2">
                    <a
                      href={`mailto:${PERSONAL_DATA.socials.email}`}
                      className="flex items-center gap-2 truncate hover:underline text-black"
                    >
                      <Mail className="w-4 h-4 text-black shrink-0" />
                      <span className="truncate">{PERSONAL_DATA.socials.email}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(PERSONAL_DATA.socials.email, 'email')}
                      aria-label="Copy email address"
                      className="px-2.5 py-1 bg-white border border-black text-[10px] hover:bg-[#FAFF00] active:scale-95 shrink-0 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'email' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedField === 'email' ? 'COPIED!' : 'COPY'}</span>
                    </button>
                  </div>
                </div>

                {/* Phone */}
                <div>
                  <span className="text-neutral-500 block mb-1 uppercase">PHONE:</span>
                  <div className="p-3 bg-[#F4F4F0] border-2 border-black flex items-center justify-between gap-2">
                    <a
                      href={PERSONAL_DATA.socials.phoneHref}
                      className="flex items-center gap-2 hover:underline text-black truncate"
                    >
                      <Phone className="w-4 h-4 text-black shrink-0" />
                      <span>{PERSONAL_DATA.socials.phone}</span>
                    </a>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(PERSONAL_DATA.socials.phone, 'phone')}
                        aria-label="Copy phone number"
                        className="px-2 py-1 bg-white border border-black text-[10px] hover:bg-[#FAFF00] active:scale-95 flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === 'phone' ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedField === 'phone' ? 'COPIED' : 'COPY'}</span>
                      </button>
                      <a
                        href={PERSONAL_DATA.socials.phoneHref}
                        className="px-2.5 py-1 bg-[#FAFF00] border border-black text-[10px] hover:bg-black hover:text-white active:scale-95"
                      >
                        CALL
                      </a>
                    </div>
                  </div>
                </div>

                {/* Location */}
                <div>
                  <span className="text-neutral-500 block mb-1 uppercase">LOCATION:</span>
                  <div className="p-3 bg-[#F4F4F0] border-2 border-black flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-black shrink-0" />
                    <span>BENGALURU, KARNATAKA, INDIA</span>
                  </div>
                </div>
              </div>

              {/* Social / Calendar / Resume CTAs */}
              <div className="pt-4 border-t-2 border-black flex flex-wrap gap-2.5 font-mono text-xs font-bold">
                <a
                  href={PERSONAL_DATA.socials.topmate}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="comic-btn-yellow px-3.5 py-2 flex items-center gap-1.5 grow justify-center"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>BOOK 1:1 CALL</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
                <a
                  href={PERSONAL_DATA.socials.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="comic-btn-white px-3.5 py-2 flex items-center gap-1.5 grow justify-center"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>RESUME</span>
                </a>
                <a
                  href={PERSONAL_DATA.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="comic-btn-white px-3.5 py-2 flex items-center gap-1.5 grow justify-center"
                >
                  <LinkedinIcon className="w-3.5 h-3.5" />
                  <span>LINKEDIN</span>
                </a>
                <a
                  href={PERSONAL_DATA.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="comic-btn-black px-3.5 py-2 flex items-center gap-1.5 grow justify-center"
                >
                  <GithubIcon className="w-3.5 h-3.5" />
                  <span>GITHUB</span>
                </a>
              </div>
            </div>
          </div>

          {/* Interactive Inquiry / Google Form Card */}
          <div className="lg:col-span-7">
            <div className="p-6 sm:p-10 bg-white border-2 sm:border-[3px] border-black shadow-[8px_8px_0px_#000] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-black">
                <h3 className="font-grotesk font-black text-2xl sm:text-3xl text-black uppercase">
                  GET IN TOUCH
                </h3>

                {hasGoogleFormUrl && (
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setFormMode('direct')}
                      className={`px-2.5 py-1 border border-black cursor-pointer ${
                        formMode === 'direct'
                          ? 'bg-[#FAFF00] text-black'
                          : 'bg-white text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      QUICK FORM
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormMode('gform')}
                      className={`px-2.5 py-1 border border-black cursor-pointer ${
                        formMode === 'gform'
                          ? 'bg-[#FAFF00] text-black'
                          : 'bg-white text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      GOOGLE FORM
                    </button>
                  </div>
                )}
              </div>

              {formMode === 'gform' && hasGoogleFormUrl ? (
                <div className="space-y-3">
                  <div className="border-2 border-black bg-[#F4F4F0] overflow-hidden">
                    <iframe
                      src={googleFormEmbedSrc}
                      title="Contact Google Form"
                      className="w-full h-[520px]"
                      loading="lazy"
                      sandbox="allow-forms allow-scripts allow-same-origin"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold">
                    <a
                      href={CONTACT_FORM_CONFIG.googleFormUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="comic-btn-white px-4 py-2 inline-flex items-center gap-1.5"
                    >
                      <span>OPEN GOOGLE FORM IN NEW TAB</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={`mailto:${PERSONAL_DATA.socials.email}`}
                      className="comic-btn-yellow px-4 py-2 inline-flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>EMAIL DIRECTLY</span>
                    </a>
                  </div>
                </div>
              ) : submittedRecord ? (
                <div className="space-y-4">
                  <div className="p-4 bg-emerald-100 border-2 border-black font-mono text-xs font-bold text-emerald-950 flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p>
                        {submittedRecord.viaGoogleForm
                          ? 'Your inquiry was submitted to Hasish’s Google Form successfully!'
                          : 'Your inquiry is ready! Send it directly via your email app or copy the details below.'}
                      </p>
                      <p className="text-emerald-800 font-normal">
                        Response target: {PERSONAL_DATA.socials.email} · {PERSONAL_DATA.socials.phone}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-[#F4F4F0] border-2 border-black font-mono text-xs space-y-1.5 text-black">
                    <div>
                      <span className="text-neutral-500">NAME:</span> {submittedRecord.name}
                    </div>
                    <div>
                      <span className="text-neutral-500">EMAIL:</span> {submittedRecord.email}
                    </div>
                    <div>
                      <span className="text-neutral-500">TOPIC:</span> {submittedRecord.service}
                    </div>
                    <div className="pt-1 border-t border-black/15 whitespace-pre-wrap break-words">
                      {submittedRecord.message}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 font-mono text-xs font-bold">
                    <a
                      href={buildMailtoHref(submittedRecord)}
                      className="comic-btn-yellow px-4 py-3 flex items-center gap-2 cursor-pointer"
                    >
                      <Mail className="w-4 h-4" />
                      <span>SEND VIA EMAIL APP</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          `Name: ${submittedRecord.name}\nEmail: ${submittedRecord.email}\nTopic: ${submittedRecord.service}\nMessage: ${submittedRecord.message}`,
                          'summary'
                        )
                      }
                      className="comic-btn-white px-4 py-3 flex items-center gap-2 cursor-pointer"
                    >
                      {copiedField === 'summary' ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>
                        {copiedField === 'summary' ? 'COPIED!' : 'COPY INQUIRY'}
                      </span>
                    </button>
                    {hasGoogleFormUrl && (
                      <a
                        href={CONTACT_FORM_CONFIG.googleFormUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="comic-btn-white px-4 py-3 flex items-center gap-2 cursor-pointer"
                      >
                        <span>OPEN GOOGLE FORM</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={resetForm}
                      className="comic-btn-black px-4 py-3 cursor-pointer"
                    >
                      SEND ANOTHER
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {/* Honeypot anti-spam field */}
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={formData.honeypot}
                    onChange={(e) =>
                      setFormData({ ...formData, honeypot: e.target.value })
                    }
                    className="hidden"
                    aria-hidden="true"
                  />

                  {/* Name */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-name"
                      className="block font-mono text-xs font-bold uppercase text-black"
                    >
                      YOUR NAME:
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      maxLength={100}
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="e.g. Alex Chen"
                      className="w-full px-4 py-3 bg-[#F4F4F0] border-2 border-black font-mono text-xs text-black font-bold focus:outline-none focus:bg-white focus:shadow-[2px_2px_0px_#000]"
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-email"
                      className="block font-mono text-xs font-bold uppercase text-black"
                    >
                      YOUR EMAIL:
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      maxLength={160}
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="alex@company.com"
                      className="w-full px-4 py-3 bg-[#F4F4F0] border-2 border-black font-mono text-xs text-black font-bold focus:outline-none focus:bg-white focus:shadow-[2px_2px_0px_#000]"
                    />
                  </div>

                  {/* Service / Topic */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-service"
                      className="block font-mono text-xs font-bold uppercase text-black"
                    >
                      TOPIC / SERVICE:
                    </label>
                    <select
                      id="contact-service"
                      name="service"
                      value={formData.service}
                      onChange={(e) =>
                        setFormData({ ...formData, service: e.target.value })
                      }
                      className="w-full px-4 py-3 bg-[#F4F4F0] border-2 border-black font-mono text-xs text-black font-bold focus:outline-none focus:bg-white focus:shadow-[2px_2px_0px_#000] cursor-pointer"
                    >
                      {SERVICE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Message */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-message"
                      className="block font-mono text-xs font-bold uppercase text-black"
                    >
                      MESSAGE:
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      required
                      maxLength={2000}
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      placeholder="Tell me about your project, role, or what you want to build..."
                      className="w-full px-4 py-3 bg-[#F4F4F0] border-2 border-black font-mono text-xs text-black font-bold focus:outline-none focus:bg-white focus:shadow-[2px_2px_0px_#000]"
                    />
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="p-3 bg-red-100 border-2 border-black font-mono text-xs font-bold text-red-900 flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* Submit + Email Fallback Buttons */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 comic-btn-yellow py-4 px-5 text-xs sm:text-sm font-mono font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <span>{isSubmitting ? 'SENDING...' : 'SEND MESSAGE →'}</span>
                    </button>

                    <a
                      href={buildMailtoHref(formData)}
                      className="comic-btn-white py-4 px-5 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Mail className="w-4 h-4" />
                      <span>EMAIL FALLBACK</span>
                    </a>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
export default LetsBuildSection;
