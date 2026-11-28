/**
 * Site copy, taken from the SOMMA website brief ("SOmma new website.docx").
 * Programme facts that change (status, dates, notes) live in the database
 * and are edited from /admin; the defaults below seed it and act as a
 * fallback if the database is unreachable.
 */

export const SITE = {
  short: "SOMMA",
  name: "Special Ops Ministry and Missions Academy",
  tagline: "God does not send the called, but the trained.",
  scripture: "2 Sam. 23:8–23",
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
};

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
  sessions: 12,
  closing: "Enroll and become a confident defender of the faith.",
  partner: "The Presence Global Missions",
  // From the School of Apologetics 2027 flyer.
  facilitators: [
    { name: "Ayomide Apollos", role: "Host", note: "Defence & Confirmation Conference", photo: "/brand/ayomide-apollos.jpg" },
    { name: "Livingstone Oluwalola", role: "Convener", note: "", photo: "/brand/livingstone-oluwalola.jpg" },
    { name: "Oluwaseun Olalekan", role: "Southwest Coordinator", note: "GCM, Nigeria", photo: "" },
  ],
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
export const FAQ_STATIC = [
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
    a: "Yes. Registration is compulsory for every programme.",
  },
  {
    q: "What is expected of participants?",
    a: "A willingness to learn and to take part in every phase of the school: attending classes, taking tests, the practical project, and group work.",
  },
  {
    q: "What does the School of Apologetics cover?",
    a: "Five modules across twelve intensive sessions in one week: Foundations of Apologetics; Biblical Foundations and Authority; Philosophical and Intellectual Objections; Worldview Engagement and Interfaith Apologetics; and Practical Apologetics and Gospel Communication.",
  },
  {
    q: "What will I study in the Basic Ministry School?",
    a: "Your calling, godly character, prayer, ministry, leadership, spiritual gifts and faithful stewardship, along with discipleship, communicating the Gospel and marketplace ministry.",
  },
];
