# Al-Ashhad International Taleem-ul-Quran Academy — Website

A complete, fully responsive, Vercel-ready marketing website for an online Qur'an academy.
Built with Next.js 15 (App Router), TypeScript and Tailwind CSS v4. Photography is bundled locally
under `public/images`, so the site has no external image dependencies at runtime.

---

## Pages

| Route               | Page                                                        |
| ------------------- | ----------------------------------------------------------- |
| `/`                 | Home — hero, about, courses, method, activities, social proof |
| `/about`            | About the academy, mission, values, teachers, stats          |
| `/courses`          | All eight courses with levels, formats and age groups        |
| `/teaching-method`  | The four-step teaching process, principles and tools         |
| `/activities`       | Kids Qur'an classes, female classes and seasonal programmes  |
| `/testimonials`     | Rating summary and student / parent testimonials             |
| `/contact`          | Contact details, enquiry form, map card and FAQs             |
| `/free-trial`       | Three-class free trial registration form                     |

---

## Getting started

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

Production build:

```bash
npm run build
npm run start
```

---

## Where to change the contact details

Everything lives in **`src/lib/site.ts`** at the top of the file:

```ts
name: "Al-Ashhad International Taleem-ul-Quran Academy",
shortName: "Al-Ashhad",
phoneDisplay: "+92 3347902548",
phoneHref: "+923347902548",
whatsappNumber: "923347902548", // digits only
email: "chashhad128@gmail.com",
addressLines: [...],
hours: "...",
social: { facebook, instagram, youtube }, // footer shows WhatsApp, Facebook, Instagram
```

Change them once and they update in the header, footer, contact page, forms and WhatsApp buttons.
Course, testimonial, FAQ and activity content is in the same file below the config.

---

## Forms (trial + contact + plan requests)

Forms post to Next.js route handlers:

- `src/app/api/trial/route.ts`
- `src/app/api/contact/route.ts`
- `src/app/api/enroll/route.ts`

Out of the box (no environment variables) submissions are logged to the server console and the
form shows its success state — ideal for previews and client review.

### Email — Gmail SMTP

The site sends email with [nodemailer](https://nodemailer.com) using Gmail SMTP.

1. Google Account → **Security** → turn on **2-Step Verification**.
2. Google Account → **Security → App passwords** → create one called `Website SMTP`.
3. Add these in Vercel → Project → Settings → Environment Variables:

| Variable             | Value (Gmail)                                   |
| -------------------- | ----------------------------------------------- |
| `SMTP_HOST`          | `smtp.gmail.com`                                |
| `SMTP_PORT`          | `587`                                           |
| `SMTP_SECURE`        | `false` (use `true` with port `465`)            |
| `SMTP_USER`          | your Gmail address                              |
| `SMTP_PASS`          | the 16-character app password (no spaces)       |
| `MAIL_FROM`          | `Al-Ashhad Academy <your-gmail@gmail.com>`      |
| `NOTIFICATION_EMAIL` | inbox where enquiries are delivered             |

Emails fall back to Resend when `RESEND_API_KEY` is present and SMTP is not set; otherwise
submissions are logged to the server console.

> For Gmail, the sender address must match the Gmail account — the code handles this automatically.
> Gmail limits sending to roughly 500 emails/day.
>
> Use the **same** Gmail SMTP details in Supabase → Authentication → SMTP Settings so signup and
> password-reset emails also come from your address.

---

## Supabase (database + auth)

The site works without Supabase (forms still submit and email). To store submissions and prepare
the student/teacher portal:

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/schema.sql` once.
3. Copy the API details from **Project Settings → API**.
4. Add these to Vercel → Project → Settings → Environment Variables:

| Variable | Used by | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | Public (RLS protects data) |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | **Secret** — never expose or commit |

Form submissions are then saved to `trial_requests`, `plan_requests` and `contact_messages`.
The `profiles` and `students` tables plus RLS policies are ready for the user dashboard.

Helpers live in `src/lib/supabase/` (`client.ts`, `server.ts`, `admin.ts`, `store.ts`).

---

## Deploying to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel choose **Add New → Project** and import the repository.
3. Framework preset: **Next.js** (auto-detected). No build settings need changing.
4. Add the environment variables above (optional for the demo).
5. Deploy.

Or from the CLI:

```bash
npx vercel
```

---

## Notes

- Fully responsive from 320 px phones up to large desktops.
- Accessible: skip link, labelled form fields, keyboard-friendly menu and accordion, reduced-motion support.
- SEO: per-page metadata, sitemap, robots, Open Graph data.
- Brand name, logo (`public/images/academy-logo*.{png,webp}`) and colours live in `src/lib/site.ts`,
  `src/components/Logo.tsx` and `src/app/globals.css`.
- Photography: `quran-rehal.jpg`, `quran-together.jpg` and the derived cut-outs in `public/images`
  (Wikimedia Commons). Verify each licence before launch.
