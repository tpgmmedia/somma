/**
 * Site copy, taken from the SOMMA website brief ("SOmma new website.docx").
 * Programme facts that change (status, dates, notes) live in the database
 * and are edited from /admin; the defaults below seed it and act as a
 * fallback if the database is unreachable.
 */

import type { FormField } from "@/lib/form-fields";

export const SITE = {
  short: "SOMMA",
  name: "Special Ops Ministry and Missions Academy",
  tagline: "God does not send the called, but the trained.",
  scripture: "2 Sam. 23:8–23",
  // Public addresses, forwarded by Cloudflare Email Routing to the SOMMA inbox.
  email: "info@specialopsacademy.org",
  admissionsEmail: "admissions@specialopsacademy.org",
  description:
    "An apostolic and prophetic academy commissioned to equip an elite army of Spirit-filled non-conformists for the advancement of the Kingdom.",
};

export type ProgrammeView = {
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  format: string;
  duration: string;
  schedule: string;
  registrationOpen: boolean;
  registrationNote: string;
  feeKobo: number;
  currency: string;
  sortOrder: number;
  formFields?: FormField[]; // extra registration questions set in /admin/programmes
  description?: string; // page text, for programmes created in the admin
  coverImage?: string | null;
  published?: boolean; // false = hidden from the public site
};

/** Programmes with their own hand-built page; any other programme uses the shared page at /programmes/[slug]. */
export const BUILT_IN_PROGRAMMES = ["basic-ministry-school", "school-of-apologetics", "young-ministers-training-school"] as const;
export const isBuiltInProgramme = (slug: string) => (BUILT_IN_PROGRAMMES as readonly string[]).includes(slug);

export type FaqItem = { q: string; a: string; link?: { href: string; label: string } };

export const DEFAULT_PROGRAMMES: ProgrammeView[] = [
  {
    slug: "basic-ministry-school",
    name: "Basic Ministry School",
    tagline: "From called to equipped.",
    summary:
      "A biblical training program designed to prepare and equip the saints for a profitable ministry.",
    format: "Online",
    duration: "Two months",
    schedule: "March to April",
    registrationOpen: false,
    registrationNote: "Registration opens February 2027",
    feeKobo: 0,
    currency: "NGN",
    sortOrder: 1,
  },
  {
    slug: "school-of-apologetics",
    name: "School of Apologetics",
    tagline: "A week long training in defence of the faith.",
    summary:
      "A weeklong online training that equips believers to understand, articulate, and defend the Christian faith.",
    format: "Online",
    duration: "One week",
    schedule: "25–30 January 2027",
    registrationOpen: true,
    registrationNote: "Registration opens soon",
    feeKobo: 500000,
    currency: "NGN",
    sortOrder: 2,
  },
  {
    slug: "young-ministers-training-school",
    name: "Young Ministers Training School",
    tagline: "Equipping ministers for accuracy, maturity, and profitability in ministry.",
    summary:
      "A free monthly online training initiative of the Special Ops Ministry and Missions Academy, dedicated to equipping the saints for the work of the ministry.",
    format: "Online",
    duration: "Ongoing",
    schedule: "Monthly",
    registrationOpen: false,
    registrationNote: "Free to join on Telegram",
    feeKobo: 0,
    currency: "NGN",
    sortOrder: 3,
  },
];

export const MANDATE =
  "Every army has two major squads: a general squad for general duties and a special operations squad trained for specialized missions. Our goal is to partner with God in equipping His special operations squad for Kingdom missions on earth.";

export const BMC = {
  intro:
    "This is a biblical training program designed to prepare and equip the saints for a profitable ministry. With a carefully selected faculty of tutors, a wide range of subjects will be taught in an atmosphere of tangible supply and demonstrations of the Spirit.",
  statement:
    "You were not called merely to serve. You were called to grow, to lead, and to make an impact.",
  focus: ["Purpose", "Ministry", "Missions"],
  journey: [
    {
      from: "Uncertainty",
      to: "Clarity",
      body: "Discover your calling. Develop godly character. Strengthen your prayer life. Understand ministry, leadership, spiritual gifts, and the principles of faithful stewardship.",
    },
    {
      from: "Zeal",
      to: "Effectiveness",
      body: "Learn to disciple others, communicate the Gospel, navigate marketplace ministry, and steward the gifts and relationships God has entrusted to you.",
    },
    {
      from: "Potential",
      to: "Purposeful service",
      body: "Become a minister who is prepared, grounded, and equipped to fulfil your assignment with excellence.",
    },
  ],
  subjects: [
    "Your calling",
    "Godly character",
    "Prayer life",
    "Ministry",
    "Leadership",
    "Spiritual gifts",
    "Faithful stewardship",
    "Discipleship",
    "Communicating the Gospel",
    "Marketplace ministry",
  ],
  requirements: [
    {
      icon: "groups",
      title: "Full participation",
      body: "Take part in every phase of the school: attending classes, taking tests, the practical project, and group work.",
    },
    {
      icon: "how_to_reg",
      title: "Registration is compulsory",
      body: "Every participant registers before the school begins. Venue details go to registered participants only.",
    },
    {
      icon: "event",
      title: "Registration window",
      body: "Registration is currently closed and opens in February 2027.",
    },
  ],
  closing: "Your calling deserves preparation.",
};

export const APOLOGETICS = {
  question: "Are you ready to defend your faith with clarity, conviction, and sound biblical understanding?",
  intro:
    "Join our School of Apologetics, a transformative learning experience designed to equip believers to understand, articulate, and defend the Christian faith.",
  points: [
    "Discover the foundations of Christian belief and learn how to respond wisely to questions, objections, and challenges to the Gospel.",
    "Strengthen your convictions, sharpen your reasoning, and become better equipped to engage the world around you.",
  ],
  quote: "This is more than acquiring knowledge. It is about building a faith that is informed, grounded, and able to stand.",
  modules: [
    "Foundations of Apologetics",
    "Biblical Foundations and Authority",
    "Philosophical and Intellectual Objections",
    "Worldview Engagement and Interfaith Apologetics",
    "Practical Apologetics and Gospel Communication",
  ],
  // From the School of Apologetics FAQ: 11 lectures in five course modules.
  lectures: 11,
  closing: "Enroll and become a confident defender of the faith.",
  partner: "The Presence Global Missions",
  // From the School of Apologetics 2027 flyer.
  facilitators: [
    { name: "Ayomide Apollos", role: "Host", note: "Defence & Confirmation Conference", photo: "/brand/ayomide-apollos.jpg" },
    { name: "Livingstone Oluwalola", role: "Provost, SOMMA", note: "", photo: "/brand/livingstone-oluwalola.jpg" },
    { name: "Oluwaseun Olalekan", role: "GCM Nigeria", note: "", photo: "" },
  ],
  faq: [
    {
      q: "What is the School of Apologetics?",
      a: "The School of Apologetics is a Christian training programme designed to equip believers with biblical knowledge, sound reasoning, and practical skills for defending the Christian faith and communicating the gospel effectively.",
    },
    {
      q: "Who can attend the programme?",
      a: "The programme is open to Christians, ministers, students, evangelists, church workers, and anyone who desires to understand, defend, and communicate the Christian faith more effectively.",
    },
    {
      q: "How many lectures will be taught?",
      a: "The programme consists of 11 lectures organized into five course modules, covering the foundations of apologetics, biblical authority, philosophical objections, worldview engagement, and practical gospel communication.",
    },
    {
      q: "How do I register for the programme?",
      a: "Registration is completed upon payment of the prescribed registration fee. Payment validates your registration and confirms your participation in the programme.",
    },
    {
      q: "Is payment required to confirm my registration?",
      a: "Yes. Payment validates registration. Participants are encouraged to complete payment within the registration period to secure their place in the programme.",
    },
    {
      q: "Will a certificate be issued?",
      a: "Yes. A certificate of participation or completion will be issued to eligible participants who fulfil the programme's requirements.",
    },
    {
      q: "What happens if I miss a lecture?",
      a: "Participants who miss any live lecture will be granted access to the lecture recording to enable them to catch up with the class and remain connected to the course content.",
    },
    {
      q: "Will I be able to ask questions during the programme?",
      a: "Yes. Participants will have opportunities to ask questions, seek clarification, and engage with the course facilitators during designated interactive sessions.",
    },
    {
      q: "What will I gain from attending the School of Apologetics?",
      a: "You will gain a stronger understanding of the Christian faith, improved biblical reasoning, the ability to respond to common objections to Christianity, and practical skills for engaging people of different religious and philosophical backgrounds.",
    },
  ] as FaqItem[],
};

/** Young Ministers Training School copy, supplied by SOMMA. */
export const YMTS = {
  slug: "young-ministers-training-school",
  telegram: "https://t.me/SOMMAYMTS",
  intro:
    "The Young Ministers Training School (YMTS) is a monthly online training initiative of the Special Ops Ministry and Missions Academy, dedicated to equipping the saints for the work of the ministry.",
  // "Our training sessions are designed to cultivate ministers who are..."
  marks: [
    { word: "Grounded", rest: "in sound doctrine" },
    { word: "Strengthened", rest: "in conviction" },
    { word: "Purified", rest: "in motive" },
    { word: "Stirred", rest: "in faith" },
    { word: "Guided", rest: "by eternal perspectives" },
  ],
  formation:
    "Through intentional teaching and spiritual formation, YMTS seeks to develop ministers who serve with accuracy, integrity, spiritual depth, and enduring fruitfulness in the fulfilment of their divine assignments.",
  free: "YMTS is a free training school, open to ministers and believers who desire to grow in their understanding of the faith and become more effective in the work of the Kingdom.",
  invite:
    "We warmly invite you to become part of the YMTS community and join a growing company of ministers committed to learning, growth, and faithful service.",
};

/** Programmes people join through an outside community instead of the registration form. */
export const JOIN_LINKS: Record<string, { href: string; label: string }> = {
  [YMTS.slug]: { href: YMTS.telegram, label: "Join us on Telegram" },
};

export const TRAINING_FORMAT = [
  { title: "Classes", body: "Taught by a carefully selected faculty of tutors." },
  { title: "Tests", body: "Regular tests keep what you learn sharp." },
  { title: "Practical project", body: "Put training into practice on a real assignment." },
  { title: "Group work", body: "Learn alongside others called to the same mission." },
];

export const REGISTRATION_STATUSES = ["PENDING", "ACCEPTED", "WAITLISTED", "DECLINED"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export const MESSAGE_STATUSES = ["NEW", "READ", "ARCHIVED"] as const;
export const PAYMENT_STATUSES = ["UNPAID", "PAID", "NOT_REQUIRED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export const CONTACT_SUBJECTS = [
  "General enquiry",
  "Basic Ministry School",
  "School of Apologetics",
  "Young Ministers Training School",
  "Registration help",
  "Partnership",
  "Something else",
] as const;

export const ABOUT = {
  intro:
    "Special Ops Ministry and Missions Academy (SOMMA) is an apostolic and prophetic academy commissioned to equip an elite army of Spirit-filled non-conformists for the advancement of the Kingdom.",
  model: {
    verse: "These be the names of the mighty men whom David had.",
    ref: "2 Samuel 23:8 (KJV)",
    body: "Scripture records the mighty men who stood with David, a small company known for what they were trained and trusted to do. SOMMA takes its picture of training from 2 Samuel 23:8–23.",
  },
  pillars: [
    { icon: "school", title: "Taught", body: "A carefully selected faculty of tutors teaches a wide range of subjects." },
    { icon: "groups", title: "Practised", body: "Classes, tests, a practical project and group work in every school." },
    { icon: "north_east", title: "Sent", body: "Training for Kingdom missions on earth, not knowledge for its own sake." },
  ],
};

/** Every answer comes from the website brief or from programme data edited in /admin. */
export const FAQ_STATIC: FaqItem[] = [
  {
    q: "What is SOMMA?",
    a: "Special Ops Ministry and Missions Academy is an apostolic and prophetic academy commissioned to equip an elite army of Spirit-filled non-conformists for the advancement of the Kingdom.",
  },
  {
    q: "Where do classes take place?",
    a: "Programmes run online. Joining details are shared with registered participants only.",
  },
  {
    q: "Do I have to register?",
    a: "Yes, for the Basic Ministry School and the School of Apologetics. The Young Ministers Training School is free: you join the YMTS community on Telegram.",
  },
  {
    q: "What is expected of participants?",
    a: "A willingness to learn and to take part in every phase of the school: attending classes, taking tests, the practical project, and group work.",
  },
  {
    q: "What will I study in the Basic Ministry School?",
    a: "Your calling, godly character, prayer, ministry, leadership, spiritual gifts and faithful stewardship, along with discipleship, communicating the Gospel and marketplace ministry.",
  },
  {
    q: "What is the Young Ministers Training School?",
    a: "A free monthly online training initiative of SOMMA, dedicated to equipping the saints for the work of the ministry. It is open to ministers and believers who desire to grow in their understanding of the faith.",
  },
];
