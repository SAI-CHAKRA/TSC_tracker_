import { useState, useEffect, useMemo, useCallback, useRef, memo } from 'react';

/* ── storage (Claude artifact uses window.storage) ── */
const LS = {
  get: async (k) => { try { const r = await window.storage.get(k); return r?.value ? JSON.parse(r.value) : null; } catch { return null; } },
  set: async (k, v) => { try { await window.storage.set(k, JSON.stringify(v)); } catch {} },
};

const START_DATE = new Date(2026, 2, 22);
const C = {
  DSA:      { color:'#00f5ff', label:'DSA Problems',       icon:'🧩', mins:150 },
  SD:       { color:'#b57bee', label:'System Design / LLD',icon:'🏗️', mins:60  },
  GENAI:    { color:'#ff6eb4', label:'Generative AI',      icon:'🤖', mins:50  },
  DOCKER:   { color:'#4da6ff', label:'Docker & DevOps',    icon:'🐳', mins:40  },
  PROJECT:  { color:'#39ff84', label:'Project Building',   icon:'🚀', mins:60  },
  INTERVIEW:{ color:'#ffaa00', label:'Interview Prep',     icon:'🎯', mins:60  },
};
const CKEYS = Object.keys(C);
function getCurrentDay(){ return Math.min(Math.max(Math.floor((Date.now()-START_DATE.getTime())/86400000)+1,1),30); }
function fmt(m){ const h=Math.floor(m/60),mn=m%60; return h?(mn?h+'h '+mn+'m':h+'h'):mn+'m'; }

const DAILY_QUOTES = [
  { q:'The only way to do great work is to love what you do.', a:'Steve Jobs' },
  { q:'It always seems impossible until it\'s done.', a:'Nelson Mandela' },
  { q:'Your limitation is only your imagination.', a:'' },
  { q:'Push yourself, because no one else is going to do it for you.', a:'' },
  { q:'Great things never come from comfort zones.', a:'' },
  { q:'Success is not final, failure is not fatal — it is the courage to continue that counts.', a:'Winston Churchill' },
  { q:'Believe you can and you\'re halfway there.', a:'Theodore Roosevelt' },
  { q:'Don\'t watch the clock; do what it does. Keep going.', a:'Sam Levenson' },
  { q:'The harder you work for something, the greater you\'ll feel when you achieve it.', a:'' },
  { q:'Dream it. Wish it. Do it.', a:'' },
  { q:'Wake up with determination. Go to bed with satisfaction.', a:'' },
  { q:'Do something today that your future self will thank you for.', a:'' },
  { q:'Little things make big days.', a:'' },
  { q:'It\'s going to be hard, but hard is not impossible.', a:'' },
  { q:'Don\'t stop when you\'re tired. Stop when you\'re done.', a:'' },
  { q:'Wake up. Be brilliant. Repeat.', a:'' },
  { q:'Talent is cheaper than table salt. What separates the talented from the successful is hard work.', a:'Stephen King' },
  { q:'You don\'t have to be great to start, but you have to start to be great.', a:'Zig Ziglar' },
  { q:'The secret of getting ahead is getting started.', a:'Mark Twain' },
  { q:'All our dreams can come true if we have the courage to pursue them.', a:'Walt Disney' },
  { q:'Success usually comes to those who are too busy looking for it.', a:'Henry David Thoreau' },
  { q:'Opportunities don\'t happen. You create them.', a:'Chris Grosser' },
  { q:'Don\'t be afraid to give up the good to go for the great.', a:'John D. Rockefeller' },
  { q:'The harder I work, the more luck I seem to have.', a:'Thomas Jefferson' },
  { q:'There are no shortcuts to any place worth going.', a:'Beverly Sills' },
  { q:'Striving for excellence motivates you; striving for perfection is demoralizing.', a:'Harriet B. Braiker' },
  { q:'Problems are not stop signs, they are guidelines.', a:'Robert H. Schuller' },
  { q:'When you feel like quitting, think about why you started.', a:'' },
  { q:'You are one interview away from a completely different life.', a:'' },
  { q:'Day 30. You did it. Now go get that offer.', a:'' },
];

const DAILY_WORDS = [
  [
    { word:'Articulate', type:'adj/v', meaning:'Expressing thoughts clearly and effectively', ex:'She gave an articulate explanation of the solution, impressing the interviewer.' },
    { word:'Persevere', type:'v', meaning:'To continue in spite of difficulty', ex:'Persevere through hard LeetCode problems — the breakthrough always comes after the struggle.' },
  ],
  [
    { word:'Eloquent', type:'adj', meaning:'Fluent, persuasive, and well-expressed', ex:'His eloquent answer about system design trade-offs impressed the panel.' },
    { word:'Tenacious', type:'adj', meaning:'Persistent and determined; not giving up', ex:'Be tenacious — FAANG preparation is a marathon, not a sprint.' },
  ],
  [
    { word:'Concise', type:'adj', meaning:'Giving lots of information clearly in few words', ex:'Keep your behavioral answers concise — aim for 2 minutes, not 5.' },
    { word:'Diligent', type:'adj', meaning:'Showing care and conscientiousness in work', ex:'A diligent developer reviews edge cases before submitting their solution.' },
  ],
  [
    { word:'Pragmatic', type:'adj', meaning:'Dealing with things sensibly and realistically', ex:'Take a pragmatic approach to system design — choose solutions that work.' },
    { word:'Resilient', type:'adj', meaning:'Able to recover quickly from setbacks', ex:'Resilient engineers treat rejection as feedback and come back stronger.' },
  ],
  [
    { word:'Proficient', type:'adj', meaning:'Competent and skilled at something', ex:'I am proficient in Node.js and have built production-grade REST APIs.' },
    { word:'Versatile', type:'adj', meaning:'Able to adapt to many different functions', ex:'A versatile developer can contribute across the full stack.' },
  ],
  [
    { word:'Ambiguous', type:'adj', meaning:'Open to more than one interpretation', ex:'The problem was ambiguous so I asked clarifying questions before coding.' },
    { word:'Coherent', type:'adj', meaning:'Logical and consistent; easy to understand', ex:'Present a coherent solution — walk through your thought process step by step.' },
  ],
  [
    { word:'Meticulous', type:'adj', meaning:'Showing great attention to every detail', ex:'Be meticulous when writing production code — small bugs cause big outages.' },
    { word:'Assertive', type:'adj', meaning:'Confident and direct in expressing views', ex:'Be assertive when negotiating your salary — know your worth and state it clearly.' },
  ],
  [
    { word:'Leverage', type:'v', meaning:'Use something to maximum advantage', ex:'Leverage your MERN stack experience to stand out in full-stack interviews.' },
    { word:'Iterate', type:'v', meaning:'To repeat a process to improve the result', ex:'Iterate on your solution — start with brute force then optimize.' },
  ],
  [
    { word:'Proactive', type:'adj', meaning:'Acting in anticipation of future problems', ex:'Be proactive in asking clarifying questions — it shows engineering thinking.' },
    { word:'Acumen', type:'n', meaning:'Ability to make good judgments quickly', ex:'Technical acumen alone is not enough — business acumen makes you promotable.' },
  ],
  [
    { word:'Lucid', type:'adj', meaning:'Expressed clearly and easy to understand', ex:'Give lucid explanations during interviews — clarity is as important as coding.' },
    { word:'Steadfast', type:'adj', meaning:'Resolutely firm and unwavering', ex:'Stay steadfast in your daily 7-hour commitment — consistency beats talent.' },
  ],
  [
    { word:'Benchmark', type:'n/v', meaning:'A standard point of reference for measuring', ex:'Always benchmark your solution against the optimal — know the gap and close it.' },
    { word:'Credible', type:'adj', meaning:'Convincing and trustworthy', ex:'Back your claims with credible examples and metrics from your real projects.' },
  ],
  [
    { word:'Impeccable', type:'adj', meaning:'Without flaw; in accordance with highest standards', ex:'Aim for impeccable code quality — clean code is the best interview calling card.' },
    { word:'Clarity', type:'n', meaning:'The quality of being clear and easy to perceive', ex:'Speak with clarity when walking through your approach — think aloud stay organized.' },
  ],
  [
    { word:'Adaptable', type:'adj', meaning:'Able to adjust to new conditions quickly', ex:'Be adaptable when the interviewer changes requirements mid-problem.' },
    { word:'Deliberate', type:'adj', meaning:'Done consciously and intentionally', ex:'Practice deliberate learning — solve one problem deeply rather than ten shallowly.' },
  ],
  [
    { word:'Succinct', type:'adj', meaning:'Briefly and clearly expressed', ex:'Keep your STAR stories succinct — every word should add value.' },
    { word:'Momentum', type:'n', meaning:'The force or speed of movement; impetus gained', ex:'Build momentum early in your prep — do not break your streak once it starts.' },
  ],
  [
    { word:'Integrity', type:'n', meaning:'The quality of being honest with strong moral principles', ex:'Demonstrate integrity in interviews — never exaggerate your experience.' },
    { word:'Compelling', type:'adj', meaning:'Evoking interest attention or admiration powerfully', ex:'Tell a compelling story about your biggest project — make them want to hire you.' },
  ],
  [
    { word:'Substantiate', type:'v', meaning:'Provide evidence to support or prove the truth', ex:'Substantiate your impact — improved by 30% is far stronger than made it faster.' },
    { word:'Emulate', type:'v', meaning:'Match or surpass by imitation; model yourself on', ex:'Study top engineers on YouTube and emulate their problem-solving approach.' },
  ],
  [
    { word:'Initiative', type:'n', meaning:'The ability to assess and act without being told', ex:'Show initiative — go beyond the basic requirements in your project.' },
    { word:'Intuition', type:'n', meaning:'Understanding something immediately without reasoning', ex:'Build your coding intuition by recognizing patterns — that separates good from great.' },
  ],
  [
    { word:'Acknowledge', type:'v', meaning:'Accept or admit the existence of something', ex:'Acknowledge your weak areas in a mock interview — then show how you are fixing them.' },
    { word:'Cultivate', type:'v', meaning:'Develop or improve by careful attention', ex:'Cultivate a growth mindset — every rejection is training data for your success.' },
  ],
  [
    { word:'Demeanor', type:'n', meaning:'Outward behavior or bearing; the way one appears', ex:'Maintain a calm confident demeanor even when stuck — composure is evaluated too.' },
    { word:'Conviction', type:'n', meaning:'A firmly held belief or opinion; certainty', ex:'Speak with conviction about your design choices — stand your ground respectfully.' },
  ],
  [
    { word:'Composure', type:'n', meaning:'The state of being calm and self-controlled', ex:'Keep your composure when you get stuck — saying let me think through this is fine.' },
    { word:'Constructive', type:'adj', meaning:'Serving a useful purpose; tending to build up', ex:'Give yourself constructive feedback after each mock — not harsh criticism.' },
  ],
  [
    { word:'Elaborate', type:'v', meaning:'Develop or present a theory or idea in detail', ex:'When asked elaborate on your trade-off decisions — depth of thinking impresses.' },
    { word:'Endeavor', type:'n', meaning:'An attempt to achieve a goal; to try hard', ex:'This 30-day challenge is your most important professional endeavor — treat it that way.' },
  ],
  [
    { word:'Insightful', type:'adj', meaning:'Having an accurate and deep understanding', ex:'Make insightful observations about bottlenecks — it shows you think beyond just working.' },
    { word:'Discipline', type:'n', meaning:'The practice of training oneself to follow rules', ex:'Discipline is choosing your 7-hour session over your mood — that is what gets offers.' },
  ],
  [
    { word:'Rapport', type:'n', meaning:'A close and harmonious relationship; mutual trust', ex:'Build rapport with your interviewer — they advocate for candidates they genuinely liked.' },
    { word:'Perceptive', type:'adj', meaning:'Having sensitive insight; quick to understand', ex:'A perceptive candidate reads between the lines of vague requirements.' },
  ],
  [
    { word:'Candid', type:'adj', meaning:'Truthful and straightforward; frank', ex:'Be candid about what you do not know — show how you would approach learning it.' },
    { word:'Astute', type:'adj', meaning:'Having good judgment and a clever understanding', ex:'Astute candidates research the company deeply before the interview.' },
  ],
  [
    { word:'Methodical', type:'adj', meaning:'Done in a systematic and orderly manner', ex:'Be methodical when debugging — eliminate variables one by one do not guess randomly.' },
    { word:'Genuine', type:'adj', meaning:'Truly what it appears to be; authentic and sincere', ex:'Show genuine curiosity about the tech stack — it signals you think like an employee.' },
  ],
  [
    { word:'Exemplary', type:'adj', meaning:'Representing the best of its kind; serving as a model', ex:'Exemplary engineers write code for the next developer to read not just the machine.' },
    { word:'Forthright', type:'adj', meaning:'Direct and outspoken; frank without being rude', ex:'Be forthright about your salary expectations early — it saves everyone time.' },
  ],
  [
    { word:'Tenacity', type:'n', meaning:'The quality of being determined; not giving up', ex:'Your tenacity over these 30 days will define where you are in the next 30 months.' },
    { word:'Perspective', type:'n', meaning:'A particular attitude toward something; a point of view', ex:'Keep perspective — one bad interview does not define you; the pattern of improvement does.' },
  ],
  [
    { word:'Diligence', type:'n', meaning:'Careful and persistent work or effort', ex:'Diligence separates those who get FAANG offers from those who almost got them.' },
    { word:'Poise', type:'n', meaning:'Graceful confidence; composure in difficult situations', ex:'Poise under pressure is what FAANG interviewers are really assessing with hard problems.' },
  ],
  [
    { word:'Accomplished', type:'adj', meaning:'Highly trained or skilled; having achieved great things', ex:'You are already accomplished — MERN stack real projects 120+ LeetCode. Back yourself.' },
    { word:'Audacious', type:'adj', meaning:'Showing willingness to take surprisingly bold risks', ex:'Be audacious enough to apply to your dream companies — the worst they can say is no.' },
  ],
  [
    { word:'Triumphant', type:'adj', meaning:'Having achieved a great success or victory', ex:'Today you stand triumphant — 30 days of showing up. Go get that offer you earned it.' },
    { word:'Indomitable', type:'adj', meaning:'Impossible to subdue or defeat; unconquerable', ex:'Your indomitable spirit through this journey is exactly what great engineering teams are built from.' },
  ],
];

const MINDSET = [
  { emoji:'😴', title:'Sleep is your secret weapon', tip:'Your brain consolidates memory during deep sleep. 7-8 hours tonight means you will remember today patterns tomorrow. Skipping sleep is skipping learning.', action:'Set a sleep alarm — not just a wake-up alarm.' },
  { emoji:'🚶', title:'Walk after hard sessions', tip:'A 10-minute walk after your DSA block physically resets your prefrontal cortex. Movement is the brain natural defrag tool.', action:'Walk outside after your DSA session today — no phone.' },
  { emoji:'🧘', title:'2-minute breathing reset', tip:'Box breathing (4s in, 4s hold, 4s out, 4s hold) activates your parasympathetic system. Do it before any mock interview to kill anxiety.', action:'Try one round of box breathing right now.' },
  { emoji:'🪴', title:'Growth mindset is a practice', tip:'Every time you say I cannot do this add yet. That single word changes your brain response from shutdown to curiosity.', action:'Next time you are stuck say out loud: I cannot solve this yet.' },
  { emoji:'📵', title:'Deep work over busy work', tip:'90 minutes of focused DSA beats 4 hours of distracted studying. Put your phone in another room. Your notifications can wait. Your future cannot.', action:'Today: phone off notifications off one task at a time.' },
  { emoji:'🏆', title:'You are already ahead', tip:'Most people with your goals never start. You are on Day 6 of 30. You are already in the top 5% of people who actually do the work.', action:'Write down 3 things you have already accomplished this week.' },
  { emoji:'💬', title:'Talk to yourself like a coach', tip:'I am terrible at graphs vs Graphs are an area I am leveling up. Same situation completely different brain chemistry.', action:'Rewrite your biggest self-criticism as a coach would.' },
  { emoji:'🎯', title:'Process goals beat outcome goals', tip:'Do not say I must get a FAANG offer. Say I will study 7 hours today. The offer is a byproduct of the process. Trust the system.', action:'Write today process goal on paper before you begin.' },
  { emoji:'🌊', title:'Embrace the hard days', tip:'The days you feel like quitting are the days that build the most mental muscle. Discomfort is data — it tells you where you are growing.', action:'Rate your discomfort 1-10 today. That number equals growth happening.' },
  { emoji:'🔋', title:'Recharge is not laziness', tip:'Elite athletes have rest days built in. Your brain is a muscle. Eating well resting and enjoying 30 minutes of something fun makes you stronger.', action:'Schedule a 30-minute enjoyment block today — guilt-free.' },
  { emoji:'✍️', title:'Write to think', tip:'Journaling your learnings for just 5 minutes cements memory by up to 40%. This reflection section exists for a reason — use it.', action:'Complete today reflection honestly before sleeping.' },
  { emoji:'🧠', title:'Spaced repetition wins', tip:'Review yesterday LLD/GenAI notes for 5 minutes before starting today. Your brain forgets 70% within 24 hours unless you revisit.', action:'Spend 5 minutes reviewing yesterday key concept now.' },
  { emoji:'💪', title:'Identity-based habits', tip:'Do not say I want to get a FAANG job. Say I am a FAANG-caliber engineer. Every study session is evidence for that identity.', action:'Start today by saying: I am a FAANG engineer in training.' },
  { emoji:'🤝', title:'Community accelerates growth', tip:'Find one other person preparing for placements. Weekly mock interviews with peers are 3x more effective than solo practice.', action:'Reach out to one person today for a mock interview session.' },
  { emoji:'📊', title:'Track your energy not hours', tip:'6 hours of high energy beats 10 hours of low energy. Notice when you are sharpest — schedule DSA then.', action:'Write down your peak energy time today and protect it for DSA.' },
  { emoji:'🎬', title:'Visualization works', tip:'Before a mock interview visualize yourself solving the problem calmly explaining clearly and getting positive feedback.', action:'Spend 2 minutes visualizing a great interview before you start.' },
  { emoji:'🚫', title:'Comparison is theft', tip:'Comparing your Day 17 to someone else Day 300 is irrational. Compare yourself only to Day 1 you. That gap is your real progress.', action:'Look at Day 1 reflection. See how far you have come.' },
  { emoji:'🌅', title:'Morning routines compound', tip:'Engineers who start within 60 minutes of waking with minimal social media report 40% more productive study sessions.', action:'Tomorrow: no phone for the first 30 minutes after waking.' },
  { emoji:'🎵', title:'Music as a performance tool', tip:'Instrumental music during deep work can boost focus. Lyrics compete with the language centers you need for coding.', action:'Create a deep focus playlist for your study sessions.' },
  { emoji:'🙏', title:'Gratitude rewires your brain', tip:'Listing 3 specific things you are grateful for daily reduces cortisol and improves problem-solving ability. Neuroscience backs this.', action:'Right now: name 3 specific things you are grateful for today.' },
  { emoji:'⚡', title:'Urgency without anxiety', tip:'There is a difference between productive urgency and anxiety. One fuels you; one freezes you. Choose urgency.', action:'Write: What would I do differently if I had only 9 days left?' },
  { emoji:'🗣️', title:'Teach to learn', tip:'Explain today LLD or GenAI concept to an imaginary student. If you cannot explain it simply you do not understand it yet.', action:'Voice-explain today LLD topic for 3 minutes as if teaching.' },
  { emoji:'🏗️', title:'Build in public', tip:'Post one thing you learned today. The accountability amplifies your commitment. Your network is also an interview network.', action:'Post one key learning from today on LinkedIn or Twitter.' },
  { emoji:'🔑', title:'Your story is your superpower', tip:'Every project every internship every problem you solved has made you unique. FAANG hires people with compelling engineering stories.', action:'Write 3 sentences summarizing your unique engineering story.' },
  { emoji:'🌟', title:'Confidence is a skill', tip:'Confidence comes from evidence of competence. Every problem you solve every concept you understand — that is evidence.', action:'List 5 things you are genuinely confident about technically.' },
  { emoji:'🎯', title:'One thing at a time', tip:'Multitasking reduces IQ by 15 points. During your study block: one topic one problem full attention.', action:'For the next 90 minutes: one task zero switches.' },
  { emoji:'🔄', title:'Failure is a feature', tip:'Every failed mock interview every wrong approach every compile error is your training data. Failing in private is how you succeed in public.', action:'Reframe today biggest failure as: This means I am learning.' },
  { emoji:'🌙', title:'Review before sleep', tip:'Your brain is in consolidation mode for 20 minutes before sleep. Reading your notes then cements them 50% better than mid-day review.', action:'Tonight: review your key learnings for 10 minutes before bed.' },
  { emoji:'🏁', title:'The finish line is a starting line', tip:'Getting the offer is not the end — it is the beginning. The habits you have built in these 30 days are the foundation of everything.', action:'Write a letter to your future self — what do you want to tell them?' },
  { emoji:'🎉', title:'You showed up every day', tip:'Most people quit by day 10. You made it to day 30. That perseverance is exactly what FAANG is made of.', action:'Celebrate today. You have earned it. Now go get that offer.' },
];

const SD_DATA = [
  { topic:`Scalability: Horizontal vs Vertical Scaling, Load Balancers`, res:[
    { l:'System Design Primer', u:'https://github.com/donnemartin/system-design-primer' },
    { l:'Gaurav Sen – Scalability', u:'https://www.youtube.com/watch?v=xpDnVSmNFX0' },
    { l:'ByteByteGo – Scale from 0', u:'https://www.youtube.com/watch?v=k4lPj2Kp7J4' },
  ]},
  { topic:`Caching: Redis, CDN, Cache Invalidation Patterns`, res:[
    { l:'Gaurav Sen – Caching', u:'https://www.youtube.com/watch?v=U3RkDLtS7uY' },
    { l:'Redis Official Docs', u:'https://redis.io/docs/' },
    { l:'ByteByteGo – Cache Systems', u:'https://www.youtube.com/watch?v=dGAgxozNWFE' },
  ]},
  { topic:`Database Design: SQL vs NoSQL, Sharding, Replication, Indexing`, res:[
    { l:'System Design Primer – DB', u:'https://github.com/donnemartin/system-design-primer#database' },
    { l:'Gaurav Sen – DB Sharding', u:'https://www.youtube.com/watch?v=yNrImqcGxlI' },
    { l:'ByteByteGo – SQL vs NoSQL', u:'https://www.youtube.com/watch?v=_Ss42Vb1SU4' },
  ]},
  { topic:`CAP Theorem, ACID vs BASE, Consistency Models`, res:[
    { l:'Gaurav Sen – CAP Theorem', u:'https://www.youtube.com/watch?v=8UryASGBiR4' },
    { l:'System Design Primer – CAP', u:'https://github.com/donnemartin/system-design-primer#cap-theorem' },
    { l:'Martin Kleppmann – CAP', u:'https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html' },
  ]},
  { topic:`API Design: REST vs GraphQL vs gRPC, Rate Limiting, API Gateway`, res:[
    { l:'ByteByteGo – REST vs GraphQL vs gRPC', u:'https://www.youtube.com/watch?v=4vLxWqE94l4' },
    { l:'Rate Limiting Patterns', u:'https://www.youtube.com/watch?v=mhUQe4BKZXs' },
    { l:'Stripe API Design Docs', u:'https://stripe.com/docs/api' },
  ]},
  { topic:`LLD – SOLID Principles with Real Code Examples`, res:[
    { l:'Refactoring Guru – SOLID', u:'https://refactoring.guru/design-patterns' },
    { l:'SOLID in JavaScript', u:'https://www.digitalocean.com/community/conceptual-articles/s-o-l-i-d-the-first-five-principles-of-object-oriented-design' },
    { l:'Aryan Mittal – LLD Playlist', u:'https://www.youtube.com/playlist?list=PL564gOx0bCLqTolRIHIsR2JPv11w8LESW' },
  ]},
  { topic:`Design Patterns: Singleton, Factory, Observer, Strategy`, res:[
    { l:'Refactoring Guru – Patterns', u:'https://refactoring.guru/design-patterns/catalog' },
    { l:'Patterns.dev', u:'https://www.patterns.dev/' },
    { l:'Gaurav Sen – Design Patterns', u:'https://www.youtube.com/watch?v=wl7FS_MrPTQ' },
  ]},
  { topic:`LLD Problem: Design a Parking Lot System`, res:[
    { l:'Aryan Mittal – Parking Lot LLD', u:'https://www.youtube.com/watch?v=nnpT0ZCodQs' },
    { l:'Parking Lot Article', u:'https://medium.com/double-pointer/system-design-interview-parking-lot-system-ff2c58167651' },
    { l:'Educative – Parking Lot', u:'https://www.educative.io/courses/grokking-the-object-oriented-design-interview/RMlM3NgjAyR' },
  ]},
  { topic:`LLD Problem: Design an LRU Cache`, res:[
    { l:'NeetCode – LRU Cache', u:'https://neetcode.io/problems/lru-cache' },
    { l:'LRU Implementation Guide', u:'https://www.youtube.com/watch?v=7ABFKPK2hD4' },
    { l:'GeeksforGeeks – LRU', u:'https://www.geeksforgeeks.org/lru-cache-implementation/' },
  ]},
  { topic:`LLD Problem: Design a URL Shortener (Bit.ly)`, res:[
    { l:'Gaurav Sen – URL Shortener', u:'https://www.youtube.com/watch?v=JQDHz72OA3c' },
    { l:'ByteByteGo – URL Shortener', u:'https://www.youtube.com/watch?v=7nx8zNFq_EA' },
    { l:'System Design Primer', u:'https://github.com/donnemartin/system-design-primer' },
  ]},
  { topic:`Microservices vs Monolith: Trade-offs, Service Discovery`, res:[
    { l:'Martin Fowler – Microservices', u:'https://martinfowler.com/articles/microservices.html' },
    { l:'ByteByteGo – Microservices', u:'https://www.youtube.com/watch?v=lTAcCNbJ7KE' },
    { l:'Gaurav Sen – Microservices', u:'https://www.youtube.com/watch?v=qYhRvH9tJKw' },
  ]},
  { topic:`Message Queues: Kafka, RabbitMQ, Event-Driven Architecture`, res:[
    { l:'ByteByteGo – Kafka Explained', u:'https://www.youtube.com/watch?v=Ch5VhJzaoaI' },
    { l:'Gaurav Sen – Message Queues', u:'https://www.youtube.com/watch?v=oUJbuFMyFDk' },
    { l:'Kafka Official Docs', u:'https://kafka.apache.org/documentation/' },
  ]},
  { topic:`LLD Problem: Design a Notification System`, res:[
    { l:'ByteByteGo – Notification System', u:'https://www.youtube.com/watch?v=bBTPZ9NdSk8' },
    { l:'Gaurav Sen – Pub/Sub', u:'https://www.youtube.com/watch?v=FMhbR_kQeHw' },
    { l:'System Design – Push Notifications', u:'https://medium.com/double-pointer/system-design-interview-notification-service-86cb5c266218' },
  ]},
  { topic:`Distributed Systems: Consensus, Leader Election, Raft`, res:[
    { l:'Raft Visualization', u:'https://raft.github.io/' },
    { l:'MIT 6.824 – Distributed Systems', u:'https://pdos.csail.mit.edu/6.824/schedule.html' },
    { l:'ByteByteGo – Distributed Systems', u:'https://www.youtube.com/watch?v=CESKgdNiKJw' },
  ]},
  { topic:`LLD Problem: Design a Ride-Sharing App (Uber)`, res:[
    { l:'Gaurav Sen – Uber System Design', u:'https://www.youtube.com/watch?v=umWABit-wbk' },
    { l:'Aryan Mittal – Uber LLD', u:'https://www.youtube.com/watch?v=TB5V_kPPRHI' },
    { l:'System Design Primer', u:'https://github.com/donnemartin/system-design-primer' },
  ]},
  { topic:`System Design Case Study: Design Twitter / X`, res:[
    { l:'Gaurav Sen – Twitter', u:'https://www.youtube.com/watch?v=wYk0xPP_P_8' },
    { l:'System Design Primer – Twitter', u:'https://github.com/donnemartin/system-design-primer/blob/master/solutions/system_design/twitter/README.md' },
    { l:'ByteByteGo – News Feed', u:'https://www.youtube.com/watch?v=wYk0xPP_P_8' },
  ]},
  { topic:`System Design Case Study: Design Netflix`, res:[
    { l:'Gaurav Sen – Netflix', u:'https://www.youtube.com/watch?v=psQzyFfsUGU' },
    { l:'ByteByteGo – Video Streaming', u:'https://www.youtube.com/watch?v=7AM8Mxhx2D4' },
    { l:'Netflix Tech Blog', u:'https://netflixtechblog.com/' },
  ]},
  { topic:`LLD Problem: Design an Online Code Editor`, res:[
    { l:'CodePair Design Article', u:'https://medium.com/@anuupadhyay1994/design-an-online-code-editor-lld-cce8e1ccde76' },
    { l:'Operational Transformation', u:'https://www.youtube.com/watch?v=B5NULPSiOGw' },
    { l:'Aryan Mittal – Collaborative Editing', u:'https://www.youtube.com/playlist?list=PL564gOx0bCLqTolRIHIsR2JPv11w8LESW' },
  ]},
  { topic:`System Design Case Study: Design WhatsApp`, res:[
    { l:'Gaurav Sen – WhatsApp', u:'https://www.youtube.com/watch?v=vvhC64hQZMk' },
    { l:'ByteByteGo – Chat System', u:'https://www.youtube.com/watch?v=lhWFCWz0R5g' },
    { l:'System Design Primer', u:'https://github.com/donnemartin/system-design-primer' },
  ]},
  { topic:`LLD Problem: Design a Chess Game`, res:[
    { l:'Aryan Mittal – Chess LLD', u:'https://www.youtube.com/watch?v=1QdqUkLT-fE' },
    { l:'Chess Game LLD Article', u:'https://medium.com/double-pointer/system-design-interview-chess-game-b5f1b963d2c6' },
    { l:'Educative – OO Design', u:'https://www.educative.io/courses/grokking-the-object-oriented-design-interview' },
  ]},
  { topic:`System Design Case Study: Design YouTube`, res:[
    { l:'Gaurav Sen – YouTube', u:'https://www.youtube.com/watch?v=jyte9contrU' },
    { l:'ByteByteGo – YouTube Architecture', u:'https://www.youtube.com/watch?v=7AM8Mxhx2D4' },
    { l:'System Design Primer', u:'https://github.com/donnemartin/system-design-primer' },
  ]},
  { topic:`System Design: Full Uber End-to-End (Geolocation + Matching)`, res:[
    { l:'Gaurav Sen – Uber Full', u:'https://www.youtube.com/watch?v=umWABit-wbk' },
    { l:'ByteByteGo – Proximity Service', u:'https://www.youtube.com/watch?v=kNF7bSuS-9Y' },
    { l:'System Design Primer', u:'https://github.com/donnemartin/system-design-primer' },
  ]},
  { topic:`LLD Problem: Design a Hotel Booking System`, res:[
    { l:'Hotel Booking LLD Article', u:'https://medium.com/@anuupadhyay1994/hotel-management-system-low-level-design-lld-6c0c0e9d7da2' },
    { l:'Educative – Hotel Management', u:'https://www.educative.io/courses/grokking-the-object-oriented-design-interview/YQ5Zy4ZVpR0' },
    { l:'Aryan Mittal LLD Playlist', u:'https://www.youtube.com/playlist?list=PL564gOx0bCLqTolRIHIsR2JPv11w8LESW' },
  ]},
  { topic:`System Design: Search Autocomplete / Typeahead System`, res:[
    { l:'ByteByteGo – Typeahead', u:'https://www.youtube.com/watch?v=9gVZZgHQJ4o' },
    { l:'Gaurav Sen – Typeahead', u:'https://www.youtube.com/watch?v=xrYTjaK5QVM' },
    { l:'System Design Primer', u:'https://github.com/donnemartin/system-design-primer' },
  ]},
  { topic:`LLD Problem: Design a Stock Exchange System`, res:[
    { l:'Gaurav Sen – Stock Exchange', u:'https://www.youtube.com/watch?v=dUMWMZmMsVE' },
    { l:'Stock Exchange LLD Article', u:'https://medium.com/@anuupadhyay1994/stock-exchange-system-low-level-design-lld-ff1b0f3a3fcb' },
    { l:'Educative – OO Design', u:'https://www.educative.io/courses/grokking-the-object-oriented-design-interview' },
  ]},
  { topic:`System Design: Design Google Drive / Dropbox`, res:[
    { l:'Gaurav Sen – Dropbox', u:'https://www.youtube.com/watch?v=U0xTu6E2CT8' },
    { l:'System Design Primer – Dropbox', u:'https://github.com/donnemartin/system-design-primer/blob/master/solutions/system_design/dropbox/README.md' },
    { l:'ByteByteGo – Cloud Storage', u:'https://www.youtube.com/watch?v=U0xTu6E2CT8' },
  ]},
  { topic:`LLD Problem: Design Amazon E-Commerce Platform`, res:[
    { l:'Amazon LLD Article', u:'https://medium.com/@anuupadhyay1994/amazon-online-shopping-system-low-level-design-lld-5e5e3f60a47a' },
    { l:'Educative – Amazon Design', u:'https://www.educative.io/courses/grokking-the-object-oriented-design-interview' },
    { l:'Aryan Mittal LLD', u:'https://www.youtube.com/playlist?list=PL564gOx0bCLqTolRIHIsR2JPv11w8LESW' },
  ]},
  { topic:`Mock System Design Interview: Unknown Problem (45 min timed)`, res:[
    { l:'Pramp – Free Mock Interviews', u:'https://www.pramp.com/' },
    { l:'Interviewing.io', u:'https://interviewing.io/' },
    { l:'System Design Fight Club', u:'https://www.youtube.com/@SDFC' },
  ]},
  { topic:`System Design: Design a Distributed Cache (Redis Clone)`, res:[
    { l:'ByteByteGo – Distributed Cache', u:'https://www.youtube.com/watch?v=dGAgxozNWFE' },
    { l:'Gaurav Sen – Distributed Caching', u:'https://www.youtube.com/watch?v=U3RkDLtS7uY' },
    { l:'System Design Primer – Cache', u:'https://github.com/donnemartin/system-design-primer#cache' },
  ]},
  { topic:`Final SD Review: All Case Studies + LLD Patterns Recap`, res:[
    { l:'System Design Primer', u:'https://github.com/donnemartin/system-design-primer' },
    { l:'ByteByteGo Channel', u:'https://www.youtube.com/@ByteByteGo' },
    { l:'Gaurav Sen Channel', u:'https://www.youtube.com/@gkcs' },
  ]},
];
const GENAI_DATA = [
  { topic:`What is Gen AI? LLMs, GPT Architecture Overview`, res:[
    { l:'Andrej Karpathy – Intro to LLMs', u:'https://www.youtube.com/watch?v=zjkBMFhNj_g' },
    { l:'3Blue1Brown – Transformers', u:'https://www.youtube.com/watch?v=wjZofJX0v4M' },
    { l:'Google ML Crash Course', u:'https://developers.google.com/machine-learning/crash-course' },
  ]},
  { topic:`Transformers: Attention Mechanism, BERT vs GPT`, res:[
    { l:'Illustrated Transformer – Jay Alammar', u:'https://jalammar.github.io/illustrated-transformer/' },
    { l:'Andrej Karpathy – Build GPT from Scratch', u:'https://www.youtube.com/watch?v=kCc8FmEb1nY' },
    { l:'Attention Is All You Need (Paper)', u:'https://arxiv.org/abs/1706.03762' },
  ]},
  { topic:`Prompt Engineering: Zero-shot, Few-shot, Chain-of-Thought`, res:[
    { l:'Prompt Engineering Guide', u:'https://www.promptingguide.ai/' },
    { l:'DeepLearning.AI – Prompt Eng for Devs', u:'https://www.deeplearning.ai/short-courses/chatgpt-prompt-engineering-for-developers/' },
    { l:'OpenAI Prompt Engineering Docs', u:'https://platform.openai.com/docs/guides/prompt-engineering' },
  ]},
  { topic:`Embeddings and Vector Representations`, res:[
    { l:'Illustrated Word2Vec – Jay Alammar', u:'https://jalammar.github.io/illustrated-word2vec/' },
    { l:'OpenAI Embeddings Docs', u:'https://platform.openai.com/docs/guides/embeddings' },
    { l:'DeepLearning.AI – Embeddings', u:'https://www.deeplearning.ai/short-courses/google-cloud-vertex-ai/' },
  ]},
  { topic:`RAG: Retrieval Augmented Generation Architecture and Use Cases`, res:[
    { l:'DeepLearning.AI – Build RAG', u:'https://www.deeplearning.ai/short-courses/building-and-evaluating-advanced-rag/' },
    { l:'LangChain RAG Tutorial', u:'https://python.langchain.com/docs/tutorials/rag/' },
    { l:'RAG Explained – Pinecone', u:'https://www.pinecone.io/learn/retrieval-augmented-generation/' },
  ]},
  { topic:`Vector Databases: Pinecone, ChromaDB, FAISS`, res:[
    { l:'Pinecone Learn Hub', u:'https://www.pinecone.io/learn/' },
    { l:'ChromaDB Docs', u:'https://docs.trychroma.com/' },
    { l:'DeepLearning.AI – Vector DBs', u:'https://www.deeplearning.ai/short-courses/building-applications-vector-databases/' },
  ]},
  { topic:`LangChain Basics: Chains, Prompts, Memory`, res:[
    { l:'LangChain Official Docs', u:'https://python.langchain.com/docs/introduction/' },
    { l:'LangChain Crash Course', u:'https://www.youtube.com/watch?v=LbT1yp6quS8' },
    { l:'DeepLearning.AI – LangChain', u:'https://www.deeplearning.ai/short-courses/langchain-for-llm-application-development/' },
  ]},
  { topic:`LangChain Agents and Tools: ReAct, Function Calling`, res:[
    { l:'LangChain Agents Docs', u:'https://python.langchain.com/docs/concepts/agents/' },
    { l:'OpenAI Function Calling Docs', u:'https://platform.openai.com/docs/guides/function-calling' },
    { l:'DeepLearning.AI – Agents', u:'https://www.deeplearning.ai/short-courses/langchain-chat-with-your-data/' },
  ]},
  { topic:`Fine-tuning LLMs: LoRA, QLoRA, PEFT Methods`, res:[
    { l:'HuggingFace PEFT Docs', u:'https://huggingface.co/docs/peft' },
    { l:'LoRA Paper', u:'https://arxiv.org/abs/2106.09685' },
    { l:'Fine-tuning Tutorial – HuggingFace', u:'https://huggingface.co/docs/transformers/training' },
  ]},
  { topic:`RLHF: Reinforcement Learning from Human Feedback`, res:[
    { l:'RLHF Explained – HuggingFace Blog', u:'https://huggingface.co/blog/rlhf' },
    { l:'InstructGPT Paper', u:'https://arxiv.org/abs/2203.02155' },
    { l:'DeepLearning.AI – RLHF', u:'https://www.deeplearning.ai/short-courses/reinforcement-learning-from-human-feedback/' },
  ]},
  { topic:`OpenAI API Deep Dive: Completions, Functions, Vision`, res:[
    { l:'OpenAI API Docs', u:'https://platform.openai.com/docs/' },
    { l:'OpenAI Cookbook', u:'https://cookbook.openai.com/' },
    { l:'OpenAI Node.js SDK', u:'https://github.com/openai/openai-node' },
  ]},
  { topic:`Anthropic Claude API: System Prompts, Tool Use`, res:[
    { l:'Anthropic API Docs', u:'https://docs.anthropic.com/' },
    { l:'Claude Prompt Engineering Guide', u:'https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview' },
    { l:'Anthropic Cookbook', u:'https://github.com/anthropics/anthropic-cookbook' },
  ]},
  { topic:`Building a RAG Chatbot End-to-End`, res:[
    { l:'LangChain RAG Quickstart', u:'https://python.langchain.com/docs/tutorials/rag/' },
    { l:'Full RAG App Tutorial', u:'https://www.youtube.com/watch?v=tcqEUSNCn8I' },
    { l:'ChromaDB + LangChain', u:'https://docs.trychroma.com/integrations/langchain' },
  ]},
  { topic:`LLM Evaluation: BLEU, ROUGE, LLM-as-Judge, Ragas`, res:[
    { l:'Ragas – RAG Evaluation Framework', u:'https://docs.ragas.io/' },
    { l:'DeepLearning.AI – Evaluating LLMs', u:'https://www.deeplearning.ai/short-courses/evaluating-and-debugging-generative-ai/' },
    { l:'LangSmith – Tracing and Eval', u:'https://docs.smith.langchain.com/' },
  ]},
  { topic:`Multi-modal AI: Vision Models, DALL-E, Stable Diffusion`, res:[
    { l:'OpenAI Vision Docs', u:'https://platform.openai.com/docs/guides/vision' },
    { l:'Stable Diffusion – HuggingFace Diffusers', u:'https://huggingface.co/docs/diffusers/' },
    { l:'DeepLearning.AI – Multimodal', u:'https://www.deeplearning.ai/short-courses/building-multimodal-search-and-rag/' },
  ]},
  { topic:`LangChain Memory: ConversationBuffer, VectorStore Memory`, res:[
    { l:'LangChain Memory Docs', u:'https://python.langchain.com/docs/versions/migrating_memory/' },
    { l:'DeepLearning.AI – LangChain Memory', u:'https://www.deeplearning.ai/short-courses/langchain-for-llm-application-development/' },
    { l:'Memory in LLM Apps', u:'https://www.youtube.com/watch?v=X550Zbz_ROE' },
  ]},
  { topic:`AI Application Architecture: Production Patterns`, res:[
    { l:'Full Stack LLM Bootcamp', u:'https://fullstackdeeplearning.com/llm-bootcamp/' },
    { l:'A16Z – LLM App Stack', u:'https://a16z.com/emerging-architectures-for-llm-applications/' },
    { l:'LLM App Patterns Article', u:'https://www.anyscale.com/blog/llm-application-patterns' },
  ]},
  { topic:`Streaming Responses, Token Optimization, Cost Management`, res:[
    { l:'OpenAI Streaming Docs', u:'https://platform.openai.com/docs/api-reference/streaming' },
    { l:'Token Counting with Tiktoken', u:'https://cookbook.openai.com/examples/how_to_count_tokens_with_tiktoken' },
    { l:'LangChain Streaming', u:'https://python.langchain.com/docs/how_to/streaming/' },
  ]},
  { topic:`Building an AI Agent with Tools and Memory from Scratch`, res:[
    { l:'DeepLearning.AI – AI Agents in LangGraph', u:'https://www.deeplearning.ai/short-courses/ai-agents-in-langgraph/' },
    { l:'LangGraph Docs', u:'https://langchain-ai.github.io/langgraph/' },
    { l:'Build Agent Tutorial', u:'https://www.youtube.com/watch?v=DWUdGFCeN_Q' },
  ]},
  { topic:`Deploying AI Apps: FastAPI + LangChain + Docker`, res:[
    { l:'FastAPI Docs', u:'https://fastapi.tiangolo.com/' },
    { l:'LangServe Docs', u:'https://python.langchain.com/docs/langserve/' },
    { l:'Deploy LangChain App Tutorial', u:'https://www.youtube.com/watch?v=c_nCjlSB1Zk' },
  ]},
  { topic:`Hugging Face Hub: Models, Datasets, Inference API`, res:[
    { l:'HuggingFace NLP Course', u:'https://huggingface.co/learn/nlp-course/' },
    { l:'HuggingFace Hub Docs', u:'https://huggingface.co/docs/hub/' },
    { l:'Transformers Quickstart', u:'https://huggingface.co/docs/transformers/quicktour' },
  ]},
  { topic:`Semantic Search Implementation from Scratch`, res:[
    { l:'Sentence Transformers', u:'https://www.sbert.net/' },
    { l:'Semantic Search Tutorial – Pinecone', u:'https://www.pinecone.io/learn/semantic-search/' },
    { l:'FAISS Getting Started', u:'https://github.com/facebookresearch/faiss/wiki/Getting-started' },
  ]},
  { topic:`AI Safety and Hallucination Mitigation Techniques`, res:[
    { l:'Anthropic AI Safety Research', u:'https://www.anthropic.com/research' },
    { l:'Hallucination Mitigation Guide', u:'https://www.pinecone.io/learn/hallucination/' },
    { l:'DeepLearning.AI – Red Teaming LLMs', u:'https://www.deeplearning.ai/short-courses/red-teaming-llm-applications/' },
  ]},
  { topic:`LlamaIndex: Data Framework for LLM Applications`, res:[
    { l:'LlamaIndex Official Docs', u:'https://docs.llamaindex.ai/' },
    { l:'LlamaIndex Tutorial', u:'https://www.youtube.com/watch?v=8rmgF-StoX0' },
    { l:'LlamaIndex vs LangChain', u:'https://www.youtube.com/watch?v=Pezjt0nSl4Q' },
  ]},
  { topic:`CrewAI: Multi-Agent Systems and Orchestration`, res:[
    { l:'CrewAI Official Docs', u:'https://docs.crewai.com/' },
    { l:'DeepLearning.AI – Multi-Agent Systems', u:'https://www.deeplearning.ai/short-courses/multi-ai-agent-systems-with-crewai/' },
    { l:'CrewAI Tutorial', u:'https://www.youtube.com/watch?v=tnejrr-0a94' },
  ]},
  { topic:`Gen AI Interview Questions: Top 30 Q&A Practice`, res:[
    { l:'LLM Interview Questions', u:'https://www.mlexpert.io/machine-learning/llm-interview-questions' },
    { l:'Gen AI Interview Prep – InterviewBit', u:'https://www.interviewbit.com/machine-learning-interview-questions/' },
    { l:'AI/ML System Design Questions', u:'https://www.educative.io/blog/machine-learning-system-design' },
  ]},
  { topic:`AI Trends 2026: What to Know for FAANG Interviews`, res:[
    { l:'State of AI Report', u:'https://www.stateof.ai/' },
    { l:'Google DeepMind Blog', u:'https://deepmind.google/discover/blog/' },
    { l:'AI Alignment Forum', u:'https://www.alignmentforum.org/' },
  ]},
  { topic:`Build and Deploy: Your Own Mini AI Wrapper App`, res:[
    { l:'Vercel AI SDK', u:'https://sdk.vercel.ai/docs/introduction' },
    { l:'Build AI App Tutorial', u:'https://www.youtube.com/watch?v=N3BDvs7YCRU' },
    { l:'Railway Deploy Guide', u:'https://railway.app/' },
  ]},
  { topic:`Advanced RAG: HyDE, Self-Query, Parent Document Retriever`, res:[
    { l:'Advanced RAG Techniques', u:'https://www.youtube.com/watch?v=sVcwVQRHIc8' },
    { l:'DeepLearning.AI – Advanced RAG', u:'https://www.deeplearning.ai/short-courses/building-and-evaluating-advanced-rag/' },
    { l:'LangChain Advanced RAG', u:'https://python.langchain.com/docs/tutorials/' },
  ]},
  { topic:`Final Review: Gen AI Concepts + AI System Design`, res:[
    { l:'DeepLearning.AI – All Free Courses', u:'https://www.deeplearning.ai/' },
    { l:'Full Stack LLM Bootcamp', u:'https://fullstackdeeplearning.com/' },
    { l:'Andrej Karpathy Channel', u:'https://www.youtube.com/@AndrejKarpathy' },
  ]},
];
const INT_DATA = [
  { topic:`Resume Optimization: ATS, STAR bullets, Quantify impact`, res:[
    { l:'Resume Worded – Free ATS Review', u:'https://resumeworded.com/' },
    { l:'FAANG Resume Guide – Levels.fyi', u:'https://www.levels.fyi/blog/applying-to-tech-companies.html' },
    { l:'Rahul Pandey – Resume Tips', u:'https://www.youtube.com/watch?v=pHK5ZoFQlqU' },
  ]},
  { topic:`Perfect 2-Minute Self-Introduction for FAANG`, res:[
    { l:'Tell Me About Yourself Guide', u:'https://www.youtube.com/watch?v=MmFuWmzeiDs' },
    { l:'Self Intro Examples – InterviewBit', u:'https://www.interviewbit.com/hr-interview-questions/tell-me-about-yourself/' },
    { l:'Rahul Pandey – Intro Tips', u:'https://www.youtube.com/watch?v=p7r4glK1Pew' },
  ]},
  { topic:`Behavioral: Challenging project, Leadership, Failure stories STAR`, res:[
    { l:'STAR Method Guide', u:'https://www.themuse.com/advice/star-interview-method' },
    { l:'Grokking the Behavioral Interview', u:'https://www.educative.io/courses/grokking-the-behavioral-interview' },
    { l:'Behavioral Interview Prep', u:'https://www.youtube.com/watch?v=0Z9RW_hhUT4' },
  ]},
  { topic:`Amazon Leadership Principles: All 16 + STAR Stories`, res:[
    { l:'Amazon LP Official Page', u:'https://www.amazon.jobs/content/en/our-workplace/leadership-principles' },
    { l:'Amazon LP Interview Guide', u:'https://www.youtube.com/watch?v=sMen9a2DuE8' },
    { l:'Complete LP Prep Article', u:'https://interviewsteps.com/blogs/news/amazon-leadership-principles' },
  ]},
  { topic:`Why FAANG? Career Goals, Strengths and Weaknesses`, res:[
    { l:'Why Google/Amazon Answer Guide', u:'https://www.youtube.com/watch?v=qGCKtJYRpZE' },
    { l:'Strengths and Weaknesses Tips', u:'https://www.youtube.com/watch?v=MJKFEfPHvqQ' },
    { l:'InterviewBit – HR Questions', u:'https://www.interviewbit.com/hr-interview-questions/' },
  ]},
  { topic:`CS Fundamentals: OS – Processes, Threads, Deadlocks`, res:[
    { l:'Neso Academy – OS Full Playlist', u:'https://www.youtube.com/playlist?list=PLBlnK6fEyqRiVhbXDGLXDk_OQAeuVcp2O' },
    { l:'OS Concepts – GeeksforGeeks', u:'https://www.geeksforgeeks.org/operating-systems/' },
    { l:'OS Interview Questions – InterviewBit', u:'https://www.interviewbit.com/operating-system-interview-questions/' },
  ]},
  { topic:`CS Fundamentals: Memory, Virtual Memory, Paging, Segmentation`, res:[
    { l:'Virtual Memory Explained', u:'https://www.youtube.com/watch?v=qcBIvnQt0Bw' },
    { l:'Memory Management – GFG', u:'https://www.geeksforgeeks.org/memory-management-in-operating-system/' },
    { l:'Neso Academy – Memory', u:'https://www.youtube.com/playlist?list=PLBlnK6fEyqRiVhbXDGLXDk_OQAeuVcp2O' },
  ]},
  { topic:`CS Fundamentals: Networks – TCP/IP, HTTP/S, DNS, WebSockets`, res:[
    { l:'HTTP/HTTPS Explained – ByteByteGo', u:'https://www.youtube.com/watch?v=hExRDVZHhig' },
    { l:'Computer Networks – GFG', u:'https://www.geeksforgeeks.org/computer-network-tutorials/' },
    { l:'Network Interview Questions – InterviewBit', u:'https://www.interviewbit.com/networking-interview-questions/' },
  ]},
  { topic:`CS Fundamentals: Databases – Transactions, Indexes, EXPLAIN`, res:[
    { l:'SQL Indexing Guide – Use The Index Luke', u:'https://use-the-index-luke.com/' },
    { l:'DBMS Interview Questions – InterviewBit', u:'https://www.interviewbit.com/dbms-interview-questions/' },
    { l:'Database Internals – GFG', u:'https://www.geeksforgeeks.org/database-management-system/' },
  ]},
  { topic:`CS Fundamentals: OOP Principles + SOLID with Code Examples`, res:[
    { l:'OOP Interview Questions – InterviewBit', u:'https://www.interviewbit.com/oops-interview-questions/' },
    { l:'Refactoring Guru – OOP', u:'https://refactoring.guru/refactoring/what-is-refactoring' },
    { l:'OOP in JS – MDN', u:'https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Objects/Classes_in_JavaScript' },
  ]},
  { topic:`Mock Technical Phone Screen: 2 Medium Problems 45 min timed`, res:[
    { l:'Pramp – Free Mock Interviews', u:'https://www.pramp.com/' },
    { l:'Interviewing.io', u:'https://interviewing.io/' },
    { l:'NeetCode Practice Sets', u:'https://neetcode.io/practice' },
  ]},
  { topic:`Google: Googleyness, Ambiguity, Collaboration – Behavioral Prep`, res:[
    { l:'Google How We Hire Guide', u:'https://careers.google.com/how-we-hire/interview/' },
    { l:'Google Behavioral Tips', u:'https://www.youtube.com/watch?v=Oel0PYeU7zI' },
    { l:'Grokking Behavioral Interview', u:'https://www.educative.io/courses/grokking-the-behavioral-interview' },
  ]},
  { topic:`Meta and Microsoft: Interview format, SWE E3/E4 Expectations`, res:[
    { l:'Tech Interview Handbook', u:'https://www.techinterviewhandbook.org/' },
    { l:'Meta Engineering Blog', u:'https://engineering.fb.com/' },
    { l:'Microsoft Interview Guide', u:'https://careers.microsoft.com/us/en/interview-tips' },
  ]},
  { topic:`Mock Technical Interview: 1 Medium + 1 Hard with Walkthrough`, res:[
    { l:'LeetCode Mock Interviews', u:'https://leetcode.com/interview/' },
    { l:'Pramp Mock', u:'https://www.pramp.com/' },
    { l:'NeetCode 150', u:'https://neetcode.io/practice' },
  ]},
  { topic:`Salary Negotiation: How to get 25 LPA+, Competing Offers, BATNA`, res:[
    { l:'Levels.fyi – Salary Data India', u:'https://www.levels.fyi/t/software-engineer/location/India' },
    { l:'Salary Negotiation Guide', u:'https://www.youtube.com/watch?v=u9BoG1n1948' },
    { l:'Josh Doody – Fearless Negotiation', u:'https://fearlesssalarynegotiation.com/' },
  ]},
  { topic:`HR Questions: Salary expectations, Notice period, Relocation`, res:[
    { l:'HR Interview Questions – InterviewBit', u:'https://www.interviewbit.com/hr-interview-questions/' },
    { l:'Ambition Box – Salary Insights India', u:'https://www.ambitionbox.com/' },
    { l:'Rahul Pandey – Salary Talks', u:'https://www.youtube.com/watch?v=u9BoG1n1948' },
  ]},
  { topic:`Mock Full FAANG Round: DSA 45 min + Behavioral 15 min`, res:[
    { l:'Pramp Full Round Mock', u:'https://www.pramp.com/' },
    { l:'Interviewing.io Full Mock', u:'https://interviewing.io/' },
    { l:'ExponentHQ Mock', u:'https://www.tryexponent.com/' },
  ]},
  { topic:`Common JS and Java Interview Gotchas and Tricky Questions`, res:[
    { l:'JS Interview Questions – GitHub', u:'https://github.com/sudheerj/javascript-interview-questions' },
    { l:'You Don\'t Know JS', u:'https://github.com/getify/You-Dont-Know-JS' },
    { l:'Java Interview Questions – InterviewBit', u:'https://www.interviewbit.com/java-interview-questions/' },
  ]},
  { topic:`Mock System Design Interview 45 min with Self-Critique`, res:[
    { l:'Pramp System Design Mock', u:'https://www.pramp.com/' },
    { l:'Exponent – SD Mock', u:'https://www.tryexponent.com/' },
    { l:'System Design Fight Club', u:'https://www.youtube.com/@SDFC' },
  ]},
  { topic:`FAANG Interview Formats: What to Expect at Each Stage`, res:[
    { l:'Tech Interview Handbook – Full Guide', u:'https://www.techinterviewhandbook.org/software-engineering-interview-guide/' },
    { l:'Glassdoor – FAANG Interview Reviews', u:'https://www.glassdoor.co.in/Interview/index.htm' },
    { l:'Blind – Real Interview Experiences', u:'https://www.teamblind.com/' },
  ]},
  { topic:`Offer Evaluation: Stock Options, ESOPs, Total Comp Analysis`, res:[
    { l:'Levels.fyi India', u:'https://www.levels.fyi/t/software-engineer/location/India' },
    { l:'ESOP Guide India', u:'https://www.youtube.com/watch?v=bD7BX7LXf2M' },
    { l:'Comp Negotiation – Kalzumeus', u:'https://www.kalzumeus.com/2012/01/23/salary-negotiation/' },
  ]},
  { topic:`Mock Behavioral Interview: Full 30-min Recording and Self-Review`, res:[
    { l:'Grokking Behavioral Interview', u:'https://www.educative.io/courses/grokking-the-behavioral-interview' },
    { l:'Pramp Behavioral Mock', u:'https://www.pramp.com/' },
    { l:'STAR Method Practice', u:'https://www.youtube.com/watch?v=KDsxBQ6-MV4' },
  ]},
  { topic:`Fresh Mock Phone Screen: Random Problems No Prep Allowed`, res:[
    { l:'LeetCode Random Medium', u:'https://leetcode.com/problemset/?difficulty=MEDIUM' },
    { l:'HackerRank Algorithm Challenges', u:'https://www.hackerrank.com/domains/algorithms' },
    { l:'Codeforces Rounds', u:'https://codeforces.com/' },
  ]},
  { topic:`Top 50 Interview Q&A: Quick Fire Review All Concepts`, res:[
    { l:'Tech Interview Handbook', u:'https://www.techinterviewhandbook.org/' },
    { l:'InterviewBit – All Topics', u:'https://www.interviewbit.com/' },
    { l:'NeetCode Roadmap', u:'https://neetcode.io/roadmap' },
  ]},
  { topic:`Advanced JavaScript: Event Loop, Closures, Promises, Prototypes`, res:[
    { l:'JavaScript.info', u:'https://javascript.info/' },
    { l:'JS Visualizer – Event Loop', u:'https://www.jsv9000.app/' },
    { l:'You Don\'t Know JS', u:'https://github.com/getify/You-Dont-Know-JS' },
  ]},
  { topic:`Final Mock: Complete FAANG Interview Simulation 3 Full Rounds`, res:[
    { l:'Interviewing.io Full Simulation', u:'https://interviewing.io/' },
    { l:'Pramp Full Mock', u:'https://www.pramp.com/' },
    { l:'ExponentHQ Premium Mock', u:'https://www.tryexponent.com/' },
  ]},
  { topic:`Weak Areas Final Revision: Focus on Lowest Confidence Topics`, res:[
    { l:'NeetCode – Track Progress', u:'https://neetcode.io/practice' },
    { l:'Anki Flashcards for CS', u:'https://apps.ankiweb.net/' },
    { l:'Tech Interview Handbook', u:'https://www.techinterviewhandbook.org/' },
  ]},
  { topic:`Node.js and Express Deep Dive: Event-driven, Async, Middleware`, res:[
    { l:'Node.js Best Practices – GitHub', u:'https://github.com/goldbergyoni/nodebestpractices' },
    { l:'Node.js Official Docs', u:'https://nodejs.org/docs/latest/api/' },
    { l:'Node.js Interview Questions – InterviewBit', u:'https://www.interviewbit.com/node-js-interview-questions/' },
  ]},
  { topic:`Mental Prep: Confidence Building, Handling Anxiety, Growth Mindset`, res:[
    { l:'Tech Interview Mindset', u:'https://www.youtube.com/watch?v=1qw5ITr3k9E' },
    { l:'Rahul Pandey – Mental Game', u:'https://www.youtube.com/watch?v=p7r4glK1Pew' },
    { l:'Deep Work Summary', u:'https://www.youtube.com/watch?v=gTaJhjQHcf8' },
  ]},
  { topic:`Day 30 – Light Review – You Are Ready to CRUSH IT!`, res:[
    { l:'NeetCode Final Checklist', u:'https://neetcode.io/roadmap' },
    { l:'Tech Interview Handbook', u:'https://www.techinterviewhandbook.org/' },
    { l:'Blind – FAANG Success Stories', u:'https://www.teamblind.com/topics/Interviews' },
  ]},
];

const THEMES = [
  'Foundation Day 🏁',
  'Arrays Mastery 📊',
  'String Sorcery 🔤',
  'Pattern Recognition 🪟',
  'Hash and Pointer Magic ⚡',
  'Linked List Legends 🔗',
  'Advanced Lists and Cache 🔗',
  'Stack Power ⚗️',
  'Queue Mastery 🎯',
  'Stack Applications 🛠️',
  'Enter the Tree 🌳',
  'BST Universe 🌲',
  'Tree Traversal Arts 🔄',
  'Advanced Tree Surgery 🎋',
  'Tree Mastery 🏆',
  'Graph Theory Begins 🕸️',
  'BFS and DFS Mastery 🗺️',
  'Union-Find and MST 🔀',
  'Shortest Paths ⚖️',
  'Advanced Graphs 🌐',
  'Dynamic Programming I 💡',
  'DP Knapsack Universe 🎒',
  'DP Decision Trees 🎲',
  'DP Sequence Mastery 📝',
  'Backtracking Begins 🔙',
  'Hard Backtracking 💪',
  'Legendary Hard Problems 🔥',
  'Advanced DP Finals 🧠',
  'Mock Interview Showdown 🎭',
  'FINAL BOSS 👑',
];

const CURRICULUM = Array.from({length:30}, (_,i) => ({
  day: i+1,
  theme: THEMES[i],
  date: new Date(START_DATE.getTime() + i*86400000),
  tasks: [
    { id:'dsa',  cat:'DSA',      topic:'Solve 4 Problems — Your Choice', res:[], freeNote:true, notePlaceholder:'Which problems did you solve? Patterns / insights?', mins:150 },
    { id:'sd',   cat:'SD',       ...SD_DATA[i],      mins:60,  freeNote:false },
    { id:'genai',cat:'GENAI',    ...GENAI_DATA[i],   mins:50,  freeNote:false },
    { id:'dock', cat:'DOCKER',   topic:'Docker Practice Session',        res:[], freeNote:true, notePlaceholder:'What did you practice / build with Docker today?', mins:40 },
    { id:'proj', cat:'PROJECT',  topic:'Project Building Session',       res:[], freeNote:true, notePlaceholder:'What feature did you build or fix today?', mins:60 },
    { id:'int',  cat:'INTERVIEW',...INT_DATA[i],     mins:60,  freeNote:false },
  ],
}));


// ── Ring ──────────────────────────────────────────────────────────────────
function Ring({ pct=0, size=80, stroke=7, color='#b57bee', label, sub }) {
  const r = (size-stroke*2)/2, circ = 2*Math.PI*r;
  const offset = circ*(1 - Math.min(pct,100)/100);
  return (
    <div style={{position:'relative',width:size,height:size,flexShrink:0}}>
      <svg width={size} height={size} style={{transform:'rotate(-90deg)'}}>
        <circle cx={size/2} cy={size/2} r={r} fill='none' stroke='#ffffff08' strokeWidth={stroke}/>
        <circle cx={size/2} cy={size/2} r={r} fill='none' stroke={color} strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap='round'
          style={{transition:'stroke-dashoffset 1.2s ease',filter:`drop-shadow(0 0 4px ${color}88)`}}/>
      </svg>
      <div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:1}}>
        <span style={{fontSize:size<70?11:17,fontWeight:800,color:'#fff'}}>{label ?? Math.round(pct)+'%'}</span>
        {sub && <span style={{fontSize:9,color:'#ffffff50',textTransform:'uppercase',letterSpacing:1}}>{sub}</span>}
      </div>
    </div>
  );
}

// ── ResLinks ──────────────────────────────────────────────────────────────
function ResLinks({ res }) {
  if (!res?.length) return null;
  return (
    <div style={{marginTop:10,display:'flex',flexWrap:'wrap',gap:6}}>
      {res.map((r,i) => (
        <a key={i} href={r.u} target='_blank' rel='noopener noreferrer'
          style={{fontSize:11,padding:'4px 11px',borderRadius:20,textDecoration:'none',
            background:'#ffffff08',border:'1px solid #ffffff14',color:'#b57bee',
            display:'inline-flex',alignItems:'center',gap:5,whiteSpace:'nowrap',transition:'all .2s'}}
          onMouseEnter={e=>{e.currentTarget.style.background='#b57bee22';e.currentTarget.style.borderColor='#b57bee55';}}
          onMouseLeave={e=>{e.currentTarget.style.background='#ffffff08';e.currentTarget.style.borderColor='#ffffff14';}}>
          🔗 {r.l}
        </a>
      ))}
    </div>
  );
}

// ── DayCell ───────────────────────────────────────────────────────────────
const DayCell = memo(function DayCell({ d, ck, isToday, isPast, onClick }) {
  const done = d.tasks.filter(t => ck.has(`${d.day}:${t.id}`)).length;
  const pct = done/d.tasks.length, full = pct===1, partial = pct>0&&!full;
  return (
    <div onClick={onClick}
      style={{borderRadius:12,padding:'10px 6px',cursor:'pointer',textAlign:'center',transition:'transform .18s',
        background:full?'#00ff7710':partial?'#b57bee12':isPast?'#ff000008':'#ffffff05',
        border:isToday?'1.5px solid #b57bee':full?'1px solid #00ff7740':'1px solid #ffffff0c',
        boxShadow:isToday?'0 0 14px #b57bee44':'none'}}
      onMouseEnter={e=>e.currentTarget.style.transform='scale(1.08)'}
      onMouseLeave={e=>e.currentTarget.style.transform='scale(1)'}>
      <div style={{fontSize:10,color:isToday?'#b57bee':'#ffffff40',fontWeight:isToday?700:400,marginBottom:2}}>D{d.day}</div>
      <div style={{fontSize:18,lineHeight:1.2}}>{full?'✅':partial?'⚡':isPast?'😴':isToday?'📅':'⬜'}</div>
      <div style={{fontSize:9,marginTop:2,color:full?'#39ff84':partial?'#b57bee':'#ffffff28'}}>{done}/{d.tasks.length}</div>
    </div>
  );
});

// ── FreeNoteBox — uncontrolled, NO re-render while typing ─────────────────
function FreeNoteBox({ initialValue, onSave, placeholder, color }) {
  const timer = useRef(null);
  const handleChange = useCallback(e => {
    const val = e.target.value;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSave(val), 900);
  }, [onSave]);
  const handleBlur = useCallback(e => {
    clearTimeout(timer.current);
    onSave(e.target.value);
  }, [onSave]);
  return (
    <textarea
      defaultValue={initialValue}
      onChange={handleChange}
      onBlur={handleBlur}
      placeholder={placeholder}
      rows={3}
      style={{width:'100%',marginTop:10,padding:'10px 12px',borderRadius:10,
        border:`1px solid ${color}33`,background:`${color}07`,
        color:'#ffffffcc',fontSize:12.5,lineHeight:1.6,resize:'vertical',
        outline:'none',fontFamily:'inherit',boxSizing:'border-box'}}
      onFocus={e=>{e.target.style.borderColor=color+'88';}}
    />
  );
}

// ── ReflectField — uncontrolled, NO re-render while typing ────────────────
function ReflectField({ dayNum, fieldKey, emoji, label, color, placeholder, initialValue, onSave }) {
  const timer = useRef(null);
  const handleChange = useCallback(e => {
    const val = e.target.value;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSave(dayNum, fieldKey, val), 800);
  }, [onSave, dayNum, fieldKey]);
  const handleBlur = useCallback(e => {
    clearTimeout(timer.current);
    onSave(dayNum, fieldKey, e.target.value);
  }, [onSave, dayNum, fieldKey]);
  return (
    <div style={{marginBottom:16}}>
      <div style={{fontSize:13,fontWeight:600,color,marginBottom:4,display:'flex',alignItems:'center',gap:6}}>
        <span>{emoji}</span>{label}
      </div>
      <textarea
        key={`${dayNum}-${fieldKey}`}
        defaultValue={initialValue}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        rows={3}
        style={{width:'100%',padding:'10px 12px',borderRadius:10,
          border:`1px solid ${color}25`,background:`${color}07`,
          color:'#ffffffcc',fontSize:12.5,lineHeight:1.65,resize:'vertical',
          outline:'none',fontFamily:'inherit',boxSizing:'border-box'}}
        onFocus={e=>{e.target.style.borderColor=color+'60';}}
      />
    </div>
  );
}

// ── ReflectCard ────────────────────────────────────────────────────────────
const ReflectCard = memo(function ReflectCard({ dayNum, reflectData, onSave }) {
  const r = reflectData || {};
  const fields = [
    { key:'f', emoji:'💔', label:"What didn't go well today?",    color:'#ff6eb4', ph:'Be honest — failures are data points, not judgements...' },
    { key:'l', emoji:'💡', label:'What did I learn today?',        color:'#ffaa00', ph:'Key insights, patterns discovered, concepts clicked...' },
    { key:'i', emoji:'🚀', label:'How will I improve tomorrow?',   color:'#39ff84', ph:'Specific actions — not vague intentions. What exactly will you do?' },
  ];
  return (
    <div style={{background:'rgba(255,255,255,0.03)',border:'1px solid #ffffff10',borderRadius:18,padding:22}}>
      <div style={{fontSize:10,letterSpacing:2,color:'#b57bee',fontWeight:700,textTransform:'uppercase',marginBottom:16}}>
        📓 Daily Reflection
      </div>
      {fields.map(f => (
        <ReflectField key={f.key} dayNum={dayNum} fieldKey={f.key}
          emoji={f.emoji} label={f.label} color={f.color} placeholder={f.ph}
          initialValue={r[f.key] || ''} onSave={onSave} />
      ))}
    </div>
  );
});

// ── TaskRow ────────────────────────────────────────────────────────────────
const TaskRow = memo(function TaskRow({ task, day, done, onToggle, noteInitial, onNoteSave }) {
  const cfg = C[task.cat];
  return (
    <div style={{padding:'13px 16px',borderRadius:12,marginBottom:9,transition:'all .2s',
      background:done?`${cfg.color}0c`:'#ffffff04',
      border:`1px solid ${done?cfg.color+'44':'#ffffff0c'}`}}>
      <label style={{display:'flex',alignItems:'flex-start',gap:12,cursor:'pointer'}}>
        <input type='checkbox' checked={done} onChange={onToggle}
          style={{marginTop:2,accentColor:cfg.color,width:16,height:16,flexShrink:0,cursor:'pointer'}}/>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:13.5,fontWeight:500,lineHeight:1.5,wordBreak:'break-word',
            color:done?'#ffffff50':'#ffffffdd',textDecoration:done?'line-through':'none'}}>
            {task.topic}
          </div>
          <div style={{display:'flex',alignItems:'center',gap:8,marginTop:4,flexWrap:'wrap'}}>
            <span style={{fontSize:11,color:'#ffffff28'}}>⏱ {fmt(task.mins)}</span>
            {task.freeNote && <span style={{fontSize:10,color:`${cfg.color}88`,background:`${cfg.color}0f`,padding:'2px 8px',borderRadius:20}}>Your choice</span>}
          </div>
        </div>
        {done && <span style={{color:cfg.color,fontSize:16,flexShrink:0,marginTop:2}}>✓</span>}
      </label>
      {task.res?.length > 0 && <ResLinks res={task.res} />}
      {task.freeNote && (
        <FreeNoteBox key={`fn-${day}-${task.id}`}
          initialValue={noteInitial} onSave={onNoteSave}
          placeholder={task.notePlaceholder} color={cfg.color} />
      )}
    </div>
  );
});

// ── DayView ────────────────────────────────────────────────────────────────
const DayView = memo(function DayView({ selDay, today, ck, notes, reflectData, onToggle, onNoteSave, onReflectSave, onPrev, onNext }) {
  if (!selDay) return null;
  const day   = CURRICULUM[selDay-1];
  const dayDone = day.tasks.filter(t => ck.has(`${day.day}:${t.id}`)).length;
  const dayPct  = dayDone / day.tasks.length * 100;
  const isToday = selDay === today, isPast = selDay < today;
  const q = DAILY_QUOTES[selDay-1];
  const [w1,w2] = DAILY_WORDS[selDay-1];
  const m = MINDSET[selDay-1];
  const grouped = CKEYS.map(cat => ({ cat, cfg:C[cat], tasks:day.tasks.filter(t=>t.cat===cat) })).filter(g=>g.tasks.length>0);
  const CARD = { background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:18, padding:22 };

  return (
    <div style={{display:'flex',flexDirection:'column',gap:16}}>

      {/* Header */}
      <div style={{...CARD,background:'linear-gradient(135deg,#0f0520,#050e25)',border:'1px solid #b57bee33',position:'relative',overflow:'hidden'}}>
        <div style={{position:'absolute',top:-50,right:-50,width:200,height:200,background:'#b57bee0a',borderRadius:'50%',filter:'blur(40px)',pointerEvents:'none'}}/>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:16,position:'relative'}}>
          <div style={{flex:1}}>
            <div style={{fontSize:11,letterSpacing:2,color:'#b57bee',fontWeight:700,marginBottom:8,textTransform:'uppercase',display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
              Day {day.day} / 30 · {day.date.toLocaleDateString('en-IN',{weekday:'long',month:'short',day:'numeric'})}
              {isToday && <span style={{background:'#39ff8422',color:'#39ff84',padding:'2px 8px',borderRadius:20,fontSize:10}}>TODAY</span>}
              {isPast && !isToday && <span style={{background:'#ffffff10',color:'#ffffff50',padding:'2px 8px',borderRadius:20,fontSize:10}}>PAST</span>}
            </div>
            <div style={{fontSize:24,fontWeight:800,marginBottom:4}}>{day.theme}</div>
            <div style={{fontSize:12,color:'#ffffff45'}}>7 hours · {dayDone}/{day.tasks.length} complete</div>
          </div>
          <Ring pct={dayPct} size={78} stroke={6} color={dayPct===100?'#39ff84':'#b57bee'} label={Math.round(dayPct)+'%'} />
        </div>
        <div style={{display:'flex',gap:3,height:6,borderRadius:99,overflow:'hidden',marginTop:16}}>
          {day.tasks.map(t => (
            <div key={t.id} style={{flex:t.mins,height:'100%',borderRadius:2,transition:'background .4s',
              background:ck.has(`${day.day}:${t.id}`) ? C[t.cat].color : `${C[t.cat].color}22`}}/>
          ))}
        </div>
      </div>

      {/* Quote */}
      <div style={{...CARD,background:'linear-gradient(135deg,#0a0520,#08101e)',border:'1px solid #ffffff12'}}>
        <div style={{fontSize:10,letterSpacing:2,color:'#ffaa00',fontWeight:700,textTransform:'uppercase',marginBottom:10}}>💬 Quote of the Day</div>
        <div style={{fontSize:15.5,lineHeight:1.65,color:'#ffffffcc',fontStyle:'italic'}}>"{q.q}"</div>
        {q.a && <div style={{fontSize:11,color:'#ffffff40',marginTop:8}}>— {q.a}</div>}
      </div>

      {/* Words */}
      <div style={{...CARD,border:'1px solid #ffffff12'}}>
        <div style={{fontSize:10,letterSpacing:2,color:'#39ff84',fontWeight:700,textTransform:'uppercase',marginBottom:14}}>📚 2 Words to Learn Today</div>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          {[w1,w2].map((ww,i) => (
            <div key={i} style={{padding:'12px 14px',borderRadius:12,background:'#ffffff06',border:'1px solid #39ff8420'}}>
              <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:5}}>
                <span style={{fontSize:16,fontWeight:900,color:'#39ff84'}}>{ww.word}</span>
                <span style={{fontSize:10,color:'#ffffff35',background:'#ffffff0a',padding:'2px 7px',borderRadius:20,fontStyle:'italic'}}>{ww.type}</span>
              </div>
              <div style={{fontSize:12.5,color:'#ffffff70',lineHeight:1.5,marginBottom:6}}>{ww.meaning}</div>
              <div style={{fontSize:12,color:'#ffffff45',fontStyle:'italic',lineHeight:1.5,borderLeft:'2px solid #39ff8440',paddingLeft:10}}>"{ww.ex}"</div>
            </div>
          ))}
        </div>
      </div>

      {/* Mindset */}
      <div style={{...CARD,background:'linear-gradient(135deg,#0a1a10,#070d1a)',border:'1px solid #39ff8420'}}>
        <div style={{fontSize:10,letterSpacing:2,color:'#39ff84',fontWeight:700,textTransform:'uppercase',marginBottom:12}}>🌱 Daily Mindset Boost</div>
        <div style={{display:'flex',gap:14,alignItems:'flex-start'}}>
          <div style={{fontSize:36,flexShrink:0,lineHeight:1}}>{m.emoji}</div>
          <div style={{flex:1}}>
            <div style={{fontSize:15,fontWeight:700,color:'#39ff84',marginBottom:8}}>{m.title}</div>
            <div style={{fontSize:13,color:'#ffffffaa',lineHeight:1.7,marginBottom:12}}>{m.tip}</div>
            <div style={{padding:'10px 14px',borderRadius:10,background:'#39ff8410',border:'1px solid #39ff8430'}}>
              <div style={{fontSize:10,color:'#39ff84',fontWeight:700,letterSpacing:1,textTransform:'uppercase',marginBottom:4}}>⚡ Today's Action</div>
              <div style={{fontSize:12.5,color:'#ffffffbb'}}>{m.action}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Task groups */}
      {grouped.map(({ cat, cfg, tasks }) => {
        const catDone = tasks.filter(t => ck.has(`${day.day}:${t.id}`)).length;
        return (
          <div key={cat} style={{...CARD,borderLeft:`3px solid ${cfg.color}`,paddingLeft:20}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}>
              <div style={{display:'flex',alignItems:'center',gap:10}}>
                <span style={{fontSize:22}}>{cfg.icon}</span>
                <div>
                  <div style={{fontSize:15,fontWeight:700}}>{cfg.label}</div>
                  <div style={{fontSize:11,color:'#ffffff35'}}>{fmt(cfg.mins)} allocated</div>
                </div>
              </div>
              <div style={{fontSize:12,color:catDone===tasks.length?'#39ff84':'#ffffff40',fontWeight:600}}>
                {catDone}/{tasks.length}{catDone===tasks.length?' ✅':''}
              </div>
            </div>
            {tasks.map(task => (
              <TaskRow key={task.id} task={task} day={day.day}
                done={ck.has(`${day.day}:${task.id}`)}
                onToggle={() => onToggle(day.day, task.id)}
                noteInitial={notes[`${task.id}:${day.day}`] || ''}
                onNoteSave={val => onNoteSave(task.id, day.day, val)} />
            ))}
          </div>
        );
      })}

      {/* Reflection */}
      <ReflectCard key={`rc-${selDay}`} dayNum={day.day} reflectData={reflectData} onSave={onReflectSave} />

      {/* Completion banner */}
      {dayPct === 100 && (
        <div style={{...CARD,background:'linear-gradient(135deg,#04200f,#062a14)',border:'1px solid #39ff8433',textAlign:'center',padding:28}}>
          <div style={{fontSize:44}}>🎉</div>
          <div style={{fontSize:20,fontWeight:800,color:'#39ff84',marginTop:10}}>Day {day.day} Complete!</div>
          <div style={{fontSize:13,color:'#ffffff55',marginTop:6}}>One step closer to FAANG. Keep that streak alive! 🔥</div>
        </div>
      )}

      {/* Nav */}
      <div style={{display:'flex',gap:10}}>
        {selDay > 1  && <button onClick={onPrev} style={{flex:1,padding:'12px',borderRadius:10,border:'1px solid #ffffff14',background:'transparent',color:'#ffffffaa',cursor:'pointer',fontWeight:600,fontSize:13}}>← Day {selDay-1}</button>}
        {selDay < 30 && <button onClick={onNext} style={{flex:1,padding:'12px',borderRadius:10,border:'1px solid #ffffff14',background:'transparent',color:'#ffffffaa',cursor:'pointer',fontWeight:600,fontSize:13}}>Day {selDay+1} →</button>}
      </div>
    </div>
  );
});

// ── Dashboard ──────────────────────────────────────────────────────────────
const Dashboard = memo(function Dashboard({ today, stats, overallPct, ck, onGoToday, onCalendar }) {
  const q = DAILY_QUOTES[today-1];
  const ec = stats.efficiency>=75?'#39ff84':stats.efficiency>=50?'#ffaa00':'#ff6eb4';
  const CARD = { background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:18, padding:22 };
  return (
    <div style={{display:'flex',flexDirection:'column',gap:18}}>

      {/* Hero */}
      <div style={{...CARD,background:'linear-gradient(135deg,#0f0520 0%,#050e25 60%,#0d0520 100%)',border:'1px solid #b57bee33',position:'relative',overflow:'hidden'}}>
        <div style={{position:'absolute',top:-60,right:-60,width:250,height:250,background:'#b57bee0c',borderRadius:'50%',filter:'blur(50px)',pointerEvents:'none'}}/>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:16,position:'relative'}}>
          <div style={{flex:1,minWidth:200}}>
            <div style={{fontSize:11,letterSpacing:2.5,color:'#b57bee',fontWeight:700,marginBottom:10,textTransform:'uppercase'}}>30-Day FAANG Prep · Day {today} of 30</div>
            <div style={{fontSize:26,fontWeight:800,lineHeight:1.2,marginBottom:8}}>{CURRICULUM[today-1].theme}</div>
            <div style={{fontSize:13,color:'#ffffff55',marginBottom:14}}>{new Date().toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
            <div style={{fontSize:13,lineHeight:1.7,color:'#ffffffbb',fontStyle:'italic',borderLeft:'2px solid #ffaa0055',paddingLeft:12,maxWidth:420}}>
              "{q.q}"
              {q.a && <span style={{display:'block',fontSize:11,color:'#ffffff40',fontStyle:'normal',marginTop:4}}>— {q.a}</span>}
            </div>
          </div>
          <Ring pct={overallPct} size={110} stroke={9} color='#b57bee' label={Math.round(overallPct)+'%'} sub='OVERALL'/>
        </div>
        <div style={{display:'flex',flexWrap:'wrap',gap:12,marginTop:20,position:'relative'}}>
          {[['🔥 Streak',`${stats.streak}d`],['✅ Done',`${stats.done}/${stats.total}`],['⭐ Perfect',stats.perfectDays],['📈 Avg',`${Math.round(stats.avgDaily)}%`],['🎯 Left',stats.total-stats.done]].map(([l,v]) => (
            <div key={l} style={{background:'#ffffff08',border:'1px solid #ffffff0d',borderRadius:10,padding:'8px 14px'}}>
              <div style={{fontSize:10,color:'#ffffff45'}}>{l}</div>
              <div style={{fontSize:18,fontWeight:800,color:'#fff',lineHeight:1.2}}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Efficiency + Quick Actions */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:18}}>
        <div style={{...CARD,display:'flex',flexDirection:'column',gap:12}}>
          <div style={{fontSize:12,fontWeight:700,color:'#ffffff60',textTransform:'uppercase',letterSpacing:1.5}}>Efficiency</div>
          <div style={{display:'flex',alignItems:'center',gap:14}}>
            <Ring pct={stats.efficiency} size={78} stroke={7} color={ec} label={String(stats.efficiency)}/>
            <div>
              <div style={{fontSize:20,fontWeight:800,color:ec}}>{stats.rank}</div>
              <div style={{fontSize:11,color:'#ffffff40',marginTop:4,lineHeight:1.5,maxWidth:120}}>
                {stats.efficiency>=75?'On track for FAANG!':stats.efficiency>=50?'Push harder daily':'Start your streak!'}
              </div>
            </div>
          </div>
        </div>
        <div style={{...CARD,display:'flex',flexDirection:'column',gap:10}}>
          <div style={{fontSize:12,fontWeight:700,color:'#ffffff60',textTransform:'uppercase',letterSpacing:1.5}}>Quick Actions</div>
          <button onClick={onGoToday} style={{padding:'11px 16px',borderRadius:10,border:'none',background:'linear-gradient(135deg,#7c2bff,#b57bee)',color:'#fff',fontWeight:700,fontSize:13,cursor:'pointer',textAlign:'left'}}>📅 Today — Day {today}</button>
          <button onClick={onCalendar} style={{padding:'11px 16px',borderRadius:10,border:'1px solid #ffffff15',background:'transparent',color:'#ffffffaa',fontWeight:600,fontSize:13,cursor:'pointer',textAlign:'left'}}>🗓️ 30-Day Calendar</button>
        </div>
      </div>

      {/* Words preview */}
      <div style={{...CARD,border:'1px solid #39ff8420'}}>
        <div style={{fontSize:12,fontWeight:700,color:'#39ff84',textTransform:'uppercase',letterSpacing:1.5,marginBottom:14}}>📚 Today's Words — Day {today}</div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          {DAILY_WORDS[today-1].map((ww,i) => (
            <div key={i} style={{padding:'10px 12px',borderRadius:10,background:'#ffffff06',border:'1px solid #39ff8418'}}>
              <div style={{fontSize:14,fontWeight:800,color:'#39ff84'}}>{ww.word}</div>
              <div style={{fontSize:11,color:'#ffffff50',marginTop:3}}>{ww.meaning}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Category progress */}
      <div style={CARD}>
        <div style={{fontSize:15,fontWeight:700,marginBottom:16}}>Category Progress</div>
        {CKEYS.map(cat => {
          const cfg=C[cat], done=stats.catDone[cat]||0, total=stats.catTotal[cat]||1, pct=done/total*100;
          return (
            <div key={cat} style={{marginBottom:14}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:5}}>
                <span style={{fontSize:13,display:'flex',alignItems:'center',gap:7}}><span>{cfg.icon}</span>{cfg.label}</span>
                <span style={{fontSize:12,color:cfg.color,fontWeight:700}}>{done}/{total}</span>
              </div>
              <div style={{height:5,background:'#ffffff08',borderRadius:99,overflow:'hidden'}}>
                <div style={{width:`${pct}%`,height:'100%',background:cfg.color,borderRadius:99,boxShadow:`0 0 8px ${cfg.color}66`,transition:'width 1.2s ease'}}/>
              </div>
            </div>
          );
        })}
      </div>

      {/* Time split */}
      <div style={CARD}>
        <div style={{fontSize:15,fontWeight:700,marginBottom:14}}>Daily 7-Hour Split</div>
        <div style={{display:'flex',gap:3,height:28,borderRadius:99,overflow:'hidden',marginBottom:12}}>
          {CKEYS.map(cat => <div key={cat} style={{flex:C[cat].mins,background:C[cat].color,opacity:.85,display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,fontWeight:800,color:'#000',overflow:'hidden',whiteSpace:'nowrap'}}>{C[cat].mins>=60?fmt(C[cat].mins):''}</div>)}
        </div>
        <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
          {CKEYS.map(cat => (
            <div key={cat} style={{display:'flex',alignItems:'center',gap:6,fontSize:11,color:'#ffffff65',background:'#ffffff06',padding:'4px 10px',borderRadius:20,border:'1px solid #ffffff08'}}>
              <div style={{width:8,height:8,borderRadius:2,background:C[cat].color}}/>{C[cat].icon} <strong style={{color:C[cat].color}}>{fmt(C[cat].mins)}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

// ── CalendarView ───────────────────────────────────────────────────────────
const CalendarView = memo(function CalendarView({ today, ck, onSelectDay }) {
  const CARD = { background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:18, padding:22 };
  return (
    <div style={{display:'flex',flexDirection:'column',gap:18}}>
      <div style={CARD}>
        <div style={{fontSize:15,fontWeight:700,marginBottom:18}}>30-Day Journey Map</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:10}}>
          {CURRICULUM.map(d => <DayCell key={d.day} d={d} ck={ck} isToday={d.day===today} isPast={d.day<today} onClick={()=>onSelectDay(d.day)}/>)}
        </div>
        <div style={{display:'flex',flexWrap:'wrap',gap:12,marginTop:14}}>
          {[['✅','Complete'],['⚡','Partial'],['📅','Today'],['😴','Missed'],['⬜','Upcoming']].map(([ic,lb]) =>
            <div key={lb} style={{display:'flex',alignItems:'center',gap:5,fontSize:11,color:'#ffffff50'}}><span>{ic}</span>{lb}</div>
          )}
        </div>
      </div>
      <div style={CARD}>
        <div style={{fontSize:15,fontWeight:700,marginBottom:16}}>Weekly Breakdown</div>
        {[0,1,2,3,4,5].map(w => {
          const wD=CURRICULUM.slice(w*5,w*5+5);
          const wDone=wD.reduce((s,d)=>s+d.tasks.filter(t=>ck.has(`${d.day}:${t.id}`)).length,0);
          const wTotal=wD.reduce((s,d)=>s+d.tasks.length,0), pct=wDone/wTotal*100;
          return (
            <div key={w} style={{marginBottom:14}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:5,alignItems:'center'}}>
                <span style={{fontSize:13,fontWeight:600}}>Week {w+1} <span style={{color:'#ffffff40',fontWeight:400,fontSize:11}}>(Days {w*5+1}–{Math.min(w*5+5,30)})</span></span>
                <span style={{fontSize:12,color:pct===100?'#39ff84':'#ffffff55',fontWeight:600}}>{wDone}/{wTotal}</span>
              </div>
              <div style={{height:7,background:'#ffffff08',borderRadius:99,overflow:'hidden'}}>
                <div style={{width:`${pct}%`,height:'100%',borderRadius:99,transition:'width 1.2s ease',background:pct===100?'#39ff84':'linear-gradient(90deg,#7c2bff,#b57bee)',boxShadow:pct===100?'0 0 10px #39ff8466':'0 0 10px #b57bee66'}}/>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

// ── App ────────────────────────────────────────────────────────────────────
export default function App() {
  const [completed, setCompleted] = useState({});
  const [notes,     setNotes]     = useState({});
  const [reflect,   setReflect]   = useState({});
  const [view,      setView]      = useState('dashboard');
  const [selDay,    setSelDay]    = useState(null);
  const [loading,   setLoading]   = useState(true);
  const saveTimer = useRef(null);
  const TODAY = getCurrentDay();

  useEffect(() => {
    (async () => {
      try {
        const [c,n,r] = await Promise.all([LS.get('f30c'), LS.get('f30n'), LS.get('f30r')]);
        if (c) setCompleted(c);
        if (n) setNotes(n);
        if (r) setReflect(r);
      } catch {}
      setLoading(false);
      setSelDay(getCurrentDay());
    })();
  }, []);

  const debounce = (fn, ms) => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(fn, ms);
  };

  const toggle = useCallback((day, taskId) => {
    setCompleted(prev => {
      const key = `${day}:${taskId}`, next = { ...prev, [key]: !prev[key] };
      LS.set('f30c', next);
      return next;
    });
  }, []);

  const handleNoteSave = useCallback((taskId, day, val) => {
    setNotes(prev => {
      const next = { ...prev, [`${taskId}:${day}`]: val };
      debounce(() => LS.set('f30n', next), 500);
      return next;
    });
  }, []);

  const handleReflectSave = useCallback((dayNum, field, val) => {
    setReflect(prev => {
      const next = { ...prev, [dayNum]: { ...(prev[dayNum]||{}), [field]: val } };
      debounce(() => LS.set('f30r', next), 500);
      return next;
    });
  }, []);

  const ck = useMemo(() => new Set(Object.entries(completed).filter(([,v])=>v).map(([k])=>k)), [completed]);

  const stats = useMemo(() => {
    let total=0, done=0;
    const catDone={}, catTotal={}, dayData=[];
    CURRICULUM.forEach(day => {
      let dd=0;
      day.tasks.forEach(t => {
        total++; catTotal[t.cat]=(catTotal[t.cat]||0)+1;
        if (ck.has(`${day.day}:${t.id}`)) { done++; dd++; catDone[t.cat]=(catDone[t.cat]||0)+1; }
      });
      dayData.push({ day:day.day, done:dd, total:day.tasks.length, pct:dd/day.tasks.length*100 });
    });
    let streak=0;
    for (let i=TODAY-1; i>=0; i--) { if (dayData[i]?.done>0) streak++; else if (i<TODAY-1) break; }
    const perfectDays = dayData.filter(d=>d.pct===100).length;
    const past = dayData.slice(0, Math.max(TODAY-1,1));
    const avgDaily = past.length ? past.reduce((s,d)=>s+d.pct,0)/past.length : 0;
    const eff = Math.min(100, Math.round(avgDaily));
    const rank = eff>=90?'ELITE 🔥':eff>=75?'STRONG ⚡':eff>=50?'GROWING 📈':eff>0?'STARTING 🌱':'READY? 🚀';
    return { total, done, catDone, catTotal, dayData, streak, perfectDays, avgDaily, efficiency:eff, rank };
  }, [ck, TODAY]);

  const overallPct = stats.total ? stats.done/stats.total*100 : 0;
  const goToday    = useCallback(() => { setSelDay(TODAY); setView('day'); }, [TODAY]);
  const goCalendar = useCallback(() => setView('calendar'), []);
  const selectDay  = useCallback(d => { setSelDay(d); setView('day'); }, []);

  const BG = '#070710';

  if (loading) return (
    <div style={{background:BG,minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center'}}>
      <div style={{textAlign:'center',color:'white'}}>
        <div style={{fontSize:52,marginBottom:16}}>⚡</div>
        <div style={{fontSize:18,fontWeight:700,background:'linear-gradient(90deg,#b57bee,#00f5ff)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>
          Loading your FAANG journey...
        </div>
      </div>
    </div>
  );

  const NAV = [{k:'dashboard',l:'Dashboard',i:'📊'},{k:'day',l:'Today',i:'📅'},{k:'calendar',l:'30 Days',i:'🗓️'}];

  return (
    <div style={{background:BG,minHeight:'100vh',color:'white',fontFamily:"'DM Sans',system-ui,sans-serif",maxWidth:860,margin:'0 auto',padding:'0 16px 100px'}}>
      {/* Header */}
      <div style={{padding:'20px 4px 0',display:'flex',justifyContent:'space-between',alignItems:'flex-end'}}>
        <div>
          <div style={{fontSize:22,fontWeight:900,letterSpacing:'-0.5px',background:'linear-gradient(90deg,#b57bee 0%,#00f5ff 100%)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>⚡ FAANG30</div>
          <div style={{fontSize:11,color:'#ffffff35',letterSpacing:1,marginTop:2}}>25 LPA+ TARGET · THOTA SAI CHAKRA</div>
        </div>
        <div style={{fontSize:11,color:'#ffffff30'}}>{stats.done}/{stats.total} complete</div>
      </div>

      {/* Nav */}
      <div style={{display:'flex',gap:6,padding:'16px 0',borderBottom:'1px solid #ffffff08',marginBottom:22,position:'sticky',top:0,background:BG,zIndex:10}}>
        {NAV.map(n => {
          const active = view === n.k;
          return (
            <button key={n.k}
              onClick={() => { if(n.k==='day'){setSelDay(TODAY);setView('day');}else setView(n.k); }}
              style={{padding:'8px 18px',borderRadius:22,border:'none',cursor:'pointer',fontSize:13,
                fontWeight:active?700:500,color:active?'white':'#ffffff70',transition:'all .2s',
                background:active?'linear-gradient(135deg,#7c2bff,#b57bee)':'#ffffff0a',
                boxShadow:active?'0 0 16px #b57bee55':'none'}}>
              {n.i} {n.l}
            </button>
          );
        })}
        {view==='day' && selDay && selDay!==TODAY && (
          <div style={{marginLeft:'auto',fontSize:12,color:'#b57bee',display:'flex',alignItems:'center',fontWeight:600}}>📖 Day {selDay}</div>
        )}
      </div>

      {/* Views */}
      {view==='dashboard' && <Dashboard today={TODAY} stats={stats} overallPct={overallPct} ck={ck} onGoToday={goToday} onCalendar={goCalendar}/>}
      {view==='day' && (
        <DayView selDay={selDay} today={TODAY} ck={ck} notes={notes}
          reflectData={reflect[selDay] || {}}
          onToggle={toggle} onNoteSave={handleNoteSave} onReflectSave={handleReflectSave}
          onPrev={() => setSelDay(d => d-1)} onNext={() => setSelDay(d => d+1)}/>
      )}
      {view==='calendar' && <CalendarView today={TODAY} ck={ck} onSelectDay={selectDay}/>}
    </div>
  );
}
